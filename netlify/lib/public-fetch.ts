import type { LookupAddress } from 'node:dns'
import { lookup } from 'node:dns/promises'
import { get as httpGet } from 'node:http'
import { get as httpsGet } from 'node:https'
import type { LookupFunction } from 'node:net'
import { BlockList, isIP } from 'node:net'
import { Readable, Transform, pipeline } from 'node:stream'
import type { ReadableStream } from 'node:stream/web'

const IPV6_BRACKETS_RE = /^\[|\]$/g
const MAX_BODY_BYTES = 1024 * 1024
const NULL_BODY_STATUSES = new Set([204, 205, 304])
const RESERVED_IPV4 = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 3],
] as const
const RESERVED_IPV6 = [
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
] as const

const reserved = new BlockList()
for (const [address, prefix] of RESERVED_IPV4) reserved.addSubnet(address, prefix, 'ipv4')
for (const [address, prefix] of RESERVED_IPV6) reserved.addSubnet(address, prefix, 'ipv6')
const globalIpv6 = new BlockList()
globalIpv6.addSubnet('2000::', 3, 'ipv6')

export function isPublicAddress({ address, family }: LookupAddress): boolean {
  if (family === 4) return !reserved.check(address, 'ipv4')
  return globalIpv6.check(address, 'ipv6') && !reserved.check(address, 'ipv6')
}

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>

interface PublicFetchOptions {
  isAllowed?: (address: LookupAddress) => boolean
  protocols?: string[]
  resolve?: (hostname: string) => Promise<LookupAddress[]>
}

export function createPublicFetch(options: PublicFetchOptions = {}): Fetcher {
  const {
    isAllowed = isPublicAddress,
    protocols = ['https:'],
    resolve = (hostname) => lookup(hostname, { all: true }),
  } = options

  async function resolvePublic(hostname: string): Promise<[LookupAddress, ...LookupAddress[]]> {
    const [first, ...rest] = await resolve(hostname)
    if (!first || ![first, ...rest].every(isAllowed)) {
      throw new Error(`\`${hostname}\` does not resolve to a public address.`)
    }
    return [first, ...rest]
  }

  const lookupPublic: LookupFunction = (hostname, { all }, callback) => {
    resolvePublic(hostname).then(
      (addresses) => (all ? callback(null, addresses) : callback(null, addresses[0].address, addresses[0].family)),
      (error: Error) => callback(error, ''),
    )
  }

  return (address, init) =>
    new Promise((done, fail) => {
      const url = new URL(address)
      if (!protocols.includes(url.protocol)) throw new Error(`\`${url.protocol}\` URLs are not allowed.`)
      const host = url.hostname.replace(IPV6_BRACKETS_RE, '')
      const family = isIP(host)
      if (family && !isAllowed({ address: host, family })) throw new Error(`\`${host}\` is not a public address.`)
      const get = url.protocol === 'https:' ? httpsGet : httpGet
      const request = get(
        url,
        {
          agent: false,
          headers: { 'accept-encoding': 'identity' },
          lookup: lookupPublic,
          signal: init?.signal ?? undefined,
        },
        (message) => {
          const status = message.statusCode ?? 502
          const { location } = message.headers
          if (message.headers['content-encoding'] || NULL_BODY_STATUSES.has(status) || status < 200 || status > 599) {
            message.destroy()
            fail(new Error(`\`${url.host}\` did not send a readable page.`))
            return
          }
          done(
            new Response(Readable.toWeb(limitBody(message)) as ReadableStream<Uint8Array> as BodyInit, {
              headers: location ? { location } : {},
              status,
            }),
          )
        },
      )
      request.on('error', fail)
    })
}

function limitBody(message: Readable): Readable {
  let size = 0
  const limit = new Transform({
    transform(chunk: Buffer, _encoding, next) {
      size += chunk.length
      if (size > MAX_BODY_BYTES) next(new Error(`The response is larger than ${MAX_BODY_BYTES} bytes.`))
      else next(null, chunk)
    },
  })
  return pipeline(message, limit, () => {})
}
