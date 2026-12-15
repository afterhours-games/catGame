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
  zones,
  insideZone,
  nearestExit,
  districts,
  escapeRoute,
  type Zone,
  type Point,
  type Block,
} from './world.ts'
import type { Sound } from './audio.ts'

export const cats = [
  { name: '魚鬆', role: '均衡型', skill: '雙掌拍', desc: '連拍兩下，擊退前方的殭屍', cool: 12 },
  { name: 'Pillow', role: '敏捷型', skill: '橘影衝刺', desc: '快速向前衝刺，躲開包圍', cool: 10 },
  { name: '東東', role: '重爪型', skill: '重爪拍地', desc: '重擊地面，打斷近身攻擊', cool: 15 },
]
export const weapons = ['逗貓棒', '衣架', '丟罐頭']
export const upgrades = [
  { key: 'vision', name: '夜視貓眼', icon: 'eye', desc: '視野加寬 20°，看得更遠' },
  { key: 'speed', name: '輕巧步伐', icon: 'wind', desc: '走路速度提升 10%' },
  { key: 'defense', name: '厚實絨毛', icon: 'shield', desc: '受到的殭屍傷害減少 15%' },
  { key: 'power', name: '強力貓掌', icon: 'zap', desc: '所有攻擊傷害提升 20%' },
  { key: 'satiety', name: '耐餓體質', icon: 'fish', desc: '飽食度消耗減慢 15%' },
  { key: 'reach', name: '伸展長爪', icon: 'move-horizontal', desc: '抓擊、逗貓棒與衣架距離增加 20%' },
] as const
type Upgrade = (typeof upgrades)[number]
export const outfits = ['鯛魚燒頭套', '紙箱外套', '章魚頭套', '鯊魚連身裝']
export const tasks = [
  '首次成功撤離',
  '累計吃掉 6 份罐頭',
  '一局內用兩種武器各擊倒殭屍',
  '一局內跳躍、攀爬、鑽縫並撤離',
]
export const zombies = [
  { name: '', hp: 40, damage: 12, speed: 1.24, reach: 1.25, wind: 0.65, reload: 1.3, xp: 1 },
  { name: '', hp: 35, damage: 13, speed: 2.3, reach: 1.25, wind: 0.42, reload: 1.3, xp: 1 },
  { name: '大殭屍', hp: 105, damage: 22, speed: 1.06, reach: 1.65, wind: 0.65, reload: 1.3, xp: 3 },
  { name: '首領', hp: 240, damage: 20, speed: 1.38, reach: 8, wind: 1.28, reload: 3, xp: 6 },
  { name: '狂奔屍', hp: 80, damage: 17, speed: 2.8, reach: 1.35, wind: 0.36, reload: 0.95, xp: 3 },
  { name: '鐵甲巨屍', hp: 190, damage: 30, speed: 1.18, reach: 2.15, wind: 1.05, reload: 2.1, xp: 5 },
  { name: '毒刺屍', hp: 145, damage: 23, speed: 1.65, reach: 7, wind: 1.1, reload: 2.6, xp: 5 },
]
export const waves = [
  { time: 45, types: [0, 0, 0, 1, 0, 0, 2, 0, 0, 4, 0, 0] },
  { time: 120, types: [2, 1, 0, 4, 2, 0, 0, 1, 0, 5, 0, 1, 0, 4, 0, 2, 0, 0] },
  { time: 210, types: [1, 2, 0, 4, 3, 0, 1, 5, 0, 0, 6, 0, 1, 0, 2, 4, 0, 0, 1, 5, 0, 6, 0, 0] },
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
type Shot = Point & { hostile: boolean; travel: number; distance: number; a: number; damage: number }
type Drop = Point & { weapon: number }
type Gem = Point & { value: number; born: number }
type Effect = Point & { life: number } & (
  | { kind: 'splash' | 'defeat' }
  | { kind: 'hit'; amount: number; heavy: boolean }
)
export type Outcome = '成功撤離' | '餓昏了' | '被殭屍包圍了' | '錯過末班車' | '舊區爆炸'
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
  level = 1
  xp = 0
  gems: Gem[] = []
  choices: Upgrade[] = []
  ranks = { vision: 0, speed: 0, defense: 0, power: 0, satiety: 0, reach: 0 }
  wave = 0
  waveStarted = -Infinity
  lastImpact = -Infinity
  cleared = 0
  ruins?: Point
  escape?: { gate: Point; landing: Point; old: Zone; deadline: number; escaped: boolean }
  blastTime = -Infinity
  medkits: Point[] = []
  weapon = -1
  used = new Set<number>()
  feats = new Set<number>()
  cans = supplies.filter((p) => insideZone(p, this.zone)).map(stamp)
  enemies: Enemy[] = []
  drops: Drop[] = []
  shots: Shot[] = []
  effects: Effect[] = []
  queue: number[] = []
  arrival = 0
  patrol = 6
  hold = 0
  outcome: Outcome | null = null
  claw = -1
  skill = -1
  swing = 0
  weaponSwing = -1
  strikeAngle = 0
  strikeDistance = 0
  throwTime = 0
  scratch?: Point & { face: number; side: number; strong: boolean }
  paw = -1
  arc = 0
  invincible = 0
  roll = 0
  dash = 0
  second = 0
  cd = { roll: 0, skill: 0, roar: 0, claw: 0 }
  lock?: Enemy
  cross?: { start: Point; end: Point; progress: number; action: number }
  feedback = (message: string) => {}
  sound = (cue: Sound) => {}
  onScreen = (p: Point) => true
  random: () => number
  constructor(cat: number, random = Math.random) {
    this.cat = cat
    this.random = random
    this.spawn(0, false, point(0, 6.7))
    this.spawn(0, false, point(-4.3, 6.2))
    this.spawn(0, false, point(4.6, 6.4))
    for (let i = 0; i < 6; i++) this.spawn(i === 2 ? 2 : 0, false)
    this.placeMedkits()
  }
  get zone(): Zone {
    return { ...zones[this.cleared], ruins: this.ruins }
  }
  placeMedkits() {
    for (const center of districts) {
      if (!insideZone(center, this.zone)) continue
      const locations = []
      for (let x = -13; x <= 13; x += 4)
        for (let z = -13; z <= 13; z += 4) {
          const p = point(center.x + x, center.z + z)
          if (!blocked(p, 0.9) && dist(p, this.player) > 3 && this.cans.every(c => dist(c, p) > 2))
            locations.push(p)
        }
      for (let i = 0; i < 2 && locations.length; i++) {
        const index = Math.floor(this.random() * locations.length)
        this.medkits.push(locations.splice(index, 1)[0])
      }
    }
  }
  startEscape() {
    const old = this.zone
    this.cleared = this.wave
    const route = escapeRoute(this.cross?.end ?? this.player, old, this.zone)
    this.escape = { ...route, old, deadline: this.time + 5, escaped: false }
    this.sound('wave')
    this.feedback('進入藍色傳送圈，逃往' + this.zone.name)
  }
  updateEscape() {
    const escape = this.escape
    if (!escape) return
    if (!escape.escaped && !this.cross) {
      const { gate, landing, old } = escape
      if (dist(this.player, gate) < 1.05 && clear(this.player, gate))
        Object.assign(this.player, landing)
      if (!insideZone(this.player, old)) {
        escape.escaped = true
        this.ruins = point(old.x, old.z)
        if (Math.abs(this.player.x) >= old.x)
          this.player.x = Math.sign(this.player.x) * Math.max(old.x + 0.5, Math.abs(this.player.x))
        else this.player.z = Math.sign(this.player.z) * Math.max(old.z + 0.5, Math.abs(this.player.z))
        this.roll = this.dash = 0
        this.shots = []
        this.enemies = []
        this.drops = []
        this.gems = []
        this.effects = []
        const accessible = (p: Point) => {
          if (!insideZone(p, this.zone)) return false
          if (this.cleared === 1) return p.x * this.player.x > 0
          if (this.cleared === 2) return p.z * this.player.z > 0
          return true
        }
        this.cans = supplies.filter(accessible).map(stamp)
        this.medkits = []
        this.placeMedkits()
        this.medkits = this.medkits.filter(accessible)
        this.sound('equip')
        this.feedback('已抵達' + this.zone.name)
      }
    }
    if (this.time + 1e-7 >= escape.deadline) {
      this.blastTime = this.time
      this.sound('blast')
      this.escape = undefined
      if (!escape.escaped) {
        this.ruins = point(escape.old.x, escape.old.z)
        this.hp = 0
        this.outcome = '舊區爆炸'
      }
    }
  }
  get xpNeeded() {
    return 3 + (this.level - 1) * 2
  }
  get sightAngle() {
    return Math.min(Math.PI, halfAngle + this.ranks.vision * Math.PI / 18)
  }
  get sightRange() {
    return 9 + this.ranks.vision
  }
  get reachScale() {
    return 1 + this.ranks.reach * 0.2
  }
  get attackRange() {
    if (this.weapon === 2) return 9
    return ([3.1, 3.5][this.weapon] ?? 2.05) * this.reachScale
  }
  collectGems(dt: number) {
    if (this.cross || !this.gems.length) return
    let gained = 0
    this.gems = this.gems.filter((gem) => {
      const d = dist(gem, this.player)
      if (this.time - gem.born < 0.3 || d > 3 || !clear(gem, this.player)) return true
      if (d > 0.55) {
        Object.assign(gem, offset(gem, angle(gem, this.player), Math.min(d, dt * 13)))
        return true
      }
      gained += gem.value
      return false
    })
    if (!gained) return
    this.xp += gained
    if (this.xp >= this.xpNeeded) this.levelUp()
    else this.sound('gem')
  }
  levelUp() {
    this.xp -= this.xpNeeded
    this.level++
    this.cancel()
    this.stick = point(0, 0)
    const pool = [...upgrades]
    for (let i = 0; i < 3; i++) {
      const index = Math.floor(this.random() * pool.length)
      this.choices.push(pool.splice(index, 1)[0])
    }
    this.sound('level')
  }
  chooseUpgrade(index: number) {
    const choice = this.choices[index]
    if (!choice) return
    this.ranks[choice.key]++
    this.choices = []
    if (this.xp >= this.xpNeeded) this.levelUp()
  }
  get left() {
    return this.queue.length + this.enemies.filter((e) => e.required).length
  }
  get open() {
    return this.cleared === waves.length && !this.escape && this.time >= 270
  }
  get exit() {
    return nearestExit(this.player, this.zone)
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
      dist(this.player, e) <= this.sightRange &&
      Math.cos(angle(this.player, e) - this.face) >= Math.cos(this.sightAngle) &&
      clear(this.player, e, 0, this.zone) &&
      this.onScreen(e)
    )
  }
  target(range: number) {
    const possible = this.enemies.filter((e) => this.visible(e) && dist(e, this.player) <= range)
    if (this.lock && possible.includes(this.lock)) return this.lock
    const score = (e: Enemy) => Math.cos(angle(this.player, e) - this.face)
    return possible.sort((a, b) => score(b) - score(a))[0]
  }
  spawnPoint() {
    const dir = this.random() * Math.PI * 2
    for (let i = 0; i < 32; i++) {
      const candidate = offset(this.player, dir + i * 2.4, 9.5 + this.random() * 4)
      if (insideZone(candidate, this.zone, 0.55) && !blocked(candidate, 0.55) && !this.visible(candidate) &&
          this.enemies.every((e) => dist(e, candidate) > 1))
        return candidate
    }
    return freeSpot(offset(this.player, angle(this.player, point(0, 0)), 14), this.zone)
  }
  spawn(kind: number, required: boolean, p = this.spawnPoint()) {
    const hp = zombies[kind].hp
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
    amount = Math.round(amount * (1 + this.ranks.power * 0.2))
    e.hp -= amount
    const heavy = amount >= 40 || e.hp <= 0
    this.effects.push({ ...stamp(e), kind: 'hit', amount, heavy, life: 0.45 })
    // A single sweep can strike a crowd at once. Play one impact per beat.
    if (this.time - this.lastImpact > 0.06) {
      this.lastImpact = this.time
      this.sound(heavy ? 'crush' : 'impact')
    }
    e.hit = 0.17
    if (push && e.kind !== 5) {
      if (e.kind < 2 || source === 1 || (e.kind === 2 && source < 0)) e.wind = 0
      for (let i = 0; i < 10; i++) move(e, angle(this.player, e), push * (e.kind >= 2 ? 0.03 : 0.1), this.zone)
    }
    if (e.hp > 0) return
    this.kills++
    this.gems.push({ ...stamp(e), value: zombies[e.kind].xp, born: this.time })
    this.sound('defeat')
    if (source >= 0) this.used.add(source)
    this.effects.push({ ...stamp(e), kind: 'defeat', life: 0.45 })
    if (e.kind === 3 || (e.kind === 2 && this.random() < 0.5)) {
      this.drops.push({ ...stamp(e), weapon: Math.floor(this.random() * 3) })
      this.feedback('大殭屍掉了武器！靠近拾取')
    }
  }
  sweep(range: number, power: number, push: number, cue: Sound = 'smash', source = -1) {
    this.swing = 0.28
    this.weaponSwing = source
    this.scratch = undefined
    this.arc = range
    this.sound(cue)
    this.hear(this.player, 5)
    const focus = this.target(range)
    this.strikeAngle = source === 1 && focus ? angle(this.player, focus) : this.face
    this.strikeDistance = source === 1 && focus ? dist(this.player, focus) : range
    for (const e of this.enemies) {
      if (!this.visible(e) || dist(e, this.player) > range) continue
      if (source === 1 && e !== focus) continue
      this.damage(e, power, push, source)
    }
  }
  press(key: string) {
    if (this.cross || this.outcome || this.choices.length) return
    if (key === 'claw' && this.weapon < 0 && !this.cd.claw) this.claw = 0
    if (key === 'skill') this.skill = 0
    if (key === 'roll' && !this.cd.roll) {
      this.cancel()
      this.cd.roll = 2
      this.invincible = 0.46
      this.roll = 0.36
      this.sound('roll')
    }
    if ((key === 'claw' || key === 'weapon') && this.weapon >= 0 && !this.cd.claw) {
      if (this.weapon === 2) {
        const target = this.target(this.attackRange)
        if (!target) {
          this.feedback('轉向視野內的殭屍')
          return
        }
        const distance = dist(this.player, target)
        this.shots.push({
          ...this.player,
          a: angle(this.player, target),
          travel: distance,
          distance,
          damage: 54,
          hostile: false,
        })
        this.throwTime = 0.38
        this.sound('throw')
      } else if (this.weapon === 1) this.sweep(this.attackRange, 60, 1, 'swish', 1)
      else this.sweep(this.attackRange, 38, 1.7, 'swish', 0)
      this.cd.claw = [0.85, 0.65, 1][this.weapon]
    }
    if (key === 'use') {
      const drop = this.pickup,
        gate = this.passage
      if (drop) {
        this.claw = -1
        this.weapon = drop.weapon
        this.drops.splice(this.drops.indexOf(drop), 1)
        this.sound('equip')
        this.feedback('普通攻擊換成' + weapons[this.weapon])
      } else if (gate) this.traverse(gate)
    }
  }
  traverse(b: Block) {
    this.cancel()
    this.sound('roll')
    const end = point(this.player.x, b.z + Math.sign(b.z - this.player.z) * (b.d / 2 + 0.65))
    this.cross = { start: stamp(this.player), end, progress: 0, action: b.action }
    this.face = angle(this.player, end)
    this.invincible = 0.6
  }
  release(key: string) {
    if (key === 'claw' && this.claw >= 0) {
      const strong = this.claw >= 0.55
      this.paw *= -1
      const power = this.cat === 2 ? 28 : 20
      const range = strong ? 2.45 * this.reachScale : this.attackRange
      this.sweep(range, strong ? power * 2 : power, strong ? 1 : 0.18, strong ? 'heavy' : 'scratch')
      this.scratch = { ...this.player, face: this.face, side: this.paw, strong }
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
        this.sound('dash')
      }
      if (this.cat === 2) this.sweep(3.3, 105, 1.5)
    }
  }
  cancel() {
    this.claw = this.skill = -1
  }
  hurt(n: number) {
    if (this.invincible > 0) return
    const damage = Math.max(1, Math.round(n * (1 + this.wave * 0.1) * 0.85 ** this.ranks.defense))
    this.hp = Math.max(0, this.hp - damage)
    this.invincible = 0.85
    this.sound('hurt')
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
    const walkSpeed = (this.cat === 1 ? 5.15 : 4.35) * (1 + this.ranks.speed * 0.1)
    const speed = this.dash ? 17 : this.roll ? 9 : walking ? walkSpeed : 0
    if (speed) move(this.player, this.face, speed * dt, this.zone)
    if (this.hp < 100) {
      const kit = this.medkits.findIndex((p) => dist(p, this.player) < 1 && clear(this.player, p))
      if (kit >= 0) {
        const restored = Math.min(35, 100 - this.hp)
        this.hp += restored
        this.medkits.splice(kit, 1)
        this.feedback('急救包 · 生命 +' + Math.round(restored))
        this.sound('eat')
      }
    }
    if (this.claw >= 0) {
      if (this.claw < 0.55 && this.claw + dt >= 0.55) this.sound('charge')
      this.claw += dt
    }
    if (this.skill >= 0 && (this.skill += dt) >= 0.48) {
      this.skill = -1
      if (!this.cd.roar) {
        this.cd.roar = 6
        this.sweep(3.4, 5, 2.6, 'roar')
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
      this.sound('eat')
      this.feedback('吃到罐頭！')
    }
  }
  think(e: Enemy, dt: number) {
    if (dist(e, this.player) > 28) {
      // Keep distant pursuers in play without losing wave credit or resetting health.
      Object.assign(e, this.spawnPoint())
      e.goal = stamp(this.player)
      e.face = angle(e, this.player)
      e.wind = e.routeTime = e.alert = 0
    }
    const p = this.player,
      d = dist(e, p),
      a = angle(e, p)
    const sees = !this.cross && d < 10 && clear(e, p, 0, this.zone) && (d < 3 || Math.cos(a - e.face) > -0.25)
    if (sees || (!this.cross && d < 5 && Math.hypot(this.stick.x, this.stick.z) > 0.14)) {
      e.goal = stamp(p)
      e.alert = 3
    } else e.alert = Math.max(0, e.alert - dt)
    e.hit = Math.max(0, e.hit - dt)
    e.reload = Math.max(0, e.reload - dt)
    const ranged = e.kind === 3 || e.kind === 6
    const { reach, wind, reload, damage, speed } = zombies[e.kind]
    if (e.wind > 0) {
      e.wind = Math.max(0, e.wind - dt)
      if (!e.wind) {
        if (ranged) {
          for (const delta of e.kind === 6 ? [-0.32, 0, 0.32] : [0])
            this.shots.push({ ...stamp(e), a: e.face + delta, hostile: true, travel: 12, distance: 12, damage })
        } else if (!this.cross && d < reach + 0.3 && clear(e, p, 0, this.zone)) this.hurt(damage)
        e.reload = reload
      }
      return
    }
    if (sees && d <= reach && !e.reload) {
      e.wind = wind
      e.face = a
      return
    }
    if (sees && d < Math.min(reach, 1)) return
    e.routeTime -= dt
    if (e.routeTime <= 0 || dist(e, e.via) < 0.12) {
      if (!e.alert) {
        if (e.required && !this.cross) e.goal = freeSpot(p, this.zone)
        else if (dist(e, e.goal) < 0.5) e.goal = freeSpot(offset(e, this.random() * 6.28, 5), this.zone)
      }
      e.via = waypoint(e, e.goal, this.zone)
      e.routeTime = 0.35
    }
    if (dist(e, e.via) < 0.08) return
    e.face = angle(e, e.via)
    const pursuit = d < 6 && (e.kind === 1 || e.kind === 4) ? speed + 1.25 : speed
    move(e, e.face, (e.alert || e.required ? pursuit : 0.7) * dt, this.zone)
  }
  projectiles(dt: number) {
    this.shots = this.shots.filter((s) => {
      const step = Math.min(s.travel, dt * (s.hostile ? 5.4 : 12))
      const next = offset(s, s.a, step)
      if (!insideZone(next, this.zone) || !clear(s, next, 0, this.zone)) return false
      Object.assign(s, next)
      s.travel -= step
      if (s.hostile && dist(s, this.player) < 0.62) {
        this.hurt(s.damage)
        return false
      }
      if (!s.hostile && (s.travel <= 0 || this.enemies.some((e) => dist(s, e) < 0.5))) {
        for (const e of this.enemies)
          if (dist(e, s) < 1.7 && clear(s, e, 0, this.zone)) this.damage(e, s.damage, 1.2, 2)
        this.hear(s, 8)
        this.effects.push({ ...stamp(s), kind: 'splash', life: 0.45 })
        return false
      }
      return s.travel > 0
    })
  }
  tick(dt: number) {
    if (this.outcome || this.choices.length) return
    dt = Math.min(dt, 300 - this.time)
    if (this.escape) dt = Math.min(dt, this.escape.deadline - this.time)
    this.time += dt
    for (const key of Object.keys(this.cd) as (keyof typeof this.cd)[])
      this.cd[key] = Math.max(0, this.cd[key] - dt)
    for (const key of ['roll', 'dash', 'invincible', 'swing', 'throwTime'] as const)
      this[key] = Math.max(0, this[key] - dt)
    this.food = Math.max(0, this.food - 1.2 * 0.85 ** this.ranks.satiety * dt)
    this.advance(dt)
    this.updateEscape()
    if (this.outcome) return
    if (!this.food) this.hp = Math.max(0, this.hp - 8 * dt)
    if (!this.escape && this.wave === this.cleared && this.wave < waves.length && this.time >= waves[this.wave].time) {
      this.waveStarted = this.time
      this.queue.push(...waves[this.wave++].types)
      this.sound('wave')
      this.feedback('第 ' + this.wave + ' 波屍潮來了！')
    }
    if (this.queue.length && this.time >= this.arrival && this.enemies.length < 46) {
      this.spawn(this.queue.shift()!, true)
      this.arrival = this.time + 1.65
    }
    if (!this.escape && this.time >= this.patrol && this.enemies.length < 22 && this.time < 263) {
      this.spawn(this.wave >= 2 && this.random() < 0.35 ? 1 : 0, false)
      this.patrol = this.time + 6
    }
    for (const e of this.enemies) if (e.hp > 0) this.think(e, dt)
    this.projectiles(dt)
    this.enemies = this.enemies.filter((e) => e.hp > 0)
    if (this.wave > this.cleared && !this.left) this.startEscape()
    this.effects = this.effects.filter((f) => (f.life -= dt) > 0)
    this.lock = this.target(this.attackRange)
    this.hold = this.open && dist(this.player, this.exit) < 1.7 ? this.hold + Math.min(dt, this.time - 270) : 0
    if (this.hp <= 0) this.outcome = this.food ? '被殭屍包圍了' : '餓昏了'
    else if (this.hold >= 2 - 1e-6) this.outcome = '成功撤離'
    else if (this.time >= 300 - 1e-6) this.outcome = '錯過末班車'
    if (!this.outcome) this.collectGems(dt)
  }
}
