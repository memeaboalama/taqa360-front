import { afterEach, describe, expect, it, vi } from 'vitest';
import { normalizeTokenExpiry } from '../features/auth/services/AdminAuthService';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('admin token expiry', () => {
  it('parses the ISO-8601 expiry returned by the admin API', () => {
    const expiresAt = '2026-12-12T12:00:00+00:00';

    expect(normalizeTokenExpiry(expiresAt)).toBe(Date.parse(expiresAt));
  });

  it('converts an expiry duration in minutes to a timestamp', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_000_000);

    expect(normalizeTokenExpiry(60)).toBe(4_600_000);
  });

  it('uses a safe default for an invalid expiry value', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_000_000);

    expect(normalizeTokenExpiry('not-a-date')).toBe(87_400_000);
  });
});
