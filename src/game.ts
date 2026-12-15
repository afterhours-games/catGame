import {
  point,
  angle,
  dist,
  offset,
  move,
  clear,
  blocked,
  freeSpot,
  waypoint,
  blocks,
  halfAngle,
  supplies,
  exit,
  type Point,
  type Block,
} from './world.ts'

export const cats = [
  { name: '魚鬆', role: '均衡型', skill: '雙掌拍', desc: '連拍兩下，擊退前方的殭屍', cool: 12 },
  { name: 'Pillow', role: '敏捷型', skill: '橘影衝刺', desc: '快速向前衝刺，躲開包圍', cool: 10 },
  { name: '東東', role: '重爪型', skill: '重爪拍地', desc: '重擊地面，打斷近身攻擊', cool: 15 },
]
export const weapons = ['逗貓棒', '衣架', '丟罐頭']
export const outfits = ['鯛魚燒頭套', '紙箱外套', '章魚頭套', '鯊魚連身裝']
export const tasks = [
  '首次成功撤離',
  '累計吃掉 6 份罐頭',
  '一局內用兩種武器各擊倒殭屍',
  '一局內跳躍、攀爬、鑽縫並撤離',
]
export const waves = [
  { time: 45, types: [0, 0, 0, 0, 0] },
  { time: 120, types: [2, 1, 0, 1, 2, 0, 0] },
  { time: 210, types: [1, 2, 0, 1, 3, 0, 1, 2, 0, 0] },
]
export const clock = (t: number) =>
  Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
export type Outfit = { hat: number; suit: number }
export type Enemy = Point & {
  kind: number
  hp: number
  max: number
  face: number
  goal: Point
  via: Point
  routeTime: number
  alert: number
  required: boolean
  wind: number
  reload: number
  hit: number
}
type Shot = Point & { hostile: boolean; travel: number; a: number }
type Drop = Point & { weapon: number }
type Effect = Point & { color: string; life: number }
export type Outcome = '成功撤離' | '餓昏了' | '被殭屍包圍了' | '錯過末班車'
export const stamp = (p: Point) => point(p.x, p.z)
export class Game {
  cat: number
  player = point(0, 3)
  face = 0
  stick = point(0, 0)
  hp = 100
  food = 100
  time = 0
  taken = 0
  kills = 0
  wave = 0
  weapon = -1
  used = new Set<number>()
  feats = new Set<number>()
  cans = supplies.map(stamp)
  enemies: Enemy[] = []
  drops: Drop[] = []
  shots: Shot[] = []
  effects: Effect[] = []
  queue: number[] = []
  arrival = 0
  patrol = 18
  hold = 0
  outcome: Outcome | null = null
  claw = -1
  skill = -1
  swing = 0
  arc = 0
  invincible = 0
  roll = 0
  dash = 0
  second = 0
  cd = { roll: 0, skill: 0, roar: 0, weapon: 0, claw: 0 }
  lock?: Enemy
  cross?: { start: Point; end: Point; progress: number; action: number }
  feedback = (message: string) => {}
  sound = (tone: number) => {}
  onScreen = (p: Point) => true
  random: () => number
  constructor(cat: number, random = Math.random) {
    this.cat = cat
    this.random = random
    this.spawn(0, false, point(0, 6.7))
  }
  get left() {
    return this.queue.length + this.enemies.filter((e) => e.required).length
  }
  get open() {
    return this.wave === 3 && !this.left && this.time >= 270
  }
  get pickup() {
    return this.drops.find((d) => dist(d, this.player) < 1.55 && clear(d, this.player))
  }
  get passage() {
    return blocks.find(
      (b) =>
        b.action >= 0 &&
        Math.abs(this.player.x - b.x) < b.w / 2 &&
        Math.abs(this.player.z - b.z) < b.d / 2 + 1.6,
    )
  }
  visible(e: Point) {
    return (
      dist(this.player, e) <= 9 &&
      Math.cos(angle(this.player, e) - this.face) >= Math.cos(halfAngle) &&
      clear(this.player, e) &&
      this.onScreen(e)
    )
  }
  target(range: number) {
    const possible = this.enemies.filter((e) => this.visible(e) && dist(e, this.player) <= range)
    if (this.lock && possible.includes(this.lock)) return this.lock
    const score = (e: Enemy) => Math.cos(angle(this.player, e) - this.face)
    return possible.sort((a, b) => score(b) - score(a))[0]
  }
  spawn(kind: number, required: boolean, pos?: Point) {
    const hp = [40, 35, 105, 240][kind]
    let p = pos
    if (!p) {
      for (let i = 0; i < 24; i++) {
        const dir = this.random() * Math.PI * 2
        const candidate = offset(this.player, dir, 9.5 + this.random() * 4)
        if (Math.max(Math.abs(candidate.x), Math.abs(candidate.z)) < 17 && !blocked(candidate, 0.55)) {
          p = candidate
          break
        }
      }
    }
    p ??= freeSpot(point(-this.player.x, -this.player.z + 10))
    const e = {
      ...p,
      kind,
      hp,
      max: hp,
      face: angle(p, this.player),
      goal: stamp(this.player),
      via: stamp(p),
      routeTime: 0,
      alert: 0,
      required,
      wind: 0,
      reload: 0,
      hit: 0,
    }
    this.enemies.push(e)
    return e
  }
  hear(p: Point, radius: number) {
    for (const e of this.enemies)
      if (dist(p, e) < radius) {
        e.goal = stamp(p)
        e.alert = 3
      }
  }
  damage(e: Enemy, amount: number, push: number, source = -1) {
    if (e.hp <= 0) return
    e.hp -= amount
    e.hit = 0.17
    if (push) {
      if (e.kind < 2 || source === 1) e.wind = 0
      for (let i = 0; i < 10; i++) move(e, angle(this.player, e), push * (e.kind >= 2 ? 0.03 : 0.1))
    }
    if (e.hp > 0) return
    this.kills++
    if (source >= 0) this.used.add(source)
    this.effects.push({ ...stamp(e), color: '#bdffed', life: 0.45 })
    if (e.kind === 3 || (e.kind === 2 && this.random() < 0.5)) {
      this.drops.push({ ...stamp(e), weapon: Math.floor(this.random() * 3) })
      this.feedback('大殭屍掉了武器！靠近拾取')
    }
  }
  sweep(range: number, power: number, push: number, source = -1) {
    this.swing = 0.28
    this.arc = range
    this.sound(power > 35 ? 160 : 310)
    this.hear(this.player, 5)
    const focus = this.target(range)
    for (const e of this.enemies) {
      if (!this.visible(e) || dist(e, this.player) > range) continue
      if (source === 1 && e !== focus) continue
      this.damage(e, power, push, source)
    }
  }
  press(key: string) {
    if (this.cross || this.outcome) return
    if (key === 'claw' && !this.cd.claw) this.claw = 0
    if (key === 'skill') this.skill = 0
    if (key === 'roll' && !this.cd.roll) {
      this.cancel()
      this.cd.roll = 2
      this.invincible = 0.46
      this.roll = 0.36
      this.sound(460)
    }
    if (key === 'weapon' && this.weapon >= 0 && !this.cd.weapon) {
      if (this.weapon === 2) {
        const target = this.target(9)
        if (!target) {
          this.feedback('轉向視野內的殭屍')
          return
        }
        this.shots.push({
          ...this.player,
          a: angle(this.player, target),
          travel: dist(this.player, target),
          hostile: false,
        })
        this.sound(650)
      } else if (this.weapon === 1) this.sweep(3.5, 60, 1, 1)
      else this.sweep(3.1, 38, 1.7, 0)
      this.cd.weapon = [0.85, 0.65, 1][this.weapon]
    }
    if (key === 'use') {
      const drop = this.pickup,
        gate = this.passage
      if (drop) {
        this.weapon = drop.weapon
        this.drops.splice(this.drops.indexOf(drop), 1)
        this.sound(880)
        this.feedback('已裝備 ' + weapons[this.weapon])
      } else if (gate) this.traverse(gate)
    }
  }
  traverse(b: Block) {
    this.cancel()
    const end = point(this.player.x, b.z + Math.sign(b.z - this.player.z) * (b.d / 2 + 0.65))
    this.cross = { start: stamp(this.player), end, progress: 0, action: b.action }
    this.face = angle(this.player, end)
    this.invincible = 0.6
  }
  release(key: string) {
    if (key === 'claw' && this.claw >= 0) {
      const strong = this.claw >= 0.55
      this.sweep(strong ? 2.45 : 2.05, (this.cat === 2 ? 28 : 20) * (strong ? 2 : 1), strong ? 1 : 0)
      this.cd.claw = strong ? 0.45 : 0.25
      this.claw = -1
    }
    if (key === 'skill' && this.skill >= 0) {
      this.skill = -1
      if (this.cd.skill) return
      this.cd.skill = cats[this.cat].cool
      if (this.cat === 0) {
        this.sweep(2.8, 36, 0)
        this.second = 0.2
      }
      if (this.cat === 1) {
        this.dash = 0.32
        this.invincible = 0.48
        this.sound(700)
      }
      if (this.cat === 2) this.sweep(3.3, 105, 1.5)
    }
  }
  cancel() {
    this.claw = this.skill = -1
  }
  hurt(n: number) {
    if (this.invincible > 0) return
    this.hp = Math.max(0, this.hp - n)
    this.invincible = 0.85
    this.sound(92)
  }
  advance(dt: number) {
    if (this.cross) {
      const c = this.cross
      c.progress = Math.min(1, c.progress + dt / 0.55)
      this.player.z = c.start.z + (c.end.z - c.start.z) * c.progress
      if (c.progress === 1) {
        this.feats.add(c.action)
        this.cross = undefined
      }
      return
    }
    const walking = Math.hypot(this.stick.x, this.stick.z) > 0.14
    if (walking && !this.roll && !this.dash) this.face = Math.atan2(this.stick.x, this.stick.z)
    const speed = this.dash ? 17 : this.roll ? 9 : walking ? (this.cat === 1 ? 5.15 : 4.35) : 0
    if (speed) move(this.player, this.face, speed * dt)
    if (this.claw >= 0) {
      if (this.claw < 0.55 && this.claw + dt >= 0.55) this.sound(960)
      this.claw += dt
    }
    if (this.skill >= 0 && (this.skill += dt) >= 0.48) {
      this.skill = -1
      if (!this.cd.roar) {
        this.cd.roar = 6
        this.sweep(3.4, 5, 2.6)
        this.hear(this.player, 13)
        this.feedback('低吼！')
      } else this.feedback('低吼冷卻中')
    }
    if (this.second > 0 && (this.second -= dt) <= 0) this.sweep(2.8, 42, 1.6)
    const i = this.cans.findIndex((c) => dist(c, this.player) < 1 && clear(this.player, c))
    if (i >= 0 && this.food < 100) {
      this.food = Math.min(100, this.food + 45)
      this.cans.splice(i, 1)
      this.taken++
      this.sound(1080)
      this.feedback('吃到罐頭！')
    }
  }
  think(e: Enemy, dt: number) {
    const p = this.player,
      d = dist(e, p),
      a = angle(e, p)
    const sees = !this.cross && d < 10 && clear(e, p) && (d < 3 || Math.cos(a - e.face) > -0.25)
    if (sees || (!this.cross && d < 5 && Math.hypot(this.stick.x, this.stick.z) > 0.14)) {
      e.goal = stamp(p)
      e.alert = 3
    } else e.alert = Math.max(0, e.alert - dt)
    e.hit = Math.max(0, e.hit - dt)
    e.reload = Math.max(0, e.reload - dt)
    const boss = e.kind === 3
    const reach = boss ? 8 : e.kind === 2 ? 1.65 : 1.25
    if (e.wind > 0) {
      e.wind = Math.max(0, e.wind - dt)
      if (!e.wind) {
        if (boss) {
          this.shots.push({ ...stamp(e), a: e.face, hostile: true, travel: 12 })
        } else if (d < reach + 0.3 && this.visible(e)) this.hurt(e.kind === 2 ? 18 : 10)
        e.reload = boss ? 3 : 1.3
      }
      return
    }
    if (sees && d <= reach && !e.reload) {
      e.wind = boss ? 1.28 : e.kind === 1 ? 0.42 : 0.65
      e.face = a
      return
    }
    if (sees && d < Math.min(reach, 1)) return
    e.routeTime -= dt
    if (e.routeTime <= 0 || dist(e, e.via) < 0.12) {
      if (!e.alert) {
        if (e.required && !this.cross) e.goal = freeSpot(p)
        else if (dist(e, e.goal) < 0.5) e.goal = freeSpot(offset(e, this.random() * 6.28, 5))
      }
      e.via = waypoint(e, e.goal)
      e.routeTime = 0.35
    }
    if (dist(e, e.via) < 0.08) return
    e.face = angle(e, e.via)
    const speed = e.alert || e.required ? [1.24, d < 6 ? 3.55 : 2.3, 1.06, 1.38][e.kind] : 0.7
    move(e, e.face, speed * dt)
  }
  projectiles(dt: number) {
    this.shots = this.shots.filter((s) => {
      const step = Math.min(s.travel, dt * (s.hostile ? 5.4 : 12))
      const next = offset(s, s.a, step)
      if (!clear(s, next)) return false
      Object.assign(s, next)
      s.travel -= step
      if (s.hostile && dist(s, this.player) < 0.62) {
        this.hurt(16)
        return false
      }
      if (!s.hostile && (s.travel <= 0 || this.enemies.some((e) => dist(s, e) < 0.5))) {
        for (const e of this.enemies) if (dist(e, s) < 1.7 && clear(s, e)) this.damage(e, 54, 1.2, 2)
        this.hear(s, 8)
        this.effects.push({ ...stamp(s), color: '#ffba58', life: 0.45 })
        return false
      }
      return s.travel > 0
    })
  }
  tick(dt: number) {
    if (this.outcome) return
    dt = Math.min(dt, 300 - this.time)
    this.time += dt
    for (const key of Object.keys(this.cd) as (keyof typeof this.cd)[])
      this.cd[key] = Math.max(0, this.cd[key] - dt)
    for (const key of ['roll', 'dash', 'invincible', 'swing'] as const)
      this[key] = Math.max(0, this[key] - dt)
    this.food = Math.max(0, this.food - 0.75 * dt)
    this.advance(dt)
    if (!this.food) this.hp = Math.max(0, this.hp - 8 * dt)
    if (this.wave < 3 && this.time >= waves[this.wave].time) {
      this.queue.push(...waves[this.wave++].types)
      this.feedback('第 ' + this.wave + ' 波屍潮來了！')
    }
    if (this.queue.length && this.time >= this.arrival && this.enemies.length < 20) {
      this.spawn(this.queue.shift()!, true)
      this.arrival = this.time + 1.25
    }
    if (this.time >= this.patrol && this.enemies.length < 12 && this.time < 263) {
      this.spawn(this.wave >= 2 && this.random() < 0.35 ? 1 : 0, false)
      this.patrol = this.time + 18
    }
    for (const e of this.enemies) if (e.hp > 0) this.think(e, dt)
    this.projectiles(dt)
    this.enemies = this.enemies.filter((e) => e.hp > 0)
    this.effects = this.effects.filter((f) => (f.life -= dt) > 0)
    this.lock = this.target([3.1, 3.5, 9][this.weapon] ?? 2.05)
    this.hold = this.open && dist(this.player, exit) < 1.7 ? this.hold + Math.min(dt, this.time - 270) : 0
    if (this.hp <= 0) this.outcome = this.food ? '被殭屍包圍了' : '餓昏了'
    else if (this.hold >= 2 - 1e-6) this.outcome = '成功撤離'
    else if (this.time >= 300 - 1e-6) this.outcome = '錯過末班車'
  }
}
