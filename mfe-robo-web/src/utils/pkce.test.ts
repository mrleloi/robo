import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  generateCodeChallenge,
  generateCodeVerifier,
  generateNonce,
  generateState,
  getAndClearCodeVerifier,
  saveCodeVerifier,
  verifyAndGetState,
} from './pkce';

const sessionStorageMock = {
  store: {} as Record<string, string>,
  getItem: vi.fn((key: string) => sessionStorageMock.store[key] ?? null),
  setItem: vi.fn((key: string, value: string) => {
    sessionStorageMock.store[key] = value;
  }),
  removeItem: vi.fn((key: string) => {
    delete sessionStorageMock.store[key];
  }),
  clear: vi.fn(() => {
    sessionStorageMock.store = {};
  }),
};

vi.stubGlobal('sessionStorage', sessionStorageMock);

describe('pkce', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorageMock.store = {};
  });

  afterEach(() => {
    sessionStorageMock.store = {};
  });

  describe('generateCodeVerifier', () => {
    it('should return a string of length 64', () => {
      const verifier = generateCodeVerifier();
      expect(verifier).toHaveLength(64);
      expect(typeof verifier).toBe('string');
    });

    it('should return different values on each call', () => {
      const v1 = generateCodeVerifier();
      const v2 = generateCodeVerifier();
      expect(v1).not.toBe(v2);
    });
  });

  describe('generateCodeChallenge', () => {
    it('should return a base64url-encoded string', async () => {
      const verifier = 'test-verifier';
      const challenge = await generateCodeChallenge(verifier);

      expect(typeof challenge).toBe('string');
      expect(challenge).not.toContain('+');
      expect(challenge).not.toContain('/');
      expect(challenge).not.toContain('=');
    });

    it('should produce consistent output for same input', async () => {
      const verifier = 'consistent-verifier';
      const c1 = await generateCodeChallenge(verifier);
      const c2 = await generateCodeChallenge(verifier);
      expect(c1).toBe(c2);
    });
  });

  describe('saveCodeVerifier / getAndClearCodeVerifier', () => {
    it('should save and retrieve verifier from sessionStorage', () => {
      saveCodeVerifier('my-verifier');
      expect(sessionStorageMock.setItem).toHaveBeenCalledWith('pkce_code_verifier', 'my-verifier');

      const result = getAndClearCodeVerifier();
      expect(result).toBe('my-verifier');
      expect(sessionStorageMock.removeItem).toHaveBeenCalledWith('pkce_code_verifier');
    });

    it('should return null when no verifier is saved', () => {
      const result = getAndClearCodeVerifier();
      expect(result).toBeNull();
    });
  });

  describe('generateNonce', () => {
    it('should return a string of length 32', () => {
      const nonce = generateNonce();
      expect(nonce).toHaveLength(32);
    });

    it('should return different values on each call', () => {
      const n1 = generateNonce();
      const n2 = generateNonce();
      expect(n1).not.toBe(n2);
    });
  });

  describe('generateState', () => {
    it('should encode path and nonce as base64 JSON and save nonce', () => {
      const state = generateState('/dashboard', 'test-nonce');

      expect(sessionStorageMock.setItem).toHaveBeenCalledWith('pkce_state_nonce', 'test-nonce');

      const decoded = JSON.parse(atob(state));
      expect(decoded).toEqual({ nonce: 'test-nonce', path: '/dashboard' });
    });
  });

  describe('verifyAndGetState', () => {
    it('should return path when nonce matches', () => {
      sessionStorageMock.store['pkce_state_nonce'] = 'valid-nonce';

      const stateParam = btoa(JSON.stringify({ nonce: 'valid-nonce', path: '/home' }));
      const result = verifyAndGetState(stateParam);

      expect(result).toEqual({ path: '/home' });
      expect(sessionStorageMock.removeItem).toHaveBeenCalledWith('pkce_state_nonce');
    });

    it('should return null when nonce does not match', () => {
      sessionStorageMock.store['pkce_state_nonce'] = 'saved-nonce';

      const stateParam = btoa(JSON.stringify({ nonce: 'wrong-nonce', path: '/home' }));
      const result = verifyAndGetState(stateParam);

      expect(result).toBeNull();
    });

    it('should return null when no saved nonce exists', () => {
      const stateParam = btoa(JSON.stringify({ nonce: 'any-nonce', path: '/home' }));
      const result = verifyAndGetState(stateParam);

      expect(result).toBeNull();
    });

    it('should return null for invalid base64', () => {
      const result = verifyAndGetState('not-valid-base64!!!');
      expect(result).toBeNull();
    });

    it('should return null for invalid JSON', () => {
      const result = verifyAndGetState(btoa('not json'));
      expect(result).toBeNull();
    });
  });
});
