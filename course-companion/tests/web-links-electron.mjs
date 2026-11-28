import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import electronExecutable from 'electron'
import { _electron as electron } from 'playwright-core'

const directory = await mkdtemp(join(tmpdir(), 'course-web-links-'))
let app
try {
  app = await electron.launch({
    executablePath: electronExecutable,
    args: [join(process.cwd(), 'out/main/index.js')],
    env: { ...process.env, COURSE_COMPANION_USER_DATA_DIR: directory, COURSE_COMPANION_FAKE_CODEX: '1' }
  })
  const page = app.windows().find((window) => window.url().includes('#/learning'))
    ?? await app.waitForEvent('window', { predicate: (window) => window.url().includes('#/learning') })
  page.setDefaultTimeout(10_000)
  await page.waitForFunction(() => Boolean(globalThis.courseCompanion))
  await page.evaluate(() => globalThis.courseCompanion.saveProgress({
    currentLessonId: 'module-2',
    currentCourseLessonId: 'm2-portfolio-brief',
    checkpointId: 'm2-portfolio-brief',
    sceneId: 'module-2-prd-agent-workflow',
    sceneHistory: [],
    completedCheckpointIds: [],
    decisions: {}
  }))
  await page.reload()
  await page.getByRole('button', { name: 'Mở Course Companion', exact: true }).click()
  await page.getByRole('button', { name: /^02.*MỞ BÀI HỌC/ }).click()

  const link = page.getByRole('link', { name: 'Awwwards', exact: true })
  const courseUrl = page.url()
  const courseProgress = await page.evaluate(() => globalThis.courseCompanion.loadProgress())
  const windowCount = app.windows().length
  for (const width of [1180, 390]) {
    await page.setViewportSize({ width, height: 844 })
    await link.scrollIntoViewIfNeeded()
    assert.equal(await link.getAttribute('aria-description'), 'Mở trong trình duyệt')
    assert.equal(await link.locator('[aria-hidden="true"]').innerText(), '↗')
    assert.equal(await page.evaluate(() => globalThis.document.documentElement.scrollWidth), width)

    await app.evaluate(({ shell }) => {
      globalThis.browserHandoff = new Promise((resolve) => {
        shell.openExternal = async (url) => { resolve(url) }
      })
    })
    if (width === 1180) await link.click()
    else await link.press('Enter')
    const url = await app.evaluate(() => Promise.race([
      globalThis.browserHandoff,
      new Promise((resolve) => setTimeout(resolve, 2000))
    ]))
    assert.equal(url, 'https://www.awwwards.com/')
    assert.equal(app.windows().length, windowCount)
    assert.equal(page.url(), courseUrl)
    assert.equal(await link.isVisible(), true)
    assert.deepEqual(await page.evaluate(() => globalThis.courseCompanion.loadProgress()), courseProgress)
    if (process.env.COURSE_COMPANION_SCREENSHOT_DIR) {
      await page.screenshot({ path: join(process.env.COURSE_COMPANION_SCREENSHOT_DIR, `web-links-${width}.png`) })
    }
  }
  console.log('Awwwards opens in the default browser and preserves the lesson at desktop and narrow widths.')
} finally {
  await app?.close()
  await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
}
