import { expect, test } from './fixtures'

test('sends a content security policy that the app keeps to', async ({ page }) => {
  const violations: string[] = []
  await page.exposeFunction('reportViolation', (violation: string) => violations.push(violation))
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      const report = (window as unknown as { reportViolation: (violation: string) => void }).reportViolation
      report(`${event.violatedDirective} ${event.blockedURI}`)
    })
  })

  for (const path of ['/', '/discover', '/import', '/login', '/translations']) {
    const response = await page.goto(path)
    expect(response?.headers()['content-security-policy']).toContain("default-src 'self'")
  }

  expect(violations).toEqual([])
})
