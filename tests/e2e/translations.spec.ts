import { expect, test } from './fixtures'

test('credits translators by name and links their Bluesky profile', async ({ page }) => {
  await page.goto('/translations')
  const credit = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: '@mihaizaurus' }) })
  await expect(credit.getByText('Mihai', { exact: true })).toBeVisible()
  await expect(credit.getByRole('link', { name: 'Mihai on Bluesky' })).toHaveAttribute(
    'href',
    'https://bsky.app/profile/did:plc:7qubw2z53qzfturlblaozz4a',
  )
})
