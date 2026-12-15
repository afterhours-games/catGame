import type { Game } from './game.ts'
export function initial() {
  return {
    chosen: 0,
    sound: true,
    unlocked: [false, false, false, false],
    food: 0,
    wear: Array.from({ length: 3 }, () => ({ hat: -1, suit: -1 })),
    best: [0, 0, 0],
    fastest: [0, 0, 0],
  }
}
type Profile = ReturnType<typeof initial>
export function settle(data: Profile, g: Game) {
  const win = g.outcome === '成功撤離'
  data.food += g.taken
  data.best[g.cat] = Math.max(data.best[g.cat], g.kills)
  if (win) data.fastest[g.cat] = Math.min(data.fastest[g.cat] || 300, g.time)
  const earned = [win, data.food >= 6, g.used.size >= 2, win && g.feats.size === 3]
  const fresh = earned.map((yes, i) => yes && !data.unlocked[i])
  data.unlocked = data.unlocked.map((prev, i) => prev || earned[i])
  return fresh
}
let db: IDBDatabase
export async function load(): Promise<Profile> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('meow-escape', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('profiles')
    req.onerror = reject
    req.onsuccess = () => {
      db = req.result
      const read = db.transaction('profiles').objectStore('profiles').get('local')
      read.onerror = reject
      read.onsuccess = () => resolve(read.result ?? initial())
    }
  })
}
export function save(data: Profile) {
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction('profiles', 'readwrite')
    tx.objectStore('profiles').put(data, 'local')
    tx.oncomplete = () => resolve()
    tx.onabort = reject
  })
}
