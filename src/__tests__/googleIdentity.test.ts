import { describe, expect, it, vi } from 'vitest';
import {
  createOAuthNoncePair,
  getGoogleClientId,
  sha256Hex,
} from '../utils/googleIdentity';
import { signInWithGoogleIdToken } from '../utils/cloudService';
import * as supabaseClient from '../utils/supabaseClient';

describe('Google Identity Services scaffold', () => {
  it('hashes strings with standard SHA-256 hex digest', async () => {
    const digest = await sha256Hex('likhit-fah-test');
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(digest).toBe(await sha256Hex('likhit-fah-test'));
    expect(digest).not.toBe(await sha256Hex('likhit-fah-other'));
  });

  it('creates unique cryptographic nonce pairs matching SHA-256(rawNonce)', async () => {
    const first = await createOAuthNoncePair();
    const second = await createOAuthNoncePair();

    expect(first.rawNonce).toMatch(/^[0-9a-f]{64}$/);
    expect(first.hashedNonce).toBe(await sha256Hex(first.rawNonce));
    expect(first.rawNonce).not.toBe(second.rawNonce);
    expect(first.hashedNonce).not.toBe(second.hashedNonce);
  });

  it('trims Google Client ID cleanly and handles empty config safely', () => {
    expect(getGoogleClientId('  123-abc.apps.googleusercontent.com  ')).toBe(
      '123-abc.apps.googleusercontent.com',
    );
    expect(getGoogleClientId('   ')).toBe('');
  });

  it('returns Thai error safely when Supabase is not configured', async () => {
    const spy = vi.spyOn(supabaseClient, 'getSupabase').mockReturnValue(null);
    try {
      const res = await signInWithGoogleIdToken('dummy-token', 'dummy-nonce');
      expect(res.ok).toBe(false);
      expect(res.error).toContain('ยังไม่ได้ตั้งค่าระบบออนไลน์');
    } finally {
      spy.mockRestore();
    }
  });
});
