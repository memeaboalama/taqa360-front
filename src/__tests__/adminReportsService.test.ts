import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../core/api/client';
import { AdminService } from '../features/admin/services/AdminService';
import { ProjectStatus } from '../shared/types';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('admin reports API', () => {
  it('loads the aggregate report summary from the authenticated reports endpoint', async () => {
    const reportSummary = {
      projectsByStatus: { [ProjectStatus.PENDING]: 3 },
      topEducators: [{ id: 'educator-1', name: 'Top educator', rating: 4.9 }],
      totalConfirmedCollections: 1250,
      averageProjectValue: 4000,
    };
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { status: true, message: null, data: reportSummary },
    } as any);

    const result = await AdminService.getReports();

    expect(apiClient.get).toHaveBeenCalledWith('/admin/reports/summary');
    expect(result).toEqual(reportSummary);
    expect(result.totalConfirmedCollections).toBe(1250);
  });
});
