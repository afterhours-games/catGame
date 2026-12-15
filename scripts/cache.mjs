import { readdirSync, writeFileSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== 'sw.js')
  .map((f) => f.parentPath.replaceAll('\\', '/').slice(4) + '/' + f.name)
  .map((p) => '.' + p)
const hash = createHash('sha256')
for (const file of files) hash.update(file).update(readFileSync('dist/' + file))
const version = hash.digest('hex').slice(0, 15)
writeFileSync(
  'dist/sw.js',
  `
const cacheName='meow-night-v2-'+${JSON.stringify(version)}
const files=${JSON.stringify(files)}
async function storeAsset(cache, file) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const url = new URL(file, self.registration.scope)
      const response = await fetch(url, { cache: attempt ? 'reload' : 'no-cache' })
      if (!response.ok) throw new Error(file + ' HTTP ' + response.status)
      await cache.put(url, response)
      return
    } catch (error) {
      if (attempt === 2) throw error
      await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)))
    }
  }
}
async function precache() {
  const cache = await caches.open(cacheName)
  for (let i = 0; i < files.length; i += 4) {
    await Promise.all(files.slice(i, i + 4).map(file => storeAsset(cache, file)))
  }
}
self.addEventListener('install', event => event.waitUntil(precache()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k.startsWith('meow-night-') && k!==cacheName)await caches.delete(k)
  await clients.claim()
})()))
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET' || !e.request.url.startsWith(self.registration.scope))return
  e.respondWith((async()=>{
    const cache=await caches.open(cacheName)
    const key=e.request.mode==='navigate'?'./index.html':e.request
    return (await cache.match(key,{ignoreVary:true})) || fetch(e.request)
  })())
})
`,
)
