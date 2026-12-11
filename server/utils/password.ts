const PBKDF2_PREFIX = 'pbkdf2'
const PBKDF2_DIGEST = 'sha256'
const PBKDF2_ITERATIONS = 100_000
const SALT_BYTES = 16
const KEY_BITS = 256

const encoder = new TextEncoder()

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex))
    return null

  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return bytes
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length)
    return false

  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a[i]! ^ b[i]!
  }
  return diff === 0
}

async function deriveKey(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    key,
    KEY_BITS,
  )
  return new Uint8Array(bits)
}

/**
 * Hashes passwords with Web Crypto PBKDF2-SHA256 (100,000 iterations — the
 * Cloudflare Workers native maximum). Runs in workerd's native crypto engine so
 * sign-up and sign-in stay well within the Workers Free CPU budget.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(SALT_BYTES)
  crypto.getRandomValues(salt)
  const derived = await deriveKey(password, salt, PBKDF2_ITERATIONS)
  return `${PBKDF2_PREFIX}:${PBKDF2_DIGEST}:${PBKDF2_ITERATIONS}:${toHex(salt)}:${toHex(derived)}`
}

export async function verifyPassword(data: {
  password: string
  hash: string
}): Promise<boolean> {
  const parts = data.hash.split(':')
  if (parts.length !== 5)
    return false

  const [prefix, digest, iterationsRaw, saltHex, expectedHex] = parts
  if (prefix !== PBKDF2_PREFIX || digest !== PBKDF2_DIGEST)
    return false

  const iterations = Number.parseInt(iterationsRaw ?? '', 10)
  if (!Number.isFinite(iterations) || iterations <= 0 || iterations > PBKDF2_ITERATIONS)
    return false

  const salt = fromHex(saltHex ?? '')
  const expected = fromHex(expectedHex ?? '')
  if (!salt || !expected)
    return false

  const derived = await deriveKey(data.password, salt, iterations)
  return constantTimeEqual(derived, expected)
}
