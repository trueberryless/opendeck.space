import { expect, test } from './fixtures'

test('credits translators by name', async ({ page }) => {
  await page.goto('/translations')
  const credit = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: '@mihaizaurus' }) })
  await expect(credit.getByText('Mihai', { exact: true })).toBeVisible()
})
