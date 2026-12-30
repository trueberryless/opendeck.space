const S32 = '234567abcdefghijklmnopqrstuvwxyz'
const CLOCK_ID = BigInt(Math.floor(Math.random() * 1024))
const FNV_OFFSET = 0xcbf29ce484222325n
const FNV_PRIME = 0x100000001b3n
let lastMicros = 0

export function nextTid(): string {
  let micros = Date.now() * 1000
  if (micros <= lastMicros) micros = lastMicros + 1
  lastMicros = micros

  return encodeTid((BigInt(micros) << 10n) | CLOCK_ID)
}

export function tidFromString(value: string): string {
  let hash = FNV_OFFSET
  for (const byte of new TextEncoder().encode(value)) hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * FNV_PRIME)
  return encodeTid(BigInt.asUintN(63, hash))
}

function encodeTid(n: bigint): string {
  let out = ''
  for (let i = 0; i < 13; i++) {
    out = S32[Number(n & 31n)] + out
    n >>= 5n
  }
  return out
}
