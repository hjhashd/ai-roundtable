const FINGERPRINT_LENGTH = 64;

export async function generateKeyFingerprint(apiKey: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(apiKey);

  return crypto.subtle.digest('SHA-256', data).then((buffer) => {
    const hashArray = Array.from(new Uint8Array(buffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex.slice(0, FINGERPRINT_LENGTH);
  });
}

export async function generateKeyFingerprintAsync(apiKey: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(apiKey);
  const buffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(buffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex.slice(0, FINGERPRINT_LENGTH);
}

export async function isDuplicateKey(apiKey: string, existingFingerprints: string[]): Promise<boolean> {
  const fingerprint = await generateKeyFingerprintAsync(apiKey);
  return existingFingerprints.includes(fingerprint);
}
