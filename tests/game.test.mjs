import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.ts'
import { point, dist, angle, waypoint, exit, blocks, clear } from '../src/world.ts'
import { initial, settle } from '../src/save.ts'

function seeded() {
  let n = 1729
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
function blank() {
  const g = new Game(0, seeded())
  g.enemies = []
  return g
}
function run(g, seconds) {
  for (let i = 0; i < Math.round(seconds * 60); i++) g.tick(1 / 60)
}
test('視野、轉向、門框、遮擋與近戰', () => {
  const g = blank()
  assert.ok(g.visible(point(0, 10)))
  assert.ok(!g.visible(point(0, 13)))
  assert.ok(!g.visible(point(3.8, 10)))
  assert.ok(!g.visible(point(0, 2)))
  const e = g.spawn(0, false, point(0, 2))
  run(g, 0.85)
  assert.equal(g.hp, 100)
  g.face = Math.PI
  g.tick(0.01)
  assert.equal(g.lock, e)
  g.press('claw')
  run(g, 0.59)
  g.release('claw')
  g.tick(0.01)
  assert.equal(g.kills, 1)
  assert.equal(g.lock, undefined)
})
test('遠攻預警、受擊、翻滾、牆壁攔截', () => {
  for (const action of ['stay', 'dodge', 'wall']) {
    const g = blank()
    const e = g.spawn(3, true, point(0, 0))
    run(g, 1.1)
    assert.ok(e.wind > 0)
    assert.equal(g.hp, 100)
    run(g, 0.25)
    if (action === 'dodge') g.press('roll')
    if (action === 'wall') {
      g.player = point(0, -13)
      Object.assign(g.shots[0], { x: 0, z: -9, a: Math.PI })
    }
    run(g, 0.7)
    assert.equal(g.hp, action === 'stay' ? 84 : 100)
  }
})
test('掉落、換裝挑戰、每局只結算新獎勵', () => {
  const g = blank()
  for (const kind of [0, 1]) g.damage(g.spawn(kind, false, point(0, 4)), 999, 0)
  assert.equal(g.drops.length, 0)
  for (let i = 0; i < 50; i++) g.damage(g.spawn(2, false, point(0, 4)), 999, 0)
  assert.deepEqual(new Set(g.drops.map((d) => d.weapon)), new Set([0, 1, 2]))
  const first = g.pickup.weapon
  g.press('use')
  assert.equal(g.weapon, first)
  g.press('use')
  assert.equal(g.drops.length > 0, true)
  const data = initial()
  g.taken = 3
  g.used = new Set([0, 2])
  g.outcome = '錯過末班車'
  assert.deepEqual(settle(data, g), [false, false, true, false])
  g.outcome = '成功撤離'
  g.feats = new Set([0, 1, 2])
  assert.deepEqual(settle(data, g), [true, true, false, true])
  assert.deepEqual(settle(data, g), [false, false, false, false])
})
test('武器攻擊與獨立冷卻', () => {
  for (const weapon of [0, 1, 2]) {
    const g = blank()
    g.drops.push({ ...g.player, weapon })
    g.press('use')
    const e = g.spawn(0, false, point(0, 4.8))
    e.hp = 30
    g.press('weapon')
    run(g, 0.21)
    assert.equal(g.kills, 1)
    assert.ok(g.used.has(weapon))
    assert.ok(g.cd.weapon > 0)
    assert.equal(g.cd.claw, 0)
  }
})
test('貓咪專屬技能與長按低吼', () => {
  for (let id = 0; id < 3; id++) {
    const g = new Game(id)
    g.enemies[0].z = 5
    g.press('skill')
    g.release('skill')
    run(g, 0.4)
    if (id === 1) assert.ok(g.player.z > 7)
    else assert.equal(g.kills, 1)
    g.press('skill')
    run(g, 0.55)
    assert.ok(g.cd.roar > 0 && g.cd.skill > 0)
  }
})
test('三種地形穿越', () => {
  const g = blank()
  for (const b of blocks.filter((b) => b.action >= 0)) {
    g.player = point(b.x, b.z + 1.3)
    g.press('use')
    run(g, 0.6)
    assert.ok(g.player.z < b.z)
  }
  assert.equal(g.feats.size, 3)
})
test('飢餓、死亡、逾時與壓線撤離', () => {
  const g = blank()
  g.food = 0
  run(g, 13)
  assert.equal(g.outcome, '餓昏了')
  const dead = blank()
  dead.hp = 1
  dead.spawn(0, false, point(0, 4))
  run(dead, 1)
  assert.equal(dead.outcome, '被殭屍包圍了')
  for (const inside of [true, false]) {
    const g = blank()
    g.wave = 3
    g.time = 298
    if (inside) g.player = { ...exit }
    run(g, 2)
    assert.equal(g.outcome, inside ? '成功撤離' : '錯過末班車')
  }
})
for (let id = 0; id < 3; id++)
  test('五分鐘完整對局 ' + id, () => {
    const g = new Game(id, seeded())
    let goal
    while (!g.outcome) {
      const p = g.player
      const nearest = (list) => list.slice().sort((a, b) => dist(a, p) - dist(b, p))[0]
      const threat = nearest(g.enemies.filter((e) => clear(e, p)))
      if (g.food < 57 && !goal) goal = nearest(g.cans)
      if (!g.cans.includes(goal)) goal = undefined
      let target =
        goal || nearest(g.enemies.filter((e) => e.required)) || (g.time > 250 ? exit : point(0, 3))
      if (threat && dist(p, threat) < 2) {
        g.stick = point(0, 0)
        g.face = angle(p, threat)
        g.press('claw')
        g.release('claw')
      } else if (dist(p, target) > 0.35) {
        const a = angle(p, waypoint(p, target))
        g.stick = point(Math.sin(a), Math.cos(a))
      } else g.stick = point(0, 0)
      run(g, 0.1)
    }
    assert.equal(
      g.outcome,
      '成功撤離',
      JSON.stringify({
        time: g.time,
        hp: g.hp,
        food: g.food,
        pos: g.player,
        kills: g.kills,
        left: g.left,
        outcome: g.outcome,
      }),
    )
    assert.ok(g.time >= 272 - 1e-6 && g.time <= 300)
    assert.ok(g.taken >= 3 && g.kills >= 22)
  })
