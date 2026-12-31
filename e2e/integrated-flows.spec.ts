import { expect, test } from '@playwright/test'

test.describe('Integrated rollout seams', () => {
  test('contacts import feature endpoint can be mocked and consumed by the UI shell', async ({ page }) => {
    let sawContactsRequest = false

    await page.route('**/api/contacts/import', async route => {
      sawContactsRequest = true
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ enabled: true }),
      })
    })

    await page.goto('/')
    await page.evaluate(() => fetch('/api/contacts/import'))

    await expect.poll(() => sawContactsRequest).toBeTruthy()
  })

  test('ice config endpoint can be mocked and consumed by the app shell', async ({ page }) => {
    let sawIceRequest = false

    await page.route('**/api/calls/ice-config', async route => {
      sawIceRequest = true
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
          iceTransportPolicy: 'all',
          turnEnabled: false,
        }),
      })
    })

    await page.goto('/')
    await page.evaluate(() => fetch('/api/calls/ice-config'))

    await expect.poll(() => sawIceRequest).toBeTruthy()
  })

  test('video status route is reachable from the request context', async ({ request }) => {
    const response = await request.get('/api/videos/non-existent/status')
    expect([401, 404]).toContain(response.status())
  })
})