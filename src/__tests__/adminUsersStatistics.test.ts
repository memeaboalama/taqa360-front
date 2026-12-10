import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../core/api/client';
import { AdminService } from '../features/admin/services/AdminService';

const asAxiosResponse = (body: unknown) => ({
  data: body,
  status: 200,
  statusText: 'OK',
  headers: {},
  config: {},
}) as any;

afterEach(() => {
  vi.restoreAllMocks();
});

describe('admin user statistics API mapping', () => {
  it('preserves API pagination totals and each user request count', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue(asAxiosResponse({
      status: true,
      message: null,
      data: [{
        id: 12,
        uuid: 'user-uuid-12',
        name: 'Customer',
        email: 'customer@example.test',
        status: 'active',
        request_count: 4,
      }],
      pagination: {
        meta: {
          page: {
            current: 1,
            first: 1,
            last: 2,
            next: 2,
            previous: null,
            per: 15,
            from: 1,
            to: 15,
            count: 15,
            total: 16,
            isFirst: true,
            isLast: false,
            isNext: true,
            isPrevious: false,
          },
        },
        links: {},
      },
    }));

    const result = await AdminService.getUsers({ per_page: 15 });

    expect(result.pagination.meta.page.total).toBe(16);
    expect(result.data[0].requestCount).toBe(4);
    expect(result.data[0].id).toBe('user-uuid-12');
    expect(result.data[0].databaseId).toBe('12');
  });

  it('returns global counts for the user summary cards', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue(asAxiosResponse({
      status: true,
      message: null,
      data: {
        stats: {
          total: 16,
          active: 12,
          suspended: 3,
          banned: 1,
        },
      },
    }));

    const result = await AdminService.getUserStats();

    expect(result.data.stats).toEqual({
      total: 16,
      active: 12,
      suspended: 3,
      banned: 1,
    });
  });
});
