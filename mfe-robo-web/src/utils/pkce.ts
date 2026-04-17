function generateRandomString(length: number): string {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, length);
}

export async function generateCodeChallenge(verifier: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replaceAll('=', '');
}

export function generateCodeVerifier(): string {
  return generateRandomString(64);
}

const VERIFIER_KEY = 'pkce_code_verifier';
const STATE_KEY = 'pkce_state_nonce';

export function saveCodeVerifier(verifier: string): void {
  sessionStorage.setItem(VERIFIER_KEY, verifier);
}

export function getAndClearCodeVerifier(): string | null {
  const verifier = sessionStorage.getItem(VERIFIER_KEY);
  sessionStorage.removeItem(VERIFIER_KEY);
  return verifier;
}

export function generateNonce(): string {
  return generateRandomString(32);
}

export function generateState(path: string, nonce: string): string {
  sessionStorage.setItem(STATE_KEY, nonce);
  return btoa(JSON.stringify({ nonce, path }));
}

export function verifyAndGetState(stateParam: string): { path: string } | null {
  try {
    const { nonce, path } = JSON.parse(atob(stateParam));
    const savedNonce = sessionStorage.getItem(STATE_KEY);
    sessionStorage.removeItem(STATE_KEY);
    if (nonce !== savedNonce) return null;
    return { path };
  } catch {
    return null;
  }
}
