import { preview } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const server = await preview({
  base: '/rush/',
  preview: { host: '127.0.0.1', port: 5678 },
})
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const log = { browser: browser.version(), requests: [], grids: [], errors: [] }
p.on('pageerror', (e) => {
  console.log(e)
  log.errors.push(e.message)
})
p.on('request', (r) => log.requests.push(r.url()))
p.on('response', (r) => {
  if (r.status() >= 400) log.errors.push(r.url())
})
let click = (id) =>
  p.locator('[data-act="' + id + '"]').click({ timeout: 60000 })
let snap = (id) =>
  p.screenshot({ path: 'verification/rush-' + id + '.jpg', quality: 91 })
let grid = () => p.locator('main').getAttribute('data-grid')
const wait = (txt) =>
  p.waitForFunction(
    (t) =>
      !document.querySelector('#hud').hidden &&
      document.querySelector('#hint').textContent === t,
    txt,
    { timeout: 90000 },
  )
try {
  p.setDefaultTimeout(12000)
  const bind = (a, i = 0) =>
    p.locator('[data-bind="' + a + '"][data-slot="' + i + '"]')
  const change = async (a, k, i = 0) => {
    await bind(a, i).click()
    await p.keyboard.press(k)
  }
  await p.goto(server.resolvedUrls.local[0])
  await click('settings')
  await click('bindings')
  await change('gas', 's')
  assert.match(await p.locator('[role=status]').innerText(), /煞車/)
  await p.keyboard.press('i')
  await change('pause', 'p')
  await change('drift', 'k', 1)
  await change('boost', 'j')
  await snap('bindings')
  await click('apply')
  await p.reload()
  await click('settings')
  await click('bindings')
  assert.equal(await bind('gas').innerText(), 'I')
  assert.equal(await bind('drift', 1).innerText(), 'K')
  await click('defaults')
  assert.equal(await bind('gas').innerText(), 'W')
  await click('cancel')
  await click('back')
  await click('select')
  await click('load')
  await wait('GO!')
  await p.keyboard.down('w')
  await p.waitForTimeout(450)
  assert.match(await p.locator('#power').innerText(), /\b0 km/)
  await p.keyboard.up('w')
  await p.keyboard.down('i')
  await p.waitForTimeout(750)
  assert.match(await p.locator('#power').innerText(), /\b[1-9]\d* km/)
  await p.keyboard.press('p')
  await p.keyboard.up('i')
  await p.waitForSelector('main.pause')
  await click('settings')
  await click('bindings')
  await click('defaults')
  await click('apply')
  await click('back')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#hud:visible')
  assert.deepEqual(log.errors, [])
  console.log('PASS')
} finally {
  await browser.close()
  server.httpServer.close()
}
