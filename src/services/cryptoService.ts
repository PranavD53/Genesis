/**
 * AES-256-GCM Encryption & Decryption Helper
 * Encrypts sensitive personal info & private user chat via server-side AES-256-GCM
 * (with Web Crypto API fallback when offline)
 */

async function getBrowserFallbackKey(): Promise<CryptoKey> {
  const raw = new TextEncoder().encode('genesis-browser-vault-aes-256-gcm-key-v1');
  const hash = await crypto.subtle.digest('SHA-256', raw);
  return crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

async function encryptLocalWebCrypto(plaintext: string): Promise<string> {
  if (!plaintext) return '';
  try {
    const key = await getBrowserFallbackKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(plaintext);
    const buf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
    const b64Iv = btoa(String.fromCharCode(...iv));
    const b64Cipher = btoa(String.fromCharCode(...new Uint8Array(buf)));
    return `wenc_v1:${b64Iv}:${b64Cipher}`;
  } catch {
    return plaintext;
  }
}

async function decryptLocalWebCrypto(payload: string): Promise<string> {
  if (!payload || !payload.startsWith('wenc_v1:')) return payload;
  try {
    const [, b64Iv, b64Cipher] = payload.split(':');
    const iv = Uint8Array.from(atob(b64Iv), c => c.charCodeAt(0));
    const cipher = Uint8Array.from(atob(b64Cipher), c => c.charCodeAt(0));
    const key = await getBrowserFallbackKey();
    const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
    return new TextDecoder().decode(buf);
  } catch {
    return '';
  }
}

export async function encryptSensitiveFields(
  fields: Record<string, string>
): Promise<Record<string, string>> {
  try {
    const res = await fetch('/api/crypto/encrypt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields }),
      signal: AbortSignal.timeout(3500)
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.encrypted) return data.encrypted;
    }
  } catch {
    // Fallback to browser AES-GCM
  }

  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = v ? await encryptLocalWebCrypto(v) : '';
  }
  return out;
}

export async function decryptSensitiveFields(
  fields: Record<string, string>
): Promise<Record<string, string>> {
  const hasServerCipher = Object.values(fields).some(v => typeof v === 'string' && v.startsWith('enc_v1:'));
  if (hasServerCipher) {
    try {
      const res = await fetch('/api/crypto/decrypt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields }),
        signal: AbortSignal.timeout(3500)
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.decrypted) return data.decrypted;
      }
    } catch {
      // fall through
    }
  }

  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(fields)) {
    if (typeof v === 'string' && v.startsWith('wenc_v1:')) {
      out[k] = await decryptLocalWebCrypto(v);
    } else if (typeof v === 'string' && v.startsWith('enc_v1:')) {
      out[k] = v;
    } else {
      out[k] = v || '';
    }
  }
  return out;
}
