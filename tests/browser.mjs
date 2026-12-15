import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
let browser
try {
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1120, height: 720 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (error) => errors.push(error))
  const command = (name) => page.locator('[data-cmd="' + name + '"]')
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port)
  await command('cat1').click()
  await page.setViewportSize({ width: 390, height: 844 })
  await command('closet').tap()
  await command('hat0').tap()
  assert.match(await page.locator('#notice').innerText(), /首次成功撤離/)
  await page.locator('.rack .wide').tap()
  await command('start').tap()
  const radar = await page.locator('#minimap').boundingBox()
  assert.ok(radar && radar.x > 195 && radar.y < 100 && radar.x + radar.width <= 390)
  assert.match(await page.locator('#radar').innerText(), /中央街區.*1\/4/)
  const client = await page.context().newCDPSession(page)
  const send = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
  const stick = { id: 1, x: 108, y: 757 }
  const claw = { id: 2, x: 339, y: 770 }
  await send('touchStart', [stick])
  await send('touchStart', [stick, claw])
  await page.waitForSelector('#claw.charging')
  assert.match(await page.locator('#stick b').getAttribute('style'), /translate/)
  await send('touchEnd', [])
  await page.keyboard.press('Escape')
  await command('resume').tap()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.context().setOffline(true)
  await page.reload()
  assert.equal(await page.locator('.cat.active').innerText(), 'Pillow')
  await command('start').tap()
  await page.waitForFunction(() => document.querySelector('#timer')?.textContent === '4:59')
  assert.deepEqual(errors, [])
  console.log('Chrome 選角、衣櫃、雙指操作、暫停、存檔、離線重開通過')
} finally {
  await browser?.close()
  server.httpServer.close()
}
