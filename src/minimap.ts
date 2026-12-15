import type { Game } from './game.ts'
import { blocks, insideZone, zones, type Point } from './world.ts'

// North stays up. The square spans 44 world units, slightly wider than one district.
export function drawMinimap(canvas: HTMLCanvasElement, game: Game) {
  const ctx = canvas.getContext('2d')!
  const radius = 22
  const scale = canvas.width / (2 * radius)
  const { player, zone } = game
  const x = (p: Point) => radius + p.x - player.x
  const y = (p: Point) => radius - p.z + player.z
  const nearby = (p: Point) =>
    Math.abs(p.x - player.x) <= radius && Math.abs(p.z - player.z) <= radius
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.fillStyle = '#402338'
  ctx.fillRect(0, 0, 44, 44)
  ctx.save()
  ctx.beginPath()
  ctx.rect(radius - zone.x - player.x, radius - zone.z + player.z, zone.x * 2, zone.z * 2)
  ctx.fillStyle = '#141931'
  ctx.fill()
  ctx.strokeStyle = game.cleared === 3 ? '#b9b4d4' : '#ff916a'
  ctx.lineWidth = 0.65
  ctx.stroke()
  ctx.clip()
  ctx.fillStyle = '#535c7c'
  for (const b of blocks)
    ctx.fillRect(x(b) - b.w / 2, y(b) - b.d / 2, Math.max(0.65, b.w), Math.max(0.65, b.d))
  ctx.beginPath()
  ctx.moveTo(radius, radius)
  const forward = game.face - Math.PI / 2
  ctx.arc(radius, radius, game.sightRange, forward - game.sightAngle, forward + game.sightAngle)
  ctx.fillStyle = '#fff2ad2b'
  ctx.fill()
  if (zone.ruins) {
    const r = zone.ruins
    ctx.fillStyle = '#501e32'
    ctx.strokeStyle = '#fa693f'
    ctx.fillRect(radius - r.x - player.x, radius - r.z + player.z, r.x * 2, r.z * 2)
    ctx.strokeRect(radius - r.x - player.x, radius - r.z + player.z, r.x * 2, r.z * 2)
  }
  ctx.restore()

  ctx.lineWidth = 0.45
  ctx.strokeStyle = '#0a1026'
  ctx.lineJoin = 'round'
  function marker(p: Point, color: string, shape: number[][]) {
    ctx.beginPath()
    for (const [dx, dy] of shape) ctx.lineTo(x(p) + dx, y(p) + dy)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
    ctx.stroke()
  }
  for (const can of game.cans) {
    if (!nearby(can)) continue
    marker(can, '#55ffbf', [[-1.15,-1.35],[1.15,-1.35],[1.15,1.35],[-1.15,1.35]])
    ctx.fillStyle = '#13555c'
    ctx.fillRect(x(can) - 0.7, y(can) - 0.65, 1.4, 0.45)
  }
  for (const item of game.drops)
    if (nearby(item)) marker(item, '#ffce4f', [[0,-1.8],[1.6,0],[0,1.8],[-1.6,0]])
  for (const kit of game.medkits) {
    if (!nearby(kit)) continue
    marker(kit, '#ff89ad', [[-0.6,-1.7],[0.6,-1.7],[0.6,-0.6],[1.7,-0.6],[1.7,0.6],[0.6,0.6],
      [0.6,1.7],[-0.6,1.7],[-0.6,0.6],[-1.7,0.6],[-1.7,-0.6],[-0.6,-0.6]])
  }
  if (game.escape && !game.escape.escaped) {
    ctx.strokeStyle = '#51eaff'
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.arc(x(game.escape.gate), y(game.escape.gate), 1.6, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = '#0a1026'
    ctx.lineWidth = 0.45
  }
  // Pin the nearest exit to the edge even when it is outside the local view.
  const exit = game.exit
  const dx = exit.x - player.x, dz = exit.z - player.z
  const factor = Math.max(1, Math.abs(dx) / 19, Math.abs(dz) / 19)
  const flag = { x: player.x + dx / factor, z: player.z + dz / factor }
  marker(flag, game.open ? '#74ffff' : '#84bcff',
    [[-1.5,2.1],[-1.5,-2.1],[2,-2.1],[1.1,-0.8],[2,0.4],[-0.65,0.4],[-0.65,2.1]])
  ctx.save()
  ctx.translate(radius, radius)
  ctx.rotate(game.face)
  ctx.translate(-radius, -radius)
  marker(player, '#fffdf0', [[0,-2.5],[1.9,1.9],[0,1.05],[-1.9,1.9]])
  ctx.restore()
  const current = zones.find((area) => insideZone(player, area))!
  canvas.nextElementSibling!.textContent = current.name + ' · ' + (zones.indexOf(current) + 1) + '/4'
}
