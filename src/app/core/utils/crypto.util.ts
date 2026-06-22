/**
 * SHA-256 hash via the Web Crypto API, available in both browser and
 * Electron renderer contexts. Used so PouchDB never stores plaintext
 * passwords — only a salted hash, purely for offline credential
 * verification when the API is unreachable.
 */
export async function sha256Hex(value: string, salt = ''): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}:${value}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('');
}
