import { expect, test } from '@playwright/test'
import { Workspace } from './workspace.js'

test('camera fallback decodes a rendered QR and resolves the real box', async ({ page }) => {
  const workspace = new Workspace(page)
  const login = page.waitForResponse(response => response.url().endsWith('/auth/login/') && response.status() === 200)
  await workspace.login('operator')
  const { access } = await (await login).json()
  const box = await workspace.box()
  const qr = await page.request.get(`/api/v1/boxes/${box.id}/qr/`, {
    headers: { Authorization: `Bearer ${access}` },
  })
  expect(qr.status()).toBe(200)
  await page.evaluate(svg => {
    Object.defineProperty(globalThis, 'BarcodeDetector', { value: undefined, configurable: true })
    globalThis.navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas')
      canvas.width = 480
      canvas.height = 360
      const ctx = canvas.getContext('2d')
      const image = new globalThis.Image()
      image.src = 'data:image/svg+xml,' + encodeURIComponent(svg)
      await image.decode()
      const draw = () => {
        ctx.fillStyle = 'white'
        ctx.fillRect(0, 0, 480, 360)
        ctx.drawImage(image, 96, 36, 288, 288)
      }
      draw()
      const stream = canvas.captureStream(10)
      const timer = globalThis.setInterval(draw, 100)
      stream.getVideoTracks()[0].stop = new Proxy(stream.getVideoTracks()[0].stop, {
        apply(target, self, args) { globalThis.clearInterval(timer); return Reflect.apply(target, self, args) },
      })
      return stream
    }
  }, (await qr.json()).svg)
  await workspace.nav('Identify a box')
  await page.getByRole('button', { name: 'Start camera' }).click()
  await expect(page.getByRole('heading', { name: box.internal_id, exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start camera' })).toBeVisible()
})
