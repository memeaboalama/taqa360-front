import React, { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../../../app/providers/LanguageProvider';
import {
  EducatorFinanceOverview,
  educatorFinanceService,
  FinanceAgreement,
} from '../../admin/services/FinanceService';

const money = (value: string | number) =>
  `${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.س`;

const EarningsView: React.FC = () => {
  const { t } = useLanguage();
  const [finance, setFinance] = useState<EducatorFinanceOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingStage, setSavingStage] = useState<number | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setError('');
    try {
      setFinance(await educatorFinanceService.getOverview());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t('finance.loadFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const updateStage = async (stageId: number, action: 'start' | 'submit') => {
    setSavingStage(stageId);
    setError('');
    try {
      if (action === 'start') {
        await educatorFinanceService.startStage(stageId);
      } else {
        await educatorFinanceService.submitStage(stageId, notes[stageId] || '');
        setNotes((current) => ({ ...current, [stageId]: '' }));
      }
      await refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t('finance.actionFailed'));
    } finally {
      setSavingStage(null);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">{t('loading')}</div>;

  return (
    <div className="animate-fade-in space-y-6 sm:space-y-8">
      <header>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('finance.providerTitle')}</h1>
        <p className="mt-1 text-slate-500 dark:text-slate-400">{t('finance.providerSubtitle')}</p>
      </header>

      {error && <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-800 dark:bg-red-950 dark:text-red-200">{error} <button onClick={() => void refresh()} className="underline">{t('finance.retry')}</button></div>}

      {finance && <>
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            [t('finance.provider.unearned'), finance.summary.unearned],
            [t('finance.summary.available'), finance.summary.available],
            [t('finance.summary.reserved'), finance.summary.reserved],
            [t('finance.summary.transferred'), finance.summary.transferred],
          ].map(([label, amount]) => (
            <article key={label} className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
              <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
              <strong className="mt-2 block text-2xl text-slate-900 dark:text-white">{money(amount)}</strong>
            </article>
          ))}
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t('finance.provider.agreementsTitle')}</h2>
          {finance.agreements.length === 0 && <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500 dark:border-slate-700 dark:bg-slate-800">{t('finance.provider.noAgreements')}</p>}
          {finance.agreements.map((agreement: FinanceAgreement) => (
            <article key={agreement.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
              <div className="border-b p-5 dark:border-slate-700">
                <h3 className="font-bold text-slate-900 dark:text-white">{agreement.project_title} / {agreement.task_title}</h3>
                <p className="mt-1 text-sm text-slate-500">{t('finance.agreement.amount')}: {money(agreement.amount)} · {t('finance.provider.commission')}: {agreement.commission_rate}%</p>
                <p className="mt-1 text-sm text-slate-500">{agreement.scope}</p>
                <p className="mt-1 text-sm text-slate-500">{t('finance.agreement.deliverables')}: {agreement.deliverables || t('finance.agreement.legacyNotRecorded')}</p>
                <p className="mt-1 text-sm text-slate-500">{t('finance.agreement.dueDate')}: {agreement.deadline || t('finance.agreement.legacyNotRecorded')}</p>
                <p className="mt-1 text-sm text-slate-500">{t('finance.agreement.exclusions')}: {agreement.exclusions || t('finance.agreement.legacyNotRecorded')}</p>
                {agreement.status !== 'accepted' && <p className="mt-2 text-sm text-amber-700">{t('finance.agreement.pendingAcceptance')}. {t('finance.work.acceptancePending')}</p>}
              </div>
              <div className="divide-y dark:divide-slate-700">
                {agreement.stages.map((stage) => (
                  <div key={stage.id} className="space-y-3 p-5">
                    <div className="flex flex-wrap justify-between gap-3">
                      <div>
                        <h4 className="font-semibold">{stage.title}</h4>
                        <p className="mt-1 text-sm text-slate-500">{t('finance.stage.collection')}: {money(stage.confirmed)} / {money(stage.amount)} · {t('finance.stage.providerNet')}: {money(stage.net)}</p>
                        <p className="text-sm">{t('finance.stage.status')}: {t(`finance.stage.status.${stage.work_status}`)} · {stage.eligible ? `${t('finance.stage.available')}: ${money(stage.available)}` : t('finance.provider.unearned')}</p>
                      </div>
                      {agreement.status === 'accepted' && stage.work_status === 'pending' && (
                        <button disabled={savingStage === stage.id} onClick={() => void updateStage(stage.id, 'start')} className="h-fit rounded-lg bg-brand-primary px-4 py-2 text-white disabled:opacity-50">{t('finance.work.begin')}</button>
                      )}
                    </div>
                    {agreement.status === 'accepted' && stage.work_status === 'in_progress' && (
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <textarea value={notes[stage.id] || ''} onChange={(event) => setNotes((current) => ({ ...current, [stage.id]: event.target.value }))} minLength={5} maxLength={1500} placeholder={t('finance.work.note')} rows={2} className="min-w-0 flex-1 rounded-lg border p-2 dark:border-slate-600 dark:bg-slate-900" />
                        <button disabled={savingStage === stage.id || (notes[stage.id] || '').trim().length < 5} onClick={() => void updateStage(stage.id, 'submit')} className="rounded-lg bg-brand-primary px-4 py-2 text-white disabled:opacity-50">{t('finance.work.submit')}</button>
                      </div>
                    )}
                    {stage.delivery_note && <p className="text-sm text-slate-600 dark:text-slate-300">{t('finance.review.delivery')}: {stage.delivery_note}</p>}
                    {stage.review_note && <p className="text-sm text-amber-700">{t('finance.review.comment')}: {stage.review_note}</p>}
                    {stage.payments.length > 0 && <div className="space-y-1">
                      <p className="text-xs font-semibold text-slate-500">{t('finance.provider.customerPayments')}</p>
                      {stage.payments.map((payment) => (
                        <p key={payment.id} className="text-sm text-slate-600 dark:text-slate-300">
                          {money(payment.amount)} · {t(`finance.payment.${payment.status}`)}
                        </p>
                      ))}
                    </div>}
                  </div>
                ))}
              </div>
            </article>
          ))}
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <article className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
            <h2 className="p-4 font-bold">{t('finance.ledger.title')}</h2>
            {finance.ledger.length === 0 ? <p className="p-4 text-sm text-slate-500">{t('finance.ledger.empty')}</p> : <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 text-slate-600 dark:bg-slate-700 dark:text-slate-300"><tr><th className="p-3">{t('finance.ledger.description')}</th><th className="p-3">{t('finance.ledger.credit')}</th><th className="p-3">{t('finance.ledger.debit')}</th><th className="p-3">{t('finance.ledger.date')}</th></tr></thead>
              <tbody>{finance.ledger.map((entry) => <tr key={entry.id} className="border-t dark:border-slate-700"><td className="p-3">{entry.description}</td><td className="p-3 text-emerald-700">{money(entry.credit)}</td><td className="p-3 text-red-700">{money(entry.debit)}</td><td className="p-3">{new Date(entry.created_at).toLocaleDateString()}</td></tr>)}</tbody>
            </table>}
          </article>
          <article className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
            <h2 className="mb-3 font-bold">{t('finance.settlement.title')}</h2>
            {finance.settlements.length === 0 ? <p className="text-sm text-slate-500">{t('finance.settlement.none')}</p> : <div className="space-y-3">
              {finance.settlements.map((settlement) => <div key={settlement.id} className="rounded-lg border p-3 dark:border-slate-700">
                <div className="flex justify-between gap-2"><strong>تسوية #{settlement.id}</strong><span>{money(settlement.amount)}</span></div>
                <p className="mt-1 text-sm text-slate-500">{t(`finance.settlement.status.${settlement.status}`)}</p>
                {settlement.reference && <p className="text-xs text-slate-500">{t('finance.settlement.referenceLabel')}: {settlement.reference}</p>}
              </div>)}
            </div>}
          </article>
        </section>
      </>}
    </div>
  );
};

export default EarningsView;
