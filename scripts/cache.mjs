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
const cacheName='meow-night-'+${JSON.stringify(version)}
const files=${JSON.stringify(files)}
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files))))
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
