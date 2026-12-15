import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, waves, upgrades, zombies } from '../src/game.ts'
import { point, dist, angle, waypoint, exit, exits, blocks, blocked, supplies, clear, insideZone } from '../src/world.ts'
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
test('封鎖線阻擋移動，清完每波才開放下一區與補給', () => {
  const g = blank()
  assert.ok([...supplies, ...exits].every((p) => !blocked(p)))
  g.stick = point(1, 0)
  run(g, 5)
  assert.ok(g.player.x > 17 && g.player.x < 18)
  g.press('roll')
  run(g, 0.5)
  assert.ok(g.player.x < 18)
  assert.ok(blocked(point(90, 3)))
  g.stick = point(0, 0)
  g.cans.shift()
  for (const [i, wave] of waves.entries()) {
    g.time = wave.time
    run(g, 0.1)
    assert.equal(g.left, [12, 18, 24][i])
    assert.ok(g.waveStarted >= wave.time && g.time - g.waveStarted < 0.1)
    assert.equal(g.cleared, i)
    assert.ok(g.enemies.every((e) => insideZone(e, g.zone) && !blocked(e)))
    g.queue = []
    g.tick(0.01)
    assert.equal(g.cleared, i)
    for (const e of g.enemies) if (e.required) g.damage(e, 999, 0)
    g.tick(0.01)
    assert.equal(g.cleared, i + 1)
    const escape = g.escape
    assert.equal(escape.deadline - g.time, 5)
    assert.ok(dist(g.player, escape.gate) <= 4.01 && clear(g.player, escape.gate, 0.38))
    g.player = { ...escape.gate }
    g.tick(0.01)
    assert.ok(escape.escaped)
    assert.ok(!insideZone(g.player, escape.old))
    assert.ok(!insideZone(escape.gate, g.zone))
    assert.equal(g.cans.length, [5, 15, 80][i])
    assert.ok(g.cans.every((p) => insideZone(p, g.zone)))
    assert.ok(g.medkits.every((p) => insideZone(p, g.zone)))
    run(g, 5)
    assert.equal(g.escape, undefined)
    assert.equal(g.outcome, null)
  }
  const far = blank()
  far.player = point(-72, -88)
  far.time = 270
  far.wave = 3
  far.cleared = 3
  assert.equal(dist(far.player, far.exit), 0)
  run(far, 2)
  assert.equal(far.outcome, '成功撤離')
})
test('舊區五秒後爆炸，無敵也會死亡，越界逃生後無法折返', () => {
  const g = blank()
  g.wave = 1
  g.tick(0.01)
  run(g, 4.9)
  assert.equal(g.outcome, null)
  g.press('roll')
  run(g, 0.1)
  assert.equal(g.outcome, '舊區爆炸')
  assert.equal(g.hp, 0)
  const safe = blank()
  safe.player = point(-17, 3)
  safe.wave = 1
  safe.tick(0.01)
  safe.stick = point(-1, 0)
  run(safe, 0.5)
  assert.ok(safe.escape.escaped)
  safe.stick = point(1, 0)
  run(safe, 5)
  assert.ok(safe.player.x < -18 && safe.blastTime > 0)
  assert.equal(safe.outcome, null)
})
test('急救包隨機放在空地，滿血保留，受傷自動回復最多 35', () => {
  const g = blank()
  assert.equal(g.medkits.length, 2)
  assert.ok(g.medkits.every((kit) => !blocked(kit, 0.9) && insideZone(kit, g.zone)))
  g.player = { ...g.medkits[0] }
  run(g, 0.1)
  assert.equal(g.medkits.length, 2)
  g.hp = 50
  run(g, 0.1)
  assert.equal(g.hp, 85)
  g.player = { ...g.medkits[0] }
  run(g, 0.1)
  assert.equal(g.hp, 100)
  assert.equal(g.medkits.length, 0)
})
test('狂奔屍近身快攻、鐵甲巨屍抗擊退、毒刺屍三向攻擊', () => {
  const g = blank()
  g.spawn(4, false, point(0, 5))
  run(g, 0.6)
  assert.equal(g.hp, 100 - zombies[4].damage)
  const tank = g.spawn(5, false, point(0, 4.9))
  g.damage(tank, 20, 2)
  assert.equal(tank.z, 4.9)
  const ranged = blank()
  ranged.spawn(6, false, point(0, 7))
  run(ranged, 1.2)
  assert.equal(new Set(ranged.shots.map((s) => s.a)).size, 3)
})
test('九隻開場，飽食度每秒消耗 1.2，每波提高近戰與遠攻傷害', () => {
  assert.equal(new Game(0).enemies.length, 9)
  const g = blank()
  run(g, 5)
  assert.ok(Math.abs(g.food - 94) < 0.001)
  for (const base of [10, 16, 18]) {
    for (let wave = 0; wave <= 3; wave++) {
      const game = blank()
      game.wave = wave
      game.hurt(base)
      assert.equal(game.hp, 100 - Math.round(base * (1 + wave / 10)))
    }
  }
})
test('揮空不觸發打擊，多目標各顯示傷害但只播放一次命中音效', () => {
  const g = blank()
  const sounds = []
  g.sound = (cue) => sounds.push(cue)
  g.press('claw')
  g.release('claw')
  assert.deepEqual(sounds, ['scratch'])
  assert.equal(g.effects.length, 0)
  run(g, 0.3)
  for (const x of [-0.5, 0.5]) g.spawn(0, false, point(x, 4.5))
  g.press('claw')
  g.release('claw')
  assert.equal(sounds.filter((s) => s === 'impact').length, 1)
  assert.equal(g.effects.length, 2)
  assert.ok(g.effects.every((f) => f.kind === 'hit' && f.amount === 20))
  run(g, 0.5)
  assert.equal(g.effects.length, 0)
  g.press('claw')
  g.release('claw')
  assert.ok(sounds.includes('crush'))
})
test('前爪交替抓擊，爪痕保留出手時的方向', () => {
  const g = blank()
  const ahead = g.spawn(0, false, point(0, 4.5))
  const behind = g.spawn(0, false, point(0, 1.5))
  g.press('claw')
  g.release('claw')
  assert.equal(ahead.hp, 20)
  assert.equal(behind.hp, 40)
  const first = g.scratch
  g.face = Math.PI
  assert.equal(first.face, 0)
  run(g, 0.3)
  g.press('claw')
  run(g, 0.56)
  g.release('claw')
  assert.equal(g.scratch.side, -first.side)
  assert.ok(g.scratch.strong)
})
test('陰影中的殭屍能從背後攻擊，牆壁與翻滾仍能擋下傷害', () => {
  for (const action of ['stay', 'wall', 'roll']) {
    const g = blank()
    const e = g.spawn(0, false, point(0, 2))
    assert.equal(g.visible(e), false)
    run(g, 0.5)
    assert.ok(e.wind)
    if (action === 'wall') {
      g.player = point(3, 7.3)
      Object.assign(e, point(3, 8.7))
      assert.equal(clear(e, g.player), false)
    }
    if (action === 'roll') g.press('roll')
    run(g, 0.25)
    assert.equal(g.hp, action === 'stay' ? 88 : 100)
  }
})
test('經驗晶石掉落、隔牆阻擋、連續升級與選擇時暫停', () => {
  const g = blank()
  g.player = point(3, 7.3)
  for (const kind of [0, 2, 3]) {
    const enemy = g.spawn(kind, false, point(3, 8.7))
    g.damage(enemy, 999, 0)
    g.damage(enemy, 999, 0)
  }
  run(g, 1)
  assert.equal(g.gems.length, 3)
  assert.equal(g.xp, 0)
  g.player = point(3, 9)
  run(g, 0.2)
  assert.equal(g.level, 2)
  assert.equal(g.gems.length, 0)
  assert.equal(new Set(g.choices).size, 3)
  const time = g.time
  g.press('roll')
  run(g, 1)
  assert.equal(g.roll, 0)
  assert.equal(g.time, time)
  g.chooseUpgrade(9)
  assert.equal(g.choices.length, 3)
  const first = g.choices[0].key
  g.chooseUpgrade(0)
  assert.equal(g.ranks[first], 1)
  assert.equal(g.level, 3)
  assert.equal(g.choices.length, 3)
  g.chooseUpgrade(2)
  assert.equal(g.xp, 2)
  assert.equal(g.choices.length, 0)
  run(g, 0.2)
  assert.ok(g.time > time)
})
test('六種升級影響視野、步速、防禦、攻擊、飽食與近戰距離', () => {
  const g = blank()
  const anglePoint = point(3, 5)
  assert.equal(g.visible(anglePoint), false)
  for (const upgrade of upgrades) {
    g.choices = [upgrade]
    g.chooseUpgrade(0)
  }
  assert.ok(g.visible(anglePoint))
  assert.equal(g.sightRange, 10)
  g.hurt(10)
  assert.equal(g.hp, 91)
  g.stick = point(1, 0)
  run(g, 1)
  assert.ok(Math.abs(g.player.x - 4.35 * 1.1) < 0.001)
  assert.ok(Math.abs(g.food - 98.98) < 0.001)
  g.player = point(0, 3)
  g.face = 0
  const e = g.spawn(0, false, point(0, 5.35))
  g.press('claw')
  g.release('claw')
  assert.equal(e.hp, 16)
  for (const weapon of [0, 1, 2]) {
    g.weapon = weapon
    assert.equal(g.attackRange, [3.1 * 1.2, 3.5 * 1.2, 9][weapon])
  }
})
test('視野、轉向、門框、遮擋與近戰', () => {
  const g = blank()
  assert.ok(g.visible(point(0, 10)))
  assert.ok(!g.visible(point(0, 13)))
  assert.ok(!g.visible(point(3.8, 10)))
  assert.ok(!g.visible(point(0, 2)))
  const e = g.spawn(0, false, point(0, 2))
  run(g, 0.85)
  assert.equal(g.hp, 88)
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
    assert.equal(g.hp, action === 'stay' ? 80 : 100)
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
test('拾取武器會取消蓄力，並取代普通攻擊與冷卻', () => {
  for (const weapon of [0, 1, 2]) {
    const g = blank()
    g.drops.push({ ...g.player, weapon })
    g.press('claw')
    g.press('use')
    g.release('claw')
    assert.equal(g.swing, 0)
    const e = g.spawn(0, false, point(0, 4.8))
    e.hp = 30
    g.press('claw')
    g.release('claw')
    assert.equal(g.claw, -1)
    assert.equal(g.scratch, undefined)
    run(g, 0.21)
    assert.equal(g.kills, 1)
    assert.ok(g.used.has(weapon))
    assert.ok(g.cd.claw > 0)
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
  g.wave = g.cleared = 3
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
    g.wave = g.cleared = 3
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
      if (g.choices.length) {
        const priority = ['defense', 'power', 'reach', 'speed', 'vision', 'satiety']
        const pick = priority.find((key) => g.choices.some((choice) => choice.key === key))
        g.chooseUpgrade(g.choices.findIndex((choice) => choice.key === pick))
        continue
      }
      const p = g.player
      const nearest = (list) => list.slice().sort((a, b) => dist(a, p) - dist(b, p))[0]
      const threat = nearest(g.enemies.filter((e) => clear(e, p)))
      if (g.food < 57 && !goal) goal = nearest(g.cans)
      if (!g.cans.includes(goal)) goal = undefined
      const fleeing = g.escape && !g.escape.escaped
      const heal = g.hp < 65 && nearest(g.medkits)
      const target = fleeing ? g.escape.gate :
        goal || heal || nearest(g.enemies.filter((e) => e.required)) || (g.cleared === 3 ? g.exit : p)
      if (!fleeing && threat && dist(p, threat) < g.attackRange) {
        g.stick = point(0, 0)
        g.face = angle(p, threat)
        g.press('claw')
        g.release('claw')
      } else if (dist(p, target) > 0.35) {
        const a = angle(p, waypoint(p, target, g.zone))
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
    assert.ok(g.level > 1)
    assert.ok(g.taken >= 3 && g.kills >= 22)
  })
