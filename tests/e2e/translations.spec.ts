import { expect, test } from './fixtures'

test('credits translators by name and links their Bluesky profile', async ({ page }) => {
  await page.goto('/translations')
  const credit = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: '@gameroman' }) })
  await expect(credit.getByText('Roman', { exact: true })).toBeVisible()
  await expect(credit.getByRole('link', { name: 'Roman on Bluesky' })).toHaveAttribute(
    'href',
    'https://bsky.app/profile/did:plc:kv4anwhiuzuljtxqjkzoll6v',
  )
})

test('shows only the username when there is no display name opt-in', async ({ page }) => {
  await page.goto('/translations')
  const credits = page.locator('#credits')
  await expect(credits.getByText('@mihaizaurus', { exact: true })).toBeVisible()
  await expect(credits.getByText('Mihai', { exact: true })).toHaveCount(0)
  await expect(credits.getByRole('link', { name: 'mihaizaurus on Bluesky' })).toHaveAttribute(
    'href',
    'https://bsky.app/profile/did:plc:7qubw2z53qzfturlblaozz4a',
  )
})
