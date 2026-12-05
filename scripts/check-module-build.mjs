import { assertNanoInstance, assertNanoModule } from '@skillsprint/contracts'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { JSDOM } from 'jsdom'

const entry = new URL('../dist/index.js', import.meta.url)
const loader = new URL(import.meta.resolve('systemjs/dist/system.min.js'))
assert.match(await readFile(entry, 'utf8'), /^System\.register\(/)

const dom = new JSDOM('<div id="trainer"></div>', {
  url: entry.href,
  resources: 'usable',
  runScripts: 'dangerously',
})

try {
  const { window } = dom
  window.eval(await readFile(loader, 'utf8'))
  const module = await window.System.import(entry.href)
  assertNanoModule(module)
  const container = window.document.getElementById('trainer')
  const instance = await module.mount(container, {
    basePath: '/skillsprint/trainer',
    apiBaseUrl: '/api',
    user: null,
    navigate() {},
  })
  assertNanoInstance(instance)
  assert.equal(
    container.querySelector('h2')?.textContent,
    'Что сохраняет функция, образующая замыкание?',
  )
  assert.equal(container.querySelectorAll('input[type="radio"]').length, 4)
  assert.equal(container.querySelector('button')?.disabled, true)
  const styleTarget = container.querySelector('[data-trainer-styles]')
  assert.ok(styleTarget?.querySelector('style'))
  const standalone = window.document.createElement('div')
  window.document.body.append(standalone)
  const app = module.default?.default
  assert.equal(typeof app, 'function')
  await module.mount(app, standalone, { push() {} })
  assert.equal(
    standalone.querySelector('h2')?.textContent,
    container.querySelector('h2')?.textContent,
  )
  await module.unmount()
  assert.equal(standalone.childElementCount, 0)
  assert.ok(container.querySelector('h2'))

  await instance.unmount()
  assert.equal(container.childElementCount, 0)
  assert.equal(styleTarget.childElementCount, 0)
  console.log('SystemJS mounted Trainer through the nano and Fire.app entries')
} catch (error) {
  console.error(error.stack ?? error)
  process.exitCode = 1
} finally {
  dom.window.close()
}
