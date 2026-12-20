import React from 'react';
import { ProjectStatus } from '../../../shared/types';
import { ChartBarIcon, UsersIcon, ReceiptPercentIcon } from '../../../shared/components/Icons';
import { useLanguage } from '../../../app/providers/LanguageProvider';
import type { AdminReportsData } from '../services/AdminService';

interface ReportsViewProps {
    data?: AdminReportsData;
    isLoading: boolean;
    isError: boolean;
    onRetry: () => void;
}

const ReportCard: React.FC<{ title: string, icon: React.ReactNode, children: React.ReactNode }> = ({ title, icon, children }) => (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 border dark:border-gray-700">
        <div className="flex items-center mb-4">
            <div className="p-2 bg-yellow-100 dark:bg-yellow-900/50 rounded-lg text-brand-primary dark:text-brand-accent">{icon}</div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white ms-3">{title}</h2>
        </div>
        <div>{children}</div>
    </div>
);

const SimpleBarChart: React.FC<{ data: { label: string, value: number }[], colorClass: string }> = ({ data, colorClass }) => {
    const maxValue = Math.max(...data.map(d => d.value), 1);
    return (
        <div className="flex h-48 items-end justify-around gap-2 rounded-lg bg-gray-50 p-4 dark:bg-gray-700/50">
            {data.map(item => (
                <div key={item.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
                    <span aria-hidden="true" className="mb-1 text-xs font-semibold text-gray-700 dark:text-gray-200">{item.value}</span>
                    <div className="flex h-28 w-full items-end justify-center">
                        <div
                            role="img"
                            aria-label={`${item.label}: ${item.value}`}
                            className={`w-1/2 rounded-t-md ${colorClass}`}
                            style={{ height: `${(item.value / maxValue) * 100}%` }}
                            title={`${item.label}: ${item.value}`}
                        ></div>
                    </div>
                    <span className="mt-2 text-center text-xs text-gray-500 dark:text-gray-400">{item.label}</span>
                </div>
            ))}
        </div>
    );
}

const ReportsView: React.FC<ReportsViewProps> = ({ data, isLoading, isError, onRetry }) => {
    const { t } = useLanguage();
    const pageHeader = (
        <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{t('reports')}</h1>
            <p className="text-gray-500 dark:text-gray-400">{t('reports.subtitle')}</p>
        </div>
    );

    if (!data) {
        return (
            <div className="animate-fade-in space-y-6">
                {pageHeader}
                {isLoading ? (
                    <p role="status" className="rounded-xl border bg-white p-8 text-center text-gray-500 dark:border-gray-700 dark:bg-gray-800">
                        {t('reports.loading')}
                    </p>
                ) : (
                    <div className="rounded-xl border bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-800">
                        <p role="alert" className="mb-3 text-red-600 dark:text-red-400">
                            {isError ? t('reports.loadFailed') : t('reports.noData')}
                        </p>
                        <button type="button" onClick={onRetry} className="font-semibold underline">
                            {t('reports.retry')}
                        </button>
                    </div>
                )}
            </div>
        );
    }

    const projectStatusData = Object.values(ProjectStatus).map(status => ({
        label: t(`status.${status}`),
        value: data.projectsByStatus[status] ?? 0,
    }));

    return (
        <div className="animate-fade-in space-y-6">
            {pageHeader}
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <ReportCard title={t('reports.projectStatus')} icon={<ChartBarIcon className="w-6 h-6"/>}>
                    <SimpleBarChart data={projectStatusData} colorClass="bg-[var(--primary-color)]"/>
                </ReportCard>

                <ReportCard title={t('reports.educatorPerformance')} icon={<UsersIcon className="w-6 h-6"/>}>
                    <ul className="space-y-2">
                        {data.topEducators.length > 0 ? data.topEducators.map(educator => (
                            <li key={educator.id} className="flex justify-between items-center text-sm">
                                <span>{educator.name}</span>
                                <span className="font-bold">{educator.rating.toFixed(1)} ★</span>
                            </li>
                        )) : (
                            <li className="text-sm text-gray-500">{t('reports.noEducators')}</li>
                        )}
                    </ul>
                </ReportCard>
                
                <ReportCard title={t('reports.financialPerformance')} icon={<ReceiptPercentIcon className="w-6 h-6"/>}>
                    <div className="space-y-4">
                        <div>
                            <p className="text-sm text-gray-500">{t('reports.confirmedCollections')}</p>
                            <p className="text-2xl font-bold text-green-600">{data.totalConfirmedCollections.toLocaleString()} {t('sarCurrency')}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">{t('reports.avgProjectValue')}</p>
                             <p className="text-2xl font-bold">{data.averageProjectValue.toLocaleString()} {t('sarCurrency')}</p>
                        </div>
                    </div>
                </ReportCard>
            </div>
        </div>
    );
};

export default ReportsView;