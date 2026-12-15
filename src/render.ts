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
import { v, node, ball, drum, tube, box, bake, makeCat, makeEnemy, makeWeapon } from './models.ts'
import { boundary, districts, districtSize, layouts, ray, clear, insideZone, ruinsDistance, type Point } from './world.ts'
import type { Game, Outfit, Enemy } from './game.ts'

function district(layout: number) {
  const land = node()
  for (let i = -9; i < 9; i++)
    for (let j = -9; j < 9; j++) {
      const shop = layout === 0 && i >= -3 && i < 3 && j >= 4 && j < 8
      const color = shop
        ? (i + j) % 2
          ? '827182'
          : '967e89'
        : [
            ['424965', '414660', '454960'],
            ['365561', '385463', '395966'],
            ['514660', '50455e', '534965'],
          ][layout][Math.abs(i * 3 + j * 7 + i * j) % 3]
      box(land, i * 2 + 1, -0.056, j * 2 + 1, 1.98, 0.11, 1.98, color)
    }
  for (let i = -8; i <= 8; i++) {
    box(land, i * 2, 0.008, 3, 0.98, 0.014, 0.086, 'e3b778')
    box(land, -4, 0.008, i * 2, 0.084, 0.014, 0.98, 'cfac7e')
  }
  for (const x of [-2, 0, 2])
    for (let j = 0; j < 5; j++) box(land, x + j * 0.36 - 0.75, 0.013, 5.2, 0.22, 0.01, 2, 'adabb8')
  for (let i = -4; i < 13; i += 4) box(land, 12, 0.01, i, 7, 0.014, 0.09, '949bb2')
  for (const x of layout === 0 ? [-2.54, 2.54] : []) {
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
  for (const b of layouts[layout]) {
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
      bake(car)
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
      shelf = kind === 'shelf'
    const h = crate ? 0.72 : 1.34
    box(land, x, h / 2, z, w, h, d, crate ? 'b5714e' : '4c456d')
    box(land, x, h, z, w + 0.08, 0.12, d + 0.08, crate ? 'e8ac6c' : '9587ad')
    if (shelf || crate) {
      for (let i = 0; i < 6; i++) {
        const px = x + w * ((i % 2) - 0.5) * 0.45,
          pz = z + d * (Math.floor(i / 2) - 1) * 0.32
        box(land, px, h + 0.14, pz, w * 0.36, 0.25, d * 0.25, ['ffc168', 'f56c76', '45ab9d'][i % 3])
        box(land, px, h + 0.28, pz, w * 0.06, 0.024, d * 0.24, 'ffe1a4')
      }
    } else {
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
  return land
}
function wreckage() {
  const rubble = node()
  box(rubble, 0, 0, 0, 36, 0.1, 36, '291e31')
  for (let i = 0; i < 80; i++) {
    const x = 16.8 * Math.sin(i * 27.1), z = 16.8 * Math.cos(i * 39.3)
    const h = 0.12 + (i % 7) * 0.1
    box(rubble, x, h / 2, z, h * 2, h, h, i % 3 ? '46323f' : '6b4144').rotation.y = i
    box(rubble, x + 0.8, 0.08, z, h, 0.08, 0.14, 'ff6935').rotation.y = -i
  }
  bake(rubble)
  return rubble
}
function street() {
  const land = node()
  const size = boundary * 2 + 100
  box(land, 0, -0.18, 0, size, 0.3, size, '1a1b38')
  // Clones share the baked geometry. Babylon culls off-camera blocks.
  const templates = layouts.map((_, i) => district(i))
  const rubble = wreckage()
  const tiles = districts.map(({ x, z, layout, mirror }) => {
    const tile = templates[layout].clone('district', land)!
    tile.position.set(x, 0, z)
    tile.scaling.x = mirror
    const debris = rubble.clone('ruins', land)!
    debris.position.set(x, 0, z)
    return { tile, debris }
  })
  rubble.dispose()
  for (const template of templates) template.dispose()
  const row = node()
  box(row, 0, 0.35, 0, districtSize, 0.7, 0.5, '4c456d')
  box(row, 0, 0.7, 0, districtSize, 0.12, 0.58, '66628a')
  for (let i = -3; i <= 3; i++) {
    const x = (districtSize / 7) * i
    const color = ['373359', '614262', '2e4766'][Math.abs(i) % 3]
    box(row, x, 1, 4, 5.08, 2, 6, color)
    box(row, x, 2, 4, 5.16, 0.2, 6.28, '26264c')
    for (let k = 0; k < 6; k++) {
      box(row, x - 2.1 + k * 0.84, 2.2, 4, 0.805, 0.24, 5.93, color)
      box(row, x - 2.1 + k * 0.84, 1.15, 0.86, 0.56, 1, 0.24, k % 3 ? 'ffbb66' : '794459')
    }
    box(row, x, 1.64, 0.77, 5.04, 0.15, 0.57, 'bd556a')
    box(row, x + 0.8, 2.52, 4, 1.36, 0.56, 1.35, '57516e')
    drum(row, x + 0.8, 2.86, 4, 1, 0.12, '343353')
    for (const dx of [-1.75, 1.75]) {
      drum(row, x + dx, 1.36, 0.37, 0.45, 0.62, 'ff745d')
      drum(row, x + dx, 1.72, 0.37, 0.29, 0.13, 'ffd687')
    }
  }
  bake(row)
  for (let edge = 0; edge < 4; edge++) {
    const side = node(land)
    side.rotation.y = (edge * Math.PI) / 2
    for (let x = -boundary + districtSize / 2; x < boundary; x += districtSize)
      row.clone('rooftops', side)!.position.set(x, 0, boundary)
  }
  row.dispose()
  const lighting = node(land)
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
    light.parent = lighting
  }
  function setRuins(ruins?: Point) {
    for (const { tile, debris } of tiles) {
      const destroyed = !!ruins && insideZone(tile.position, ruins)
      tile.setEnabled(!destroyed)
      debris.setEnabled(destroyed)
    }
  }
  return { land, lighting, setRuins }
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
function clawMarks() {
  const root = node()
  const glow = material('ff8548', 0.55)
  const core = material('fffee7')
  for (const layer of [glow, core]) {
    const mesh = new Mesh('claw streaks')
    mesh.renderingGroupId = 1
    mesh.alphaIndex = layer === glow ? 0 : 1
    mesh.parent = root
    mesh.material = layer
    const data = new VertexData()
    const positions: number[] = [], indices: number[] = []
    for (const mark of [-1, 0, 1]) {
      const length = mark === 0 ? 1.18 : 1
      for (let i = 0; i <= 24; i++) {
        const t = i / 24
        const curve = Math.sin(t * Math.PI)
        const x = (1 - 2 * t) * length + mark * 0.12
        const z = 1.32 + mark * 0.32 + curve * 0.32 + (0.5 - t) * 0.62
        const width = curve * (layer === glow ? 0.153 : 0.078)
        const y = 1.25 - t * 0.64 + (layer === core ? 0.025 : 0)
        const n = positions.length / 3
        positions.push(x, y, z - width, x, y, z + width)
        if (i) indices.push(n - 2, n - 1, n, n, n - 1, n + 1)
      }
    }
    data.positions = positions
    data.indices = indices
    data.applyToMesh(mesh)
  }
  return { root, glow, core }
}
function barricades() {
  const sides = Array.from({ length: 4 }, (_, i) => {
    const side = node()
    side.rotation.y = i * Math.PI / 2
    const strip = node(side)
    box(strip, 0, 0.1, 0, 36, 0.15, 0.65, '4b263f')
    for (let x = -17.5; x < 18; x++) {
      box(strip, x, 0.19, 0, 0.45, 0.05, 0.64, 'ffae53').rotation.y = -0.44
      if ((x + 17.5) % 3 === 0) {
        box(strip, x, 0.6, 0, 0.23, 1.2, 0.24, '622e48')
        box(strip, x, 1.21, 0, 0.27, 0.22, 0.27, 'ff6040')
      }
    }
    bake(strip)
    const beam = box(strip, 0, 0.88, 0, 36, 0.12, 0.12, 'ffffff')
    beam.material = material('ff8357')
    const screen = box(strip, 0, 0.55, 0, 36, 1, 0.035, 'ffffff')
    screen.material = material('ff482e', 0.22)
    strip.clone('left', side)!.position.x = -districtSize
    strip.clone('right', side)!.position.x = districtSize
    return side
  })
  return (game?: Game) => {
    sides.forEach((side, i) => {
      side.setEnabled(!!game && game.cleared < 3)
      if (!game) return
      const { x, z } = game.zone
      side.position.set([0, x, 0, -x][i], 0, [z, 0, -z, 0][i])
      side.scaling.x = (i % 2 ? z : x) / 54
    })
  }
}
function meleeTrails() {
  const wand = node()
  const hanger = node()
  const pink = material('ff65bb')
  const blue = material('72eaff')
  const shine = material('fffbe2')
  for (const r of [2.42, 2.75]) {
    const path = Array.from({ length: 25 }, (_, i) => {
      const a = (i / 12 - 1) * 0.88
      return v(Math.sin(a) * r, 0.85 + 0.24 * a, Math.cos(a) * r)
    })
    tube(wand, path, r > 2.5 ? 0.075 : 0.035, 'ffffff').material = r > 2.5 ? pink : shine
  }
  for (let i = -2; i <= 2; i++) {
    const angle = i * 0.4
    const star = node(wand, Math.sin(angle) * 2.75, 0.86, Math.cos(angle) * 2.75)
    for (const tilt of [0, Math.PI / 2]) {
      const ray = ball(star, 0, 0, 0, 0.12, 0.12, 0.56, 'ffffff')
      ray.rotation.y = tilt
      ray.material = shine
    }
  }
  for (const sign of [-1, 1]) {
    const shard = ball(hanger, 0, 1, 0, 0.14, 0.14, 2.55, 'ffffff')
    shard.rotation.y = sign * 0.61
    shard.material = blue
    const flash = ball(hanger, 0, 1.08, 0, 0.065, 0.08, 1.94, 'ffffff')
    flash.rotation.y = sign * 0.61
    flash.material = shine
  }
  return (g?: Game) => {
    wand.setEnabled(false)
    hanger.setEnabled(false)
    if (!g?.swing || g.weaponSwing < 0) return
    const progress = 1 - g.swing / 0.28
    const effect = g.weaponSwing === 0 ? wand : hanger
    effect.setEnabled(true)
    const distance = effect === hanger ? g.strikeDistance : 0
    effect.position.set(g.player.x + Math.sin(g.strikeAngle) * distance, 0,
      g.player.z + Math.cos(g.strikeAngle) * distance)
    effect.rotation.y = g.strikeAngle + (effect === wand ? 0.42 - progress * 0.84 : 0)
    const scale = 0.62 + 0.48 * Math.sin(progress * Math.PI / 2)
    effect.scaling.setAll(effect === wand ? scale * g.reachScale : scale)
    pink.alpha = blue.alpha = shine.alpha = Math.min(1, (1 - progress) * 2)
  }
}
function hitSparks() {
  const root = node()
  const amber = material('ff9328')
  const white = material('fffbd0')
  // Taper the rays toward both ends, with longer points on alternating axes.
  for (const layer of [amber, white]) {
    const mesh = new Mesh('impact')
    mesh.parent = root
    mesh.renderingGroupId = 1
    mesh.material = layer
    const positions: number[] = [], indices: number[] = []
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5
      const dx = Math.sin(a), dz = Math.cos(a)
      const width = layer === amber ? 0.125 : 0.067
      const length = (i % 2 ? 0.69 : 1.05) * (layer === amber ? 1 : 0.82)
      const y = layer === amber ? 0 : 0.03
      const base = positions.length / 3
      positions.push(dx * 0.16, y, dz * 0.16,
        dx * 0.43 - dz * width, y, dz * 0.43 + dx * width,
        dx * length, y, dz * length,
        dx * 0.43 + dz * width, y, dz * 0.43 - dx * width)
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
    const data = new VertexData()
    data.positions = positions
    data.indices = indices
    data.applyToMesh(mesh)
  }
  root.setEnabled(false)
  return root
}
function canSplash() {
  const root = node()
  const ripple = ring(3.4, 'ffb844', 0.085)
  ripple.parent = root
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6
    const spark = ball(root, Math.sin(angle) * 1.24, i % 3 * 0.32, Math.cos(angle) * 1.24,
      0.14, 0.16, 0.49, i % 2 ? 'ff8130' : 'fffabe')
    spark.rotation.y = angle
  }
  return root
}
function firstAid() {
  const kit = node()
  box(kit, 0, 0.28, 0, 1, 0.55, 0.78, 'e73867')
  box(kit, 0, 0.57, 0, 1.04, 0.14, 0.83, 'ff7296')
  box(kit, 0, 0.67, 0, 0.62, 0.05, 0.19, 'fffbea')
  box(kit, 0, 0.68, 0, 0.19, 0.05, 0.62, 'fffbea')
  bake(kit)
  ring(1.5, 'ff88ad', 0.075).parent = kit
  kit.setEnabled(false)
  return kit
}
function experienceGem() {
  const root = node()
  const crystal = new Mesh('xp crystal')
  crystal.parent = root
  const data = new VertexData()
  const positions: number[] = [], colors: number[] = [], indices: number[] = []
  const facets = ['f3c9ff', 'c082ff', '9352ef', 'eb9cff', 'b16bff', '8245ed']
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, b = (i + 1) * Math.PI / 3
    const face = Color3.FromHexString('#' + facets[i])
    positions.push(0, 0.46, 0, 0.3 * Math.cos(a), 0, 0.3 * Math.sin(a),
      0.3 * Math.cos(b), 0, 0.3 * Math.sin(b), 0, -0.46, 0)
    colors.push(1, 1, 1, 1, ...face.asArray(), 1, ...face.asArray(), 1, 0.42, 0.15, 1, 1)
    const n = i * 4
    indices.push(n, n + 1, n + 2, n + 3, n + 2, n + 1)
  }
  data.positions = positions
  data.indices = indices
  data.colors = colors
  data.applyToMesh(crystal)
  crystal.material = material('ffffff')
  crystal.rotation.z = 0.48
  const halo = ring(0.77, 'd098ff', 0.045)
  halo.parent = root
  halo.position.y = -0.28
  root.setEnabled(false)
  return root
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
  } else {
    const item = makeWeapon(kind)
    item.parent = n
    item.scaling.setAll([0.58, 0.69, 1][kind])
    item.position.set(kind === 0 ? -0.35 : 0, 0.4, kind === 1 ? -0.27 : 0)
  }
  bake(n)
  const mark = ring(1.44, kind === -1 ? '40ffbd' : 'ffba36')
  mark.parent = n
  return n
}
export function renderer(canvas: HTMLCanvasElement) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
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
  const { land: map, lighting, setRuins } = street()
  const seal = node()
  const alarm = material('ff392d', 0.45)
  for (const side of [-1, 1]) {
    box(seal, side, 0.65, 0, 0.005, 1.3, 2, 'ffffff').material = alarm
    box(seal, 0, 0.65, side, 2, 1.3, 0.005, 'ffffff').material = alarm
  }
  const medkit = firstAid()
  const gate = node()
  const outer = ring(2.1, '32deff', 0.15)
  outer.parent = gate
  const inner = ring(1.65, 'd1ffff', 0.07)
  inner.parent = gate
  const pool = drum(gate, 0, 0, 0, 2, 0.04, 'ffffff')
  pool.material = material('159eff', 0.55)
  const updateBorders = barricades()
  const updateTrails = meleeTrails()
  const carried = [0, 1, 2].map(makeWeapon)
  const splash = canSplash()
  const sparks = hitSparks()
  const gemModel = experienceGem()
  splash.setEnabled(false)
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
  const marks = clawMarks()
  const charge = ring(1.65, 'fffaa1', 0.13)
  const actors = new Map<Enemy, ReturnType<typeof makeEnemy>>()
  const items = new Map<Point, ReturnType<typeof node>>()
  const props = [-1, 0, 1, 2].map((kind) => {
    const template = prop(kind)
    template.setEnabled(false)
    return template
  })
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
      ? Math.max(20, 13 / ratio) * (1 + 0.07 * g.ranks.vision)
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
    if (g && !reducedMotion.matches) {
      const age = g.time - g.lastImpact
      if (age < 0.14) {
        const kick = (1 - age / 0.14) * 0.13
        center.x += Math.sin(age * 108) * kick
        center.z += Math.cos(age * 92) * kick
      }
    }
    camera.position.copyFrom(center.add(g ? v(0, 28.2, -10.26) : v(0, 4.7, -24)))
    camera.setTarget(center)
    for (const m of [map, sector]) m.setEnabled(!!g)
    updateBorders(g)
    seal.setEnabled(!!g?.escape?.escaped)
    if (g?.escape?.escaped) {
      seal.scaling.set(g.escape.old.x, 1, g.escape.old.z)
      alarm.alpha = 0.45 + 0.18 * Math.sin(g.time * 5)
    }
    gate.setEnabled(!!g?.escape && !g.escape.escaped)
    if (g?.escape && !g.escape.escaped) {
      gate.position.set(g.escape.gate.x, 0.18, g.escape.gate.z)
      inner.scaling.setAll(0.78 + Math.sin(g.time * 8) * 0.26)
    }
    updateTrails(g)
    for (const item of carried) {
      item.setEnabled(false)
      if (!g) item.parent = null
    }
    for (const m of [marker, portal, slash, charge, marks.root]) m.setEnabled(false)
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
      const scratch = g?.swing && g.scratch
      const progress = g ? 1 - g.swing / 0.28 : 0
      const toss = g?.throwTime ? Math.sin(Math.PI * g.throwTime / 0.38) : 0
      const reach = scratch ? Math.sin(Math.PI * Math.sqrt(progress)) : 0
      body.rotation.y = scratch ? scratch.side * (0.4 - progress) * reach : 0
      legs.forEach((leg, k) => {
        const strike = scratch && k === (scratch.side > 0 ? 3 : 1)
        leg.rotation.x = walk ? Math.sin(now * 14) * (k === 0 || k === 3 ? 1 : -1) * 0.62 : 0
        leg.rotation.y = 0
        leg.position.x = k < 2 ? -0.34 : 0.34
        leg.scaling.setAll(1)
        if (strike) {
          leg.rotation.x = -2.1 * reach
          leg.position.x += scratch.side * 0.32 * reach
          leg.rotation.y = scratch.side * (1.1 - 2.4 * progress) * reach
          leg.scaling.set(1 + reach, 1 + 1.6 * reach, 1 + reach)
        } else if (g?.swing && !scratch && k % 2 === 1) leg.rotation.x = -1.6
        if (g?.weapon === 2 && k === 3) {
          leg.position.x = 0.74
          leg.rotation.x = -1.36 - toss * 1.2
          leg.rotation.y = 0.42 - toss * 0.6
          leg.scaling.setAll(1.24)
        }
      })
      head.rotation.y = 0
      if (g && g.weapon >= 0) {
        const item = carried[g.weapon]
        const inPaw = g.weapon === 2
        item.setEnabled(!inPaw || !g.throwTime)
        if (inPaw) {
          item.parent = legs[3]
          item.position.set(0.08, -0.71, 0.12)
          item.rotation.x = -legs[3].rotation.x
          item.scaling.setAll(0.86)
        } else {
          item.parent = head
          item.position.set(0, -0.215, 0.76)
          item.rotation.z = Math.sin(now * 5) * 0.08
          if (g.swing && g.weaponSwing === g.weapon) {
            const motion = Math.sin(progress * Math.PI)
            head.rotation.y = g.weapon === 0 ? -1.12 * motion : 0.55 * Math.sin(progress * Math.PI * 2)
            item.scaling.setAll(1 + 0.46 * motion)
          } else item.scaling.setAll(1)
        }
      }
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
        if (kind < 3) props[kind + 1].clone('item', n)!.setEnabled(true)
        else if (kind === 4) makeWeapon(2).parent = n
        else if (kind === 6) splash.clone('splash', n)!.setEnabled(true)
        else if (kind === 7) sparks.clone('sparks', n)!.setEnabled(true)
        else if (kind === 8) gemModel.clone('xp', n)!.setEnabled(true)
        else if (kind === 9) medkit.clone('medkit', n)!.setEnabled(true)
        else ball(n, 0, 0, 0, 1, 1, 1, kind === 3 ? 'ceff36' : 'd1fff0')
        items.set(p, n)
      }
      const m = items.get(p)!
      m.position.set(p.x, level, p.z)
      m.scaling.setAll(scale)
      return m
    }
    if (g) {
      setRuins(g.escape?.escaped ? g.escape.old.ruins : g.ruins)
      const local = districts.find((d) =>
        Math.abs(d.x - g.player.x) <= districtSize / 2 && Math.abs(d.z - g.player.z) <= districtSize / 2)!
      lighting.position.set(local.x, 0, local.z)
      lighting.scaling.x = local.mirror
      g.onScreen = (p) => {
        const q = project(p, g)
        return q.x > 0.015 && q.x < 0.985 && q.y > 0.06 && q.y < 0.99
      }
      sector.position.set(g.player.x, 0.065, g.player.z)
      for (let i = 0; i <= steps; i++) {
        const a = g.face + g.sightAngle * ((2 * i) / steps - 1)
        const dx = Math.sin(a), dz = Math.cos(a)
        const length = Math.min(ray(g.player, a, g.sightRange), ruinsDistance(g.player, a, g.ruins),
          (g.zone.x - Math.sign(dx) * g.player.x) / Math.abs(dx),
          (g.zone.z - Math.sign(dz) * g.player.z) / Math.abs(dz))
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
        const recoil = reducedMotion.matches ? 0 : e.hit / 0.17
        enemy.root.position.set(e.x, 0.045 * Math.sin(now * 7 + e.x) + recoil * 0.16, e.z)
        enemy.root.rotation.y = e.face
        enemy.root.rotation.x = -0.42 * recoil
        enemy.root.rotation.z = recoil * 0.29 + Math.sin(now * 5 + e.z) * 0.056
        for (const arm of enemy.arms) arm.rotation.x = e.wind ? -1.42 : -0.21
        if (g.lock === e) {
          marker.setEnabled(true)
          marker.position.set(e.x, 0.11, e.z)
        }
      }
      for (const c of g.cans) {
        const q = project(c, g)
        if (q.x > -0.1 && q.x < 1.1 && q.y > -0.1 && q.y < 1.1)
          show(c, -1, 0.12 + 0.065 * Math.sin(now * 4))
      }
      for (const d of g.drops) show(d, d.weapon, 0.13)
      for (const kit of g.medkits)
        if (g.onScreen(kit)) show(kit, 9, 0.14 + 0.06 * Math.sin(now * 4))
      for (const gem of g.gems) {
        if (!g.onScreen(gem)) continue
        const age = g.time - gem.born
        const bounce = Math.sin(Math.min(1, age / 0.3) * Math.PI)
        const level = 0.63 + bounce * 0.7 + Math.sin(age * 5) * 0.09
        const item = show(gem, 8, level, 1 + 0.09 * (gem.value - 1))
        item.rotation.y = age * 3
        item.rotation.x = -0.6
      }
      for (const s of g.shots) {
        if (!clear(g.player, s)) continue
        if (s.hostile) show(s, 3, 0.63, 0.47)
        else {
          const t = 1 - s.travel / s.distance
          const can = show(s, 4, 0.62 + Math.sin(t * Math.PI) * 1.3, 0.82)
          can.rotation.set(t * Math.PI * 3, s.a, t * Math.PI)
        }
      }
      for (const f of g.effects) {
        if (!clear(g.player, f)) continue
        if (f.kind === 'hit') {
          const t = (0.45 - f.life) / 0.24
          if (t >= 1) continue
          const size = (f.heavy ? 1.35 : 0.94) * (1 - t * t)
          const burst = show(f, 7, 1.26, size)
          burst.rotation.y = f.x + f.z + t * 0.28
        } else if (f.kind === 'splash') {
          const t = 1 - f.life / 0.45
          const blast = show(f, 6, 0.19, Math.sqrt(t))
          blast.scaling.y = Math.sin(Math.PI * t)
          blast.rotation.y = t
        } else show(f, 5, 1.3 - f.life * 2, f.life * 2)
      }
      if (g.open) {
        portal.setEnabled(true)
        const exit = g.exit
        portal.position.set(exit.x, 0.16, exit.z)
      }
      if (g.claw >= 0.55) {
        charge.setEnabled(true)
        charge.position.set(g.player.x, 0.18, g.player.z)
      }
      if (g.swing && g.scratch) {
        const { x, z, side, face, strong } = g.scratch
        const t = 1 - g.swing / 0.28
        const size = (strong ? 1.22 : 1) * (0.86 + 0.2 * t) * g.reachScale
        marks.root.setEnabled(true)
        marks.root.position.set(x, 0, z)
        marks.root.rotation.y = face + side * (0.32 - 0.7 * t)
        marks.root.scaling.set(side * size * Math.min(1, 0.4 + 3 * t), 1, size)
        marks.core.alpha = Math.min(0.99, (1 - t) * 2)
        marks.glow.alpha = marks.core.alpha * 0.64
        marks.glow.emissiveColor.set(1, strong ? 0.22 : 0.49, strong ? 0.51 : 0.14)
      } else if (g.swing && g.weaponSwing < 0) {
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
