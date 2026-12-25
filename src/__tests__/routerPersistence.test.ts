import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { APP_BRAND } from '../core/config/brand';
import { canonicalizeEducatorRoutePath, isEducatorRoutePath, saveEducatorRoute, loadEducatorRoute } from '../core/utils/router';

const location = { pathname: '/', search: '', hash: '' };
const storage = new Map<string, string>();

beforeEach(() => {
  vi.stubGlobal('window', {
    location,
    history: {
      replaceState: (_state: unknown, _title: string, url: string) => {
        const parsed = new URL(url, 'http://localhost');
        location.pathname = parsed.pathname;
        location.search = parsed.search;
        location.hash = parsed.hash;
      },
    },
    dispatchEvent: () => true,
  });
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  location.pathname = '/';
  location.search = '';
  location.hash = '';
  storage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('router persistence', () => {
  it('saves and loads educator route via path', () => {
    saveEducatorRoute('proposals', { bidId: 'b-123' });
    const { view, ctx } = loadEducatorRoute();
    expect(view).toBe('proposals');
    expect(ctx).toEqual({ bidId: 'b-123' });
    expect(window.location.pathname).toContain(`${APP_BRAND === 'taqa360' ? '/specialist' : '/educator'}/proposals`);
  });

  it('recognizes specialist and legacy educator page paths', () => {
    expect(isEducatorRoutePath('/specialist/taskDetail')).toBe(true);
    expect(isEducatorRoutePath('/educator/taskDetail')).toBe(true);
    expect(isEducatorRoutePath('/admin/dashboard')).toBe(false);
  });

  it('rewrites legacy educator URLs to specialist URLs on Taqa only', () => {
    window.history.replaceState({}, '', '/educator/taskDetail?taskId=task-1');

    canonicalizeEducatorRoutePath();

    expect(window.location.pathname).toBe(APP_BRAND === 'taqa360' ? '/specialist/taskDetail' : '/educator/taskDetail');
    expect(window.location.search).toBe('?taskId=task-1');
  });
});
