import './style.css'
import {
  Eye,
  MoveHorizontal,
  PawPrint,
  Volume2,
  VolumeX,
  BookOpen,
  Shirt,
  Play,
  ArrowLeft,
  Pause,
  RotateCcw,
  LockKeyhole,
  Check,
  Heart,
  Fish,
  Timer,
  ChevronsRight,
  Zap,
  ChevronLeft,
  ChevronRight,
  Star,
  ArrowUp,
  Hand,
  Shield,
  Trophy,
  Wind,
  Target,
  createIcons,
} from 'lucide'
import { Game, cats, clock, outfits, tasks, weapons, waves, zombies } from './game.ts'
import { point, angle, dist, shortcuts, blocks, insideZone, zones, type Point } from './world.ts'
import { drawMinimap } from './minimap.ts'
import { Soundtrack, type Sound } from './audio.ts'
import { load, initial, save, settle } from './save.ts'
import { renderer } from './render.ts'

const ui = document.querySelector('main')!
const canvas = document.querySelector('canvas')!
const view = renderer(canvas)
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const icons = {
  Eye,
  MoveHorizontal,
  PawPrint,
  Volume2,
  VolumeX,
  BookOpen,
  Shirt,
  Play,
  ArrowLeft,
  Pause,
  RotateCcw,
  LockKeyhole,
  Check,
  Heart,
  Fish,
  Timer,
  ChevronsRight,
  Zap,
  ChevronLeft,
  ChevronRight,
  Star,
  ArrowUp,
  Hand,
  Shield,
  Trophy,
  Wind,
  Target,
}
const icon = (name: string) => '<i data-lucide="' + name + '"></i>'
const byId = (id: string) => document.getElementById(id)!
let persisted = true
const data = await load().catch(() => {
  persisted = false
  return initial()
})
function commit() {
  save(data).catch(() => {
    persisted = false
    notice('無法寫入本機存檔')
  })
}
let id = data.chosen
let audio: Soundtrack | undefined
function sound(cue: Sound) {
  if (data.sound) audio?.play(cue)
  if ((cue === 'impact' || cue === 'crush') && !reducedMotion.matches)
    navigator.vibrate?.(cue === 'crush' ? 32 : 15)
}
function syncAudio() {
  audio?.setEnabled(data.sound && !paused && !document.hidden)
}
let game: Game | undefined,
  paused = false,
  closet = false
let fresh: boolean[] = []
let toastUntil = 0
function notice(t: string) {
  const m = byId('notice')
  if (m) {
    m.textContent = t
    toastUntil = performance.now() + 2200
  }
}
function draw(html: string) {
  ui.innerHTML = html + '<div id="notice"></div>'
  createIcons({ icons })
  if (!persisted) notice('本次遊玩僅保留暫存紀錄')
}
const btn = (cmd: string, body: string, cls = '', label = '') =>
  `<button data-cmd="${cmd}" class="${cls}" ${label ? 'aria-label="' + label + '"' : ''}>${body}</button>`
const audioButton = () => btn('sound', icon(data.sound ? 'volume-2' : 'volume-x'), 'round', '音樂與音效')
const back = () => btn('home', icon('arrow-left'), 'round', '返回選角')
const pager = () =>
  btn('prev', icon('chevron-left'), 'round prev', '上一隻') +
  btn('next', icon('chevron-right'), 'round next', '下一隻')
const score = () =>
  `<div class="record">${icon('trophy')} 最高擊倒 ${data.best[id]}　最快撤離 ${data.fastest[id] ? clock(data.fastest[id]) : '—'}</div>`
function lobby() {
  game = undefined
  paused = false
  closet = false
  document.body.className = 'home'
  const cat = cats[id]
  draw(`<header>${btn('help', icon('book-open') + ' 玩法', 'glass')}${audioButton()}</header>
    <div class="brand"><div class="logo"><span>喵夜</span><b>撤離</b></div>
    <div class="subtitle">選擇出戰貓咪</div></div>
    <div class="roster">${cats
      .map((c, i) => {
        const side = i === id ? 'active' : (i - id + 3) % 3 === 1 ? 'right' : 'left'
        return btn(
          'cat' + i,
          `<span>${i === id ? icon('check') : ''}${c.name}</span>`,
          'cat ' + side,
          c.name,
        )
      })
      .join('')}</div>
    <section class="go"><div class="traits">${icon(['shield', 'wind', 'paw-print'][id])} ${cat.role} <em></em> ${cat.skill}</div>
    <div class="summary">${cat.desc}</div>
    <div class="row">${btn('closet', icon('shirt') + ' 衣櫃', 'glass closet')}${btn('start', icon('paw-print') + ' 開始遊戲 ' + icon('chevrons-right'), 'primary')}</div>
    </section>`)
}
function wardrobe() {
  game = undefined
  paused = false
  closet = true
  document.body.className = 'wardrobe'
  const wear = data.wear[id]
  function options(slot: 'hat' | 'suit') {
    const indices = slot === 'hat' ? [-1, 0, 2] : [-1, 1, 3]
    return indices
      .map((n) => {
        const locked = n >= 0 && !data.unlocked[n]
        const selected = wear[slot] === n
        const tip = locked ? tasks[n] + (n === 1 ? '（' + data.food + '/6）' : '') : ''
        return btn(
          slot + n,
          `${icon(locked ? 'lock-keyhole' : selected ? 'check' : 'shirt')}<span>${outfits[n] ?? '原始外觀'}${tip ? '<small>' + tip + '</small>' : ''}</span>`,
          'option ' + (selected ? 'chosen' : ''),
        )
      })
      .join('')
  }
  draw(`<header>${back()}${audioButton()}</header>
    <div id="turn" aria-label="左右拖曳旋轉貓咪"></div>
    <div class="preview">${pager()}<h2>${cats[id].name}</h2>${score()}<small>左右拖曳旋轉貓咪</small></div>
    <section class="panel rack"><h2>${icon('shirt')} 衣櫃 <small>${data.unlocked.filter(Boolean).length} / 4</small></h2>
    <h3>頭套</h3>${options('hat')}<h3>全身衣服</h3>${options('suit')}
    ${btn('home', '完成換裝', 'primary wide')}</section>`)
}
const instructions = `<p>清完每波屍潮後，<b>5 秒內跑進藍色傳送圈</b>或直接跨進新區。舊區會爆炸，進入新區後無法回頭。最後 30 秒跟著綠色箭頭到街口，守住光圈 2 秒。</p>
<p>小地圖上方為北，白箭頭是你。綠罐補飽食度，粉紅十字回復 35 點生命，黃菱形是武器，藍旗指向撤離點。橘線外尚未開放，深紅區已封鎖。</p>
<p>陰影中的殭屍也會攻擊。轉身照亮敵人，看到紅箭頭就翻滾躲開遠攻。</p>
<p>靠近殭屍掉落的紫色晶石就能吸收經驗。每次升級選一項強化，效果可疊加，持續到本局結束。</p>
<ul><li>移動轉向 <b>搖桿 ／ WASD</b></li><li>抓擊・長按蓄力 <b>爪印 ／ 左鍵或 J</b></li><li>技能・長按低吼 <b>閃電 ／ Q</b></li><li>翻滾 <b>風 ／ 空白鍵</b></li><li>拾取・穿越地形 <b>靠近點按 ／ E</b></li></ul><p>拾取武器後，按原本的抓擊鍵就能使用武器。</p>`
function help() {
  draw(
    `<div class="veil"><section class="panel"><h2>街區求生指南</h2>${instructions}${btn('home', '知道了', 'primary wide')}</section></div>`,
  )
}
function start() {
  clearInput()
  closet = false
  paused = false
  game = new Game(id)
  game.feedback = notice
  game.sound = sound
  document.body.className = 'playing'
  const key = (code: string, symbol: string, text: string) =>
    `<button data-key="${code}" id="${code}" aria-label="${text}">${icon(symbol)}<small></small></button>`
  draw(`<div id="wave-flash" hidden></div><div id="blast" hidden></div>
    <div id="escape" hidden><b></b><span></span></div>
    <div class="stats">
    <div class="bars"><div>${icon('heart')}<meter min="0" max="100" id="life"></meter></div><div>${icon('fish')}<meter min="0" max="100" id="food"></meter></div>
      <div class="experience"><b id="level"></b><meter id="xp" aria-label="升級經驗"></meter><span id="progress"></span></div></div>
    <div id="hunger" role="alert" hidden>${icon('fish')}<span>飽食度 <b aria-hidden="true"></b><strong>快去找罐頭！</strong></span></div>
    <div class="objective"><strong id="timer">5:00</strong><span id="task"></span></div>
    ${btn('pause', icon('pause'), 'round', '暫停')}</div>
    <div id="radar"><canvas id="minimap" width="352" height="352" aria-label="周邊地圖"></canvas><span></span></div>
    <div id="tags"></div><div id="direction"></div><div id="hurt"></div>
    <div id="stick"><b></b></div>
    <aside>${key('roll', 'wind', '翻滾')}${key('claw', 'paw-print', '抓擊')}${key('skill', 'zap', '技能')}</aside>
    <div id="equipment"></div><button id="use" data-key="use"></button>
    <div id="guide"></div><div id="overlay"></div>`)
  notice('找綠色罐頭補充飽食度')
  hud(game)
}
function showUpgrades(g: Game) {
  clearInput()
  hud(g)
  byId('overlay').innerHTML = `<dialog class="panel upgrades" aria-labelledby="upgrade-title">
    <h2 id="upgrade-title">${icon('star')} 升到 Lv.${g.level}</h2>
    <p>請先停止連點，準備選擇強化</p>
    ${g.choices.map((choice, i) => btn('upgrade' + i,
      `<span>${icon(choice.icon)}</span>
       <div>${choice.name}<em>Lv.${g.ranks[choice.key] + 1}</em><small>${choice.desc}</small></div>
       <kbd>${i + 1}</kbd>`, 'upgrade ' + choice.key)).join('')}
  </dialog>`
  createIcons({ icons })
  const dialog = ui.querySelector('dialog')!
  dialog.oncancel = (event) => event.preventDefault()
  const buttons = dialog.querySelectorAll('button')
  buttons.forEach(button => button.disabled = true)
  // Ignore clicks already in flight and wait for rapid attack taps to stop.
  let readyAt = performance.now() + 750
  dialog.onpointerdown = () => {
    if (buttons[0].disabled) readyAt = Math.max(readyAt, performance.now() + 400)
  }
  function unlock() {
    if (!dialog.open) return
    const remaining = readyAt - performance.now()
    if (remaining > 0) {
      window.setTimeout(unlock, remaining)
      return
    }
    buttons.forEach(button => button.disabled = false)
    dialog.querySelector('p')!.textContent = '選擇一項本局強化'
  }
  dialog.showModal()
  window.setTimeout(unlock, 750)
}
function pickUpgrade(index: number) {
  if (!game?.choices[index] || ui.querySelector('.upgrade:disabled')) return
  const choice = game.choices[index]
  game.chooseUpgrade(index)
  ui.querySelector('dialog')?.close()
  if (game.choices.length) showUpgrades(game)
  else {
    byId('overlay').innerHTML = ''
    notice(choice.name + ' Lv.' + game.ranks[choice.key])
    previous = performance.now()
    hud(game)
  }
}
function pause() {
  if (!game || paused || game.outcome || game.choices.length) return
  paused = true
  syncAudio()
  clearInput()
  byId('overlay').innerHTML =
    `<div class="veil"><section class="panel"><h2>遊戲暫停 ${audioButton()}</h2>${instructions}<div class="row">${btn('quit', '離開本局', 'glass')}${btn('resume', icon('play') + ' 繼續', 'primary')}</div></section></div>`
  createIcons({ icons })
}
function result(g: Game) {
  clearInput()
  fresh = settle(data, g)
  commit()
  sound(g.outcome === '成功撤離' ? 'win' : 'lose')
  draw(`${g.outcome === '舊區爆炸' ? '<div id="blast"></div>' : ''}
    <div class="veil"><section class="panel results"><h2>${g.outcome} · Lv.${g.level}</h2>
    <div class="numbers"><span>時間<b>${clock(g.time)}</b></span><span>擊倒<b>${g.kills}</b></span><span>罐頭<b>${g.taken}</b></span></div>
    ${score()}<h3>服裝挑戰</h3>
    ${outfits.map((n, i) => `<div class="challenge">${icon(data.unlocked[i] ? 'check' : 'lock-keyhole')} ${n} <b>${fresh[i] ? '新解鎖！' : data.unlocked[i] ? '已解鎖' : ['撤離 0/1', data.food + '/6 罐', g.used.size + '/2 種武器', g.feats.size + '/3 地形＋撤離'][i]}</b></div>`).join('')}
    <div class="row">${btn('closet', '前往衣櫃', 'glass')}${btn('start', icon('rotate-ccw') + ' 再玩一局', 'primary')}</div>
    ${btn('home', '返回選角', 'flat')}</section></div>`)
}
function hud(g: Game) {
  const p = g.player
  drawMinimap(byId('minimap') as HTMLCanvasElement, g)
  ;(byId('life') as HTMLMeterElement).value = g.hp
  ;(byId('food') as HTMLMeterElement).value = g.food
  byId('level').textContent = 'Lv.' + g.level
  const xp = byId('xp') as HTMLMeterElement
  xp.max = g.xpNeeded
  xp.value = g.xp
  byId('progress').textContent = g.xp + '/' + g.xpNeeded
  const hunger = byId('hunger')
  if (g.food < 25 && hunger.hidden) sound('hungry')
  hunger.hidden = g.food >= 25
  if (!hunger.hidden) hunger.querySelector('b')!.textContent = Math.floor(g.food) + '%'
  byId('food').parentElement!.classList.toggle('low', !hunger.hidden)
  byId('wave-flash').hidden = g.time - g.waveStarted >= 2.7 || g.cleared === g.wave
  byId('blast').hidden = g.time - g.blastTime >= 0.85
  const escape = byId('escape')
  escape.hidden = !g.escape
  if (g.escape) {
    escape.classList.toggle('safe', g.escape.escaped)
    escape.querySelector('b')!.textContent = (Math.ceil((g.escape.deadline - g.time) * 10) / 10).toFixed(1) + ' 秒'
    escape.querySelector('span')!.textContent = g.escape.escaped ? '已安全抵達' : '快進藍圈！舊區將爆炸'
  }
  byId('timer').textContent = clock(Math.ceil(300 - g.time))
  const task = byId('task')
  if (g.escape) task.textContent = g.escape.escaped ? '舊區爆炸倒數' : '前往' + g.zone.name
  else if (g.open) task.textContent = g.hold ? '撤離中 ' + Math.floor(g.hold * 50) + '%' : '前往撤離點'
  else if (g.left) task.textContent = '第 ' + g.wave + ' 波 · 剩 ' + g.left + ' 隻'
  else if (g.wave < waves.length)
    task.textContent = '第 ' + (g.wave + 1) + ' 波 · ' + Math.max(0, Math.ceil(waves[g.wave].time - g.time)) + ' 秒後'
  else task.textContent = '撤離倒數 ' + Math.ceil(270 - g.time) + ' 秒'
  byId('hurt').style.opacity = g.invincible > 0.49 ? '1' : '0'
  for (const k of ['claw', 'roll', 'skill'] as const) {
    const el = byId(k)
    const t = g.cd[k]
    el.classList.toggle('charging', k === 'claw' ? g.claw >= 0.55 : k === 'skill' && g.skill >= 0)
    el.querySelector('small')!.textContent =
      k === 'claw' && g.weapon >= 0
        ? t > 0 ? (Math.ceil(t * 10) / 10).toFixed(1) : ''
        : t > 0.25 ? String(Math.ceil(t)) : ''
  }
  const attack = byId('claw')
  if (g.weapon >= 0 && attack.ariaLabel !== weapons[g.weapon]) {
    attack.ariaLabel = weapons[g.weapon]
    attack.innerHTML = '<span>' + weapons[g.weapon] + '</span><small></small>'
  }
  byId('equipment').textContent = g.cd.roar ? '低吼 ' + Math.ceil(g.cd.roar) + 's' : ''
  const drop = g.pickup,
    gate = g.passage
  byId('use').hidden = !drop && !gate
  byId('use').textContent =
    (matchMedia('(pointer:fine)').matches ? 'E · ' : '') +
    (drop ? (g.weapon < 0 ? '拾取' : '換成') + weapons[drop.weapon] : gate ? shortcuts[gate.action] : '')
  const nearest = (list: Point[]) => list.reduce((a, b) => dist(p, a) < dist(p, b) ? a : b)
  const warnings = g.enemies.filter((e) => (e.kind === 3 || e.kind === 6) && e.wind > 0)
  const hidden = g.enemies.filter((e) => e.required && !g.visible(e))
  function arrow(q: Point, text: string, color: string, r: number) {
    const a = angle(p, q)
    return `<div class="dir" style="color:${color};left:${50 + Math.sin(a) * r}%;top:${54 - Math.cos(a) * r * 0.77}%"><b style="transform:rotate(${a}rad)">➤</b>${text}</div>`
  }
  let dirs = ''
  if (g.escape && !g.escape.escaped) dirs += arrow(g.escape.gate, '逃生', '#62eaff', 24)
  else if (g.open) dirs += arrow(g.exit, '撤離', '#6affe0', 29)
  else if (hidden.length) dirs += arrow(nearest(hidden), '屍潮', '#ffd58d', 26)
  if (!g.escape && g.cans.length && (g.food < 65 || g.time < 8)) dirs += arrow(nearest(g.cans), '罐頭', '#51ffc9', 19)
  if (!g.escape && g.hp < 45 && g.medkits.length) dirs += arrow(nearest(g.medkits), '急救包', '#ff92ac', 27)
  if (warnings.length) dirs += arrow(warnings[0], '● 快閃！', '#ff596e', 34)
  byId('direction').innerHTML = dirs
  function tag(q: Point, txt: string) {
    const pos = view.project(q, g)
    return `<div class="tag" style="left:${pos.x * 100}%;top:${pos.y * 100}%">${txt}</div>`
  }
  byId('tags').innerHTML =
    g.enemies
      .filter((e) => g.visible(e))
      .map((e) =>
        tag(
          e,
          (e.wind ? '❗' : e.required ? '◆ ' : '') +
            zombies[e.kind].name +
            '<i style="--hp:' +
            (e.hp / e.max) * 100 +
            '%"></i>',
        ),
      )
      .join('') +
    blocks
      .filter((b) => b.action >= 0 && insideZone(b, g.zone) && g.onScreen(b))
      .map((b) => tag(b, shortcuts[b.action]))
      .join('') +
    g.drops.map((d) => tag(d, weapons[d.weapon])).join('') +
    g.effects.map((f) => {
      if (f.kind !== 'hit') return ''
      const pos = view.project(f, g)
      const rise = reducedMotion.matches ? 0 : (0.45 - f.life) * 56
      return `<b class="damage${f.heavy ? ' heavy' : ''}" style="left:${pos.x * 100}%;top:${pos.y * 100}%;translate:-50% -${50 + rise}px;opacity:${Math.min(1, f.life * 6)}">${f.amount}</b>`
    }).join('')
  const guide = byId('guide')
  if (g.escape) guide.textContent = g.escape.escaped ? '舊區已封鎖' : '進入藍圈或直接跨入新區'
  else if (g.ruins && insideZone(p, g.ruins, -2.5)) guide.textContent = '舊區已封鎖'
  else if (g.cleared < 3 && !insideZone(p, zones[g.cleared], 2)) {
    const required = zones.findIndex((zone) => insideZone(p, zone, 2))
    guide.textContent = '清完第 ' + required + ' 波可通行'
  } else if (g.time < 14 && g.weapon < 0) {
    guide.textContent = matchMedia('(pointer:fine)').matches
      ? 'WASD 移動　左鍵抓擊・長按蓄力　Q 技能　空白鍵翻滾'
      : '左側搖桿移動　點爪印攻擊・長按蓄力'
  } else guide.textContent = ''
}
function choose(i: number) {
  id = data.chosen = (i + 3) % 3
  commit()
  if (closet) wardrobe()
  else lobby()
}
ui.addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest('button')
  const cmd = button?.dataset.cmd
  if (!cmd) return
  if (!audio && window.AudioContext) audio = new Soundtrack()
  if (cmd.startsWith('upgrade')) pickUpgrade(Number(cmd.slice(7)))
  if (cmd === 'start') start()
  if (cmd === 'help') help()
  if (cmd === 'pause') pause()
  if (cmd === 'resume') {
    paused = false
    byId('overlay').innerHTML = ''
  }
  if (cmd === 'home' || cmd === 'quit') lobby()
  if (cmd === 'closet') wardrobe()
  if (cmd === 'next' || cmd === 'prev') choose(id + (cmd === 'next' ? 1 : -1))
  if (cmd.startsWith('cat')) choose(Number(cmd.slice(3)))
  if (cmd === 'sound') {
    data.sound = !data.sound
    commit()
    button!.outerHTML = audioButton()
    createIcons({ icons })
  }
  syncAudio()
  if (!paused) sound('tap')
  if (cmd.startsWith('hat') || cmd.startsWith('suit')) {
    const slot = cmd.startsWith('hat') ? 'hat' : 'suit'
    const n = Number(cmd.slice(slot.length))
    if (n >= 0 && !data.unlocked[n]) notice(tasks[n])
    else {
      data.wear[id][slot] = n
      commit()
      wardrobe()
    }
  }
})
const keys = new Set<string>()
const pointers = new Map<number, string>()
function clearInput() {
  keys.clear()
  pointers.clear()
  if (game) {
    game.cancel()
    game.stick = point(0, 0)
  }
  const dot = byId('stick')?.querySelector('b')
  if (dot) dot.style.transform = ''
}
const playing = () => game && !game.outcome && !game.choices.length && !paused
const actions: Record<string, string> = {
  Space: 'roll',
  KeyQ: 'skill',
  KeyE: 'use',
  KeyF: 'weapon',
  KeyJ: 'claw',
}
function keyboard() {
  const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
  game!.stick = point(
    held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft'),
    held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown'),
  )
}
window.addEventListener('keydown', (e) => {
  if (e.repeat) return
  if (game?.choices.length) {
    if (['1', '2', '3'].includes(e.key)) pickUpgrade(Number(e.key) - 1)
    return
  }
  if (e.code === 'Escape' && game) {
    if (paused) {
      paused = false
      syncAudio()
      byId('overlay').innerHTML = ''
    } else pause()
    return
  }
  if (!playing()) return
  e.preventDefault()
  keys.add(e.code)
  keyboard()
  game!.press(actions[e.code])
})
window.addEventListener('keyup', (e) => {
  if (!playing()) return
  keys.delete(e.code)
  keyboard()
  game!.release(actions[e.code])
})
function joystick(e: PointerEvent) {
  const rect = byId('stick').getBoundingClientRect()
  const dx = e.clientX - rect.left - rect.width / 2,
    dy = e.clientY - rect.top - rect.height / 2
  const f = Math.max(1, Math.hypot(dx, dy) / 38)
  game!.stick = point(dx / f / 38, -dy / f / 38)
  byId('stick').querySelector('b')!.style.transform = 'translate(' + dx / f + 'px,' + dy / f + 'px)'
}
ui.addEventListener('pointerdown', (e) => {
  if (closet && e.target === byId('turn')) {
    ui.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, 'turn')
    return
  }
  if (!playing()) return
  const el = e.target as HTMLElement
  if (el.closest('[data-cmd]')) return
  const key =
    el.closest<HTMLElement>('[data-key]')?.dataset.key ??
    (el.closest('#stick')
      ? 'stick'
      : e.pointerType === 'mouse'
        ? e.button === 2
          ? 'weapon'
          : 'claw'
        : '')
  if (!key) return
  e.preventDefault()
  ui.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, key)
  if (key === 'stick') joystick(e)
  else game!.press(key)
})
ui.addEventListener('pointermove', (e) => {
  if (closet && pointers.get(e.pointerId) === 'turn') view.turn(e.movementX)
  if (playing() && pointers.get(e.pointerId) === 'stick') joystick(e)
})
function up(e: PointerEvent) {
  const key = pointers.get(e.pointerId)
  pointers.delete(e.pointerId)
  if (!playing() || !key) return
  if (key === 'stick') {
    game!.stick = point(0, 0)
    byId('stick').querySelector('b')!.style.transform = ''
  } else if (e.type === 'pointercancel') game!.cancel()
  else game!.release(key)
}
ui.addEventListener('pointerup', up)
ui.addEventListener('pointercancel', up)
window.addEventListener('contextmenu', (e) => e.preventDefault())
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
  syncAudio()
})
lobby()
let previous = performance.now(),
  lastHud = 0
view.engine.runRenderLoop(() => {
  const now = performance.now()
  let dt = Math.min(0.25, (now - previous) / 1000)
  previous = now
  if (audio) audio.mode = !game || game.outcome ? 'menu' : game.left ? 'wave' : 'play'
  if (game && playing()) {
    while (dt > 0 && !game.choices.length) {
      const step = Math.min(dt, 1 / 60)
      game.tick(step)
      dt -= step
    }
    if (game.outcome) result(game)
    else if (game.choices.length) showUpgrades(game)
    else if (now - lastHud > 60) {
      hud(game)
      lastHud = now
    }
  }
  if (now > toastUntil && byId('notice').textContent) byId('notice').textContent = ''
  if (!paused && !game?.choices.length) view.render(id, data.wear, closet, game)
})
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => notice('離線快取失敗，請連線後重開遊戲'))
