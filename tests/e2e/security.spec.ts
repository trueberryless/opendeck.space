import type { Page } from '@playwright/test'
import { SPANISH } from './data'
import { expect, test } from './fixtures'

test('sends a content security policy that the app keeps to', async ({ page }) => {
  const violations = await collectViolations(page)

  for (const path of ['/', '/discover', '/login', '/translations']) {
    const response = await page.goto(path)
    expect(response?.headers()['content-security-policy']).toContain("default-src 'self'")
  }

  expect(violations).toEqual([])
})

test('keeps to the content security policy on the import page', async ({ importPage, page, signInWith }) => {
  const violations = await collectViolations(page)
  await signInWith({ decks: [SPANISH] })

  const response = await page.goto('/import')
  expect(response?.headers()['content-security-policy']).toContain("default-src 'self'")
  await expect(importPage.title).toBeVisible()
  await expect(page).toHaveURL('/import')

  expect(violations).toEqual([])
})

async function collectViolations(page: Page): Promise<string[]> {
  const violations: string[] = []
  await page.exposeFunction('reportViolation', (violation: string) => violations.push(violation))
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      const report = (window as unknown as { reportViolation: (violation: string) => void }).reportViolation
      report(`${event.violatedDirective} ${event.blockedURI}`)
    })
  })
  return violations
}
