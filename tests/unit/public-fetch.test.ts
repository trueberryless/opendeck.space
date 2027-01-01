import type { LookupAddress } from 'node:dns'
import type { RequestListener, Server } from 'node:http'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import { createPublicFetch, isPublicAddress } from '../../netlify/lib/public-fetch'

const LOOPBACK: LookupAddress = { address: '127.0.0.1', family: 4 }
let server: Server | undefined

async function serve(listener: RequestListener): Promise<number> {
  server = createServer(listener)
  await new Promise<void>((resolve) => server!.listen(0, '127.0.0.1', resolve))
  return (server.address() as AddressInfo).port
}

afterEach(() => {
  server?.closeAllConnections()
  server?.close()
  server = undefined
})

describe('isPublicAddress', () => {
  it('refuses private, local and reserved addresses', () => {
    for (const address of [
      '127.0.0.1',
      '10.1.2.3',
      '172.16.0.1',
      '192.168.1.1',
      '169.254.169.254',
      '100.64.0.1',
      '0.0.0.0',
      '255.255.255.255',
    ]) {
      expect(isPublicAddress({ address, family: 4 }), address).toBe(false)
    }
    for (const address of [
      '::1',
      '::',
      'fe80::1',
      'fd00::1',
      '::ffff:127.0.0.1',
      '64:ff9b::a00:1',
      '2002:7f00:1::',
      '2001:db8::1',
      'ff02::1',
    ]) {
      expect(isPublicAddress({ address, family: 6 }), address).toBe(false)
    }
  })

  it('allows public addresses', () => {
    expect(isPublicAddress({ address: '1.1.1.1', family: 4 })).toBe(true)
    expect(isPublicAddress({ address: '2606:4700:4700::1111', family: 6 })).toBe(true)
  })
})

describe('createPublicFetch', () => {
  it('never connects when one of the addresses is private', async () => {
    let requests = 0
    const port = await serve((_, response) => {
      requests++
      response.end('secret')
    })
    const fetchPublic = createPublicFetch({
      protocols: ['http:'],
      resolve: async () => [{ address: '1.1.1.1', family: 4 }, LOOPBACK],
    })
    await expect(fetchPublic(`http://site.test:${port}/`)).rejects.toThrow('does not resolve to a public address')
    await expect(
      createPublicFetch({ protocols: ['http:'], resolve: async () => [] })(`http://site.test:${port}/`),
    ).rejects.toThrow('public')
    expect(requests).toBe(0)
  })

  it('refuses private IP addresses written in the URL', async () => {
    let requests = 0
    const port = await serve((_, response) => {
      requests++
      response.end('secret')
    })
    const fetchPublic = createPublicFetch({ protocols: ['http:'] })
    await expect(fetchPublic(`http://127.0.0.1:${port}/`)).rejects.toThrow('not a public address')
    await expect(fetchPublic(`http://[::ffff:127.0.0.1]:${port}/`)).rejects.toThrow('not a public address')
    expect(requests).toBe(0)
  })

  it('only fetches HTTPS by default', async () => {
    await expect(createPublicFetch()('http://example.com/')).rejects.toThrow('not allowed')
  })

  it('connects to the checked address and keeps the host name', async () => {
    const port = await serve((request, response) => {
      response.end(request.headers.host)
    })
    const fetchPublic = createPublicFetch({
      isAllowed: () => true,
      protocols: ['http:'],
      resolve: async () => [LOOPBACK],
    })
    const response = await fetchPublic(`http://site.test:${port}/`)
    expect(await response.text()).toBe(`site.test:${port}`)
  })

  it('returns redirects without following them', async () => {
    const port = await serve((_, response) => response.writeHead(302, { location: '/next' }).end())
    const response = await createPublicFetch({
      isAllowed: () => true,
      protocols: ['http:'],
      resolve: async () => [LOOPBACK],
    })(`http://site.test:${port}/`)
    expect([response.status, response.headers.get('location')]).toEqual([302, '/next'])
  })

  it('fails for pages it cannot read and when it is aborted', async () => {
    const fetchPublic = createPublicFetch({
      isAllowed: () => true,
      protocols: ['http:'],
      resolve: async () => [LOOPBACK],
    })
    const controller = new AbortController()
    const port = await serve((request, response) => {
      if (request.url === '/zipped') response.writeHead(200, { 'content-encoding': 'gzip' }).end('x')
      else if (request.url === '/empty') response.writeHead(204).end()
      else if (request.url === '/unknown') response.writeHead(600).end('x')
      else controller.abort()
    })
    await expect(fetchPublic(`http://site.test:${port}/zipped`)).rejects.toThrow('readable page')
    await expect(fetchPublic(`http://site.test:${port}/empty`)).rejects.toThrow('readable page')
    await expect(fetchPublic(`http://site.test:${port}/unknown`)).rejects.toThrow('readable page')
    await expect(fetchPublic(`http://site.test:${port}/`, { signal: controller.signal })).rejects.toThrow('aborted')
  })

  it('aborts a body that stalls', async () => {
    const port = await serve((_, response) => response.write('{'))
    const fetchPublic = createPublicFetch({
      isAllowed: () => true,
      protocols: ['http:'],
      resolve: async () => [LOOPBACK],
    })
    const controller = new AbortController()
    const response = await fetchPublic(`http://site.test:${port}/`, { signal: controller.signal })
    controller.abort()
    await expect(response.text()).rejects.toThrow('aborted')
  })

  it('stops reading a body that is too large', async () => {
    const port = await serve((request, response) => {
      const size = request.url === '/large' ? 1024 * 1024 + 1 : 1024 * 1024
      response.write('x'.repeat(size - 1))
      response.end('x')
    })
    const fetchPublic = createPublicFetch({
      isAllowed: () => true,
      protocols: ['http:'],
      resolve: async () => [LOOPBACK],
    })
    const largest = await fetchPublic(`http://site.test:${port}/`)
    expect(await largest.text()).toHaveLength(1024 * 1024)
    const tooLarge = await fetchPublic(`http://site.test:${port}/large`)
    await expect(tooLarge.text()).rejects.toThrow('larger than')
  })
})
