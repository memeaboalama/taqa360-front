import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../app/providers/LanguageProvider';
import ReportsView from '../features/admin/views/ReportsView';
import type { AdminReportsData } from '../features/admin/services/AdminService';

const renderReports = (language: 'ar' | 'en' = 'ar') => {
  vi.stubGlobal('localStorage', {
    getItem: () => language,
    setItem: () => undefined,
  });

  const data: AdminReportsData = {
    projectsByStatus: { PENDING: 2, COMPLETED: 1 },
    topEducators: [
      { id: 'educator-5', name: 'Educator 5', rating: 5 },
      { id: 'educator-4', name: 'Educator 4', rating: 4 },
      { id: 'educator-3', name: 'Educator 3', rating: 3 },
      { id: 'educator-2', name: 'Educator 2', rating: 2 },
      { id: 'educator-1', name: 'Educator 1', rating: 1 },
    ],
    totalConfirmedCollections: 350,
    averageProjectValue: 1000,
  };

  return renderToStaticMarkup(
    <LanguageProvider>
      <ReportsView data={data} isLoading={false} isError={false} onRetry={() => undefined} />
    </LanguageProvider>
  );
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ReportsView', () => {
  it('renders translated Arabic report labels instead of raw translation keys', () => {
    const html = renderReports();

    expect(html).toContain('ملخص حالة المشاريع وأداء المتخصصين والمؤشرات المالية.');
    expect(html).toContain('حالة المشاريع');
    expect(html).toContain('أعلى المتخصصين تقييماً');
    expect(html).toContain('الأداء المالي');
    expect(html).toContain('متوسط ميزانيات المشاريع المحددة');
    expect(html).toContain('التحصيلات المؤكدة');
    expect(html).not.toContain('projectStatus');
    expect(html).not.toContain('educatorPerformance');
    expect(html).not.toContain('financialPerformance');
  });

  it('renders English report labels', () => {
    const html = renderReports('en');

    expect(html).toContain('Project status');
    expect(html).toContain('Top-rated educators');
    expect(html).toContain('Financial performance');
    expect(html).not.toContain('projectStatus');
  });

  it('renders the server report counts, collections, project average, and educator ranking', () => {
    const html = renderReports();

    expect(html).toContain('style="height:100%"');
    expect(html).toContain('style="height:50%"');
    expect(html).toContain('aria-label="قيد الانتظار: 2"');
    expect(html).toContain(`${(350).toLocaleString()} ريال`);
    expect(html).toContain(`${(1000).toLocaleString()} ريال`);
    expect(html).toContain('Educator 5');
    expect(html).not.toContain('Educator 0');
  });

  it('shows a retryable error instead of sample values when the report request fails', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => 'ar',
      setItem: () => undefined,
    });

    const html = renderToStaticMarkup(
      <LanguageProvider>
        <ReportsView data={undefined} isLoading={false} isError={true} onRetry={() => undefined} />
      </LanguageProvider>
    );

    expect(html).toContain('تعذر تحميل التقارير.');
    expect(html).toContain('إعادة المحاولة');
  });
});
