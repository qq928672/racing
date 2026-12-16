import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import os from 'node:os'
const server = await createServer({
  server: { host: '127.0.0.1', watch: null, hmr: false },
})
await server.listen()
let browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  let page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  let result = {}
  page.on('pageerror', console.log)
  page.on('console', (m) => {
    if (m.text().startsWith('BENCH ')) {
      result.race = JSON.parse(m.text().slice(6))
      console.log(result.race)
    } else if (m.type() === 'error') console.log(m.text())
  })
  await page.goto(
    server.resolvedUrls.local[0] + '?bench=' + (process.argv[2] || 0),
  )
  await page.waitForSelector('#hud:visible', { timeout: 90000 })
  result.browser = browser.version()
  result.cpu = os.cpus()[0].model
  result.gpu = await page.evaluate(() => {
    let g = document.querySelector('canvas').getContext('webgl2')
    return g.getParameter(
      g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL,
    )
  })
  console.log(result)
  await page.waitForSelector('.finish', { timeout: 480000 })
  await page.waitForTimeout(500)
  fs.writeFileSync(
    'docs/performance-' + result.race.id + '.json',
    JSON.stringify(result, null, 2),
  )
} finally {
  await browser.close()
  await server.close()
}
