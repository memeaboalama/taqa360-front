import React, { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../../../app/providers/LanguageProvider';
import {
  adminFinanceService,
  AdminFinanceOverview,
  FinanceAgreement,
} from '../services/FinanceService';

const money = (value: string | number) =>
  `${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.س`;

const FinanceView: React.FC = () => {
  const { t } = useLanguage();
  const [overview, setOverview] = useState<AdminFinanceOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [selectedStages, setSelectedStages] = useState<number[]>([]);
  const [activePaymentStage, setActivePaymentStage] = useState<number | null>(null);
  const [agreementRefId, setAgreementRefId] = useState<number | null>(null);
  const [settlementActionId, setSettlementActionId] = useState<number | null>(null);
  const [settlementCancelId, setSettlementCancelId] = useState<number | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [actionText, setActionText] = useState('');
  const [reviewNotes, setReviewNotes] = useState<Record<number, string>>({});
  const today = new Date();
  const minimumDueDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const [form, setForm] = useState({
    assignment_id: '',
    amount: '',
    commission_percent: '10',
    stage_count: '1',
    scope: '',
    deliverables: '',
    exclusions: '',
    due_date: '',
  });

  const refresh = useCallback(async () => {
    setError('');
    try {
      setOverview(await adminFinanceService.getOverview());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t('finance.loadFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const selectedAssignment = useMemo(
    () => overview?.assignments.find((assignment) => assignment.uuid === form.assignment_id),
    [overview?.assignments, form.assignment_id],
  );

  const run = async (operation: () => Promise<unknown>) => {
    setSaving(true);
    setError('');
    try {
      await operation();
      await refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t('finance.actionFailed'));
    } finally {
      setSaving(false);
    }
  };

  const createAgreement = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const commission = Number(form.commission_percent);
    if (!Number.isFinite(commission) || commission < 0 || commission > 100) {
      setError(t('finance.validation.commission'));
      return;
    }
    await run(async () => {
      await adminFinanceService.createAgreement({
        assignment_id: form.assignment_id,
        amount: form.amount,
        commission_bps: Math.round(commission * 100),
        stage_count: Number(form.stage_count),
        scope: form.scope,
        deliverables: form.deliverables,
        exclusions: form.exclusions,
        due_date: form.due_date,
      });
      setForm({ assignment_id: '', amount: '', commission_percent: '10', stage_count: '1', scope: '', deliverables: '', exclusions: '', due_date: '' });
    });
  };

  const exportCsv = () => {
    if (!overview) return;
    const rows: Array<Array<string | number>> = [
      [t('finance.csv.type'), t('finance.csv.number'), t('finance.csv.projectStage'), t('finance.csv.provider'), t('finance.agreement.customer'), t('finance.payment.amount'), t('finance.csv.status'), t('finance.stage.available'), t('finance.stage.reserved'), t('finance.stage.transferred')],
      ...overview.agreements.flatMap((agreement) => agreement.stages.map((stage) => [
        t('finance.csv.stage'), agreement.id, `${agreement.project_title} / ${stage.title}`, agreement.educator_name,
        agreement.requester_name, stage.amount, stage.work_status, stage.available, stage.reserved, stage.transferred,
      ])),
      ...overview.settlements.map((settlement) => [
        t('finance.csv.settlement'), settlement.id, settlement.items.map((item) => item.task_title).join('، '),
        settlement.educator_name, '', settlement.amount, t(`finance.settlement.status.${settlement.status}`), '', '', settlement.status === 'paid' ? settlement.amount : '0',
      ]),
    ];
    const csv = '\uFEFF' + rows.map((row) => row.map((cell) => {
      const value = String(cell ?? '');
      const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
      return `"${safe.replace(/"/g, '""')}"`;
    }).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'finance-report.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const amountCents = Math.round((Number(form.amount) || 0) * 100);
  const commissionBps = Math.round((Number(form.commission_percent) || 0) * 100);
  const firstStageCents = form.stage_count === '1' ? amountCents : Math.floor(amountCents / 2);
  const stageAmounts = form.stage_count === '1' ? [firstStageCents] : [firstStageCents, amountCents - firstStageCents];
  const commissionCents = stageAmounts.reduce(
    (total, stageAmount) => total + Math.floor((stageAmount * commissionBps + 5000) / 10000),
    0,
  );
  const providerNetCents = amountCents - commissionCents;

  if (loading) return <div className="p-8 text-center text-gray-500">{t('loading')}</div>;

  return (
    <div className="animate-fade-in space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{t('finance.serviceTitle')}</h1>
          <p className="mt-1 text-gray-500 dark:text-gray-400">{t('finance.serviceSubtitle')}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => window.print()} className="rounded-lg border px-4 py-2 dark:border-gray-600">{t('finance.printPdf')}</button>
          <button type="button" onClick={exportCsv} disabled={!overview} className="rounded-lg bg-brand-primary px-4 py-2 text-white disabled:opacity-50">{t('finance.exportCsv')}</button>
        </div>
      </header>

      {error && <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-800 dark:bg-red-950 dark:text-red-200">{error}</div>}
      {!overview ? <div className="rounded-xl border bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-800">{t('finance.loadFailed')} <button onClick={() => void refresh()} className="text-brand-primary underline">{t('finance.retry')}</button></div> : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              [t('finance.summary.collected'), overview.summary.collected],
              [t('finance.summary.available'), overview.summary.available],
              [t('finance.summary.reserved'), overview.summary.reserved],
              [t('finance.summary.transferred'), overview.summary.transferred],
            ].map(([label, amount]) => (
              <article key={label} className="rounded-xl border bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
                <p className="text-sm text-gray-500">{label}</p>
                <strong className="mt-2 block text-2xl text-gray-900 dark:text-white">{money(amount)}</strong>
              </article>
            ))}
          </section>

          <section className="rounded-xl border bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
            <h2 className="mb-4 text-lg font-bold">{t('finance.agreement.new')}</h2>
            <form onSubmit={createAgreement} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <label className="space-y-1 text-sm">
                <span>{t('finance.agreement.assignment')}</span>
                <select required value={form.assignment_id} onChange={(event) => {
                  const assignment = overview.assignments.find((item) => item.uuid === event.target.value);
                  setForm((current) => ({ ...current, assignment_id: event.target.value, amount: assignment?.amount || '' }));
                }} className="w-full rounded-lg border p-2 dark:border-gray-600 dark:bg-gray-900">
                  <option value="">{t('finance.agreement.selectAssignment')}</option>
                  {overview.assignments.map((assignment) => (
                    <option key={assignment.uuid} value={assignment.uuid}>
                      {assignment.project_title} — {assignment.task_title} / {assignment.educator_name} ({t('finance.agreement.budget')}: {assignment.expected_budget || '—'})
                    </option>
                  ))}
                </select>
                {selectedAssignment?.requester_name && <small className="block text-gray-500">{t('finance.agreement.customer')}: {selectedAssignment.requester_name}</small>}
                {selectedAssignment && <small className="block text-gray-500">{t('finance.agreement.budget')}: {selectedAssignment.expected_budget ? money(selectedAssignment.expected_budget) : '—'} · {t('finance.agreement.assignmentAmount')}: {money(selectedAssignment.amount)}</small>}
              </label>
              <label className="space-y-1 text-sm"><span>{t('finance.agreement.amount')}</span><input required min="0.01" step="0.01" type="number" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} className="w-full rounded-lg border p-2 dark:border-gray-600 dark:bg-gray-900" /></label>
              <label className="space-y-1 text-sm"><span>{t('finance.agreement.commission')}</span><input required min="0" max="100" step="0.01" type="number" value={form.commission_percent} onChange={(event) => setForm((current) => ({ ...current, commission_percent: event.target.value }))} className="w-full rounded-lg border p-2 dark:border-gray-600 dark:bg-gray-900" /></label>
              <label className="space-y-1 text-sm"><span>{t('finance.agreement.stageCount')}</span><select value={form.stage_count} onChange={(event) => setForm((current) => ({ ...current, stage_count: event.target.value }))} className="w-full rounded-lg border p-2 dark:border-gray-600 dark:bg-gray-900"><option value="1">{t('finance.agreement.oneStage')}</option><option value="2">{t('finance.agreement.twoStages')}</option></select></label>
              <label className="space-y-1 text-sm"><span>{t('finance.agreement.dueDate')}</span><input required min={minimumDueDate} type="date" value={form.due_date} onChange={(event) => setForm((current) => ({ ...current, due_date: event.target.value }))} className="w-full rounded-lg border p-2 dark:border-gray-600 dark:bg-gray-900" /></label>
              <label className="space-y-1 text-sm md:col-span-2"><span>{t('finance.agreement.scope')}</span><textarea required minLength={5} maxLength={1500} value={form.scope} onChange={(event) => setForm((current) => ({ ...current, scope: event.target.value }))} className="w-full rounded-lg border p-2 dark:border-gray-600 dark:bg-gray-900" rows={2} /></label>
              <label className="space-y-1 text-sm md:col-span-2"><span>{t('finance.agreement.deliverables')}</span><textarea required minLength={5} maxLength={1500} value={form.deliverables} onChange={(event) => setForm((current) => ({ ...current, deliverables: event.target.value }))} className="w-full rounded-lg border p-2 dark:border-gray-600 dark:bg-gray-900" rows={2} /></label>
              <label className="space-y-1 text-sm md:col-span-2"><span>{t('finance.agreement.exclusions')}</span><textarea required minLength={3} maxLength={1500} value={form.exclusions} onChange={(event) => setForm((current) => ({ ...current, exclusions: event.target.value }))} className="w-full rounded-lg border p-2 dark:border-gray-600 dark:bg-gray-900" rows={2} /></label>
              <div className="rounded-lg bg-gray-50 p-3 text-sm dark:bg-gray-900 md:col-span-2 xl:col-span-3">
                <strong>{t('finance.agreement.calculatedSummary')}</strong>
                <p className="mt-1">{t('finance.agreement.amount')}: {money(form.amount)} · {t('finance.agreement.commissionAmount')}: {money(commissionCents / 100)} · {t('finance.agreement.providerNet')}: {money(providerNetCents / 100)}</p>
              </div>
              <p className="text-xs text-gray-500 md:col-span-2 xl:col-span-3">{t('finance.agreement.acceptanceNote')}</p>
              <button disabled={saving || !overview.assignments.length} className="rounded-lg bg-brand-primary px-4 py-2 text-white disabled:opacity-50 md:col-span-2 xl:col-span-3">{t('finance.agreement.create')}</button>
            </form>
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">{t('finance.agreementsTitle')}</h2>
              <button type="button" disabled={saving || !selectedStages.length} onClick={() => void run(() => adminFinanceService.createSettlement(selectedStages).then(() => setSelectedStages([])))} className="rounded-lg bg-emerald-700 px-4 py-2 text-white disabled:opacity-50">{t('finance.settlement.createSelected')}</button>
            </div>
            {overview.agreements.length === 0 && <p className="rounded-xl border bg-white p-8 text-center text-gray-500 dark:border-gray-700 dark:bg-gray-800">{t('finance.agreement.none')}</p>}
            {overview.agreements.map((agreement: FinanceAgreement) => (
              <article key={agreement.id} className="overflow-hidden rounded-xl border bg-white dark:border-gray-700 dark:bg-gray-800">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b p-5 dark:border-gray-700">
                  <div>
                    <h3 className="font-bold">{agreement.project_title} / {agreement.task_title}</h3>
                    <p className="mt-1 text-sm text-gray-500">{agreement.educator_name} · {t('finance.agreement.customer')}: {agreement.requester_name || t('finance.agreement.customerUnknown')}</p>
                    <p className="mt-1 text-sm">{t('finance.agreement.amount')}: {money(agreement.amount)} · {t('finance.agreement.commission')}: {agreement.commission_rate}% · {agreement.status === 'accepted' ? t('finance.agreement.accepted') : t('finance.agreement.pendingAcceptance')}</p>
                    <p className="mt-1 text-sm text-gray-500">{agreement.scope}</p>
                    <p className="mt-1 text-sm text-gray-500">{t('finance.agreement.deliverables')}: {agreement.deliverables || t('finance.agreement.legacyNotRecorded')}</p>
                    <p className="mt-1 text-sm text-gray-500">{t('finance.agreement.dueDate')}: {agreement.deadline || t('finance.agreement.legacyNotRecorded')} {agreement.deadline_past && <span className="font-semibold text-red-600">({t('finance.agreement.deadlinePassed')})</span>}</p>
                    <p className="mt-1 text-sm text-gray-500">{t('finance.agreement.exclusions')}: {agreement.exclusions || t('finance.agreement.legacyNotRecorded')}</p>
                    {agreement.status === 'accepted' && agreement.acceptance_reference && <p className="mt-1 text-xs text-gray-500">{t('finance.agreement.acceptanceReference')}: {agreement.acceptance_reference}</p>}
                  </div>
                  {agreement.status === 'pending_acceptance' && (
                    <div className="flex gap-2">
                      {agreementRefId === agreement.id ? (
                        <>
                          <input aria-label={t('finance.agreement.acceptanceReference')} minLength={5} value={actionText} onChange={(event) => setActionText(event.target.value)} placeholder={t('finance.agreement.acceptanceReference')} className="w-40 rounded border px-2 py-1 dark:border-gray-600 dark:bg-gray-900" />
                          <button disabled={saving || actionText.trim().length < 5} onClick={() => void run(() => adminFinanceService.acceptAgreement(agreement.id, actionText).then(() => { setAgreementRefId(null); setActionText(''); }))} className="rounded bg-emerald-700 px-3 py-1 text-white disabled:opacity-50">{t('finance.agreement.confirm')}</button>
                          <button onClick={() => setAgreementRefId(null)} className="rounded border px-3 py-1">{t('finance.agreement.cancel')}</button>
                        </>
                      ) : <button onClick={() => setAgreementRefId(agreement.id)} className="rounded border px-3 py-1 dark:border-gray-600">{t('finance.agreement.recordAcceptance')}</button>}
                    </div>
                  )}
                </div>
                <div className="divide-y dark:divide-gray-700">
                  {agreement.stages.map((stage) => (
                    <div key={stage.id} className="space-y-3 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h4 className="font-semibold">{stage.title}</h4>
                          <p className="text-sm text-gray-500">{t('finance.stage.amount')}: {money(stage.amount)} · {t('finance.stage.collection')}: {money(stage.confirmed)} · {t('finance.stage.pendingCollection')}: {money(stage.pending)} · {t('finance.stage.remaining')}: {money(stage.remaining)} · {t('finance.stage.providerNet')}: {money(stage.net)} · {t(`finance.stage.status.${stage.work_status}`)}</p>
                          <p className="text-sm">{t('finance.stage.available')}: {money(stage.available)} · {t('finance.stage.reserved')}: {money(stage.reserved)} · {t('finance.stage.transferred')}: {money(stage.transferred)}</p>
                        </div>
                        {agreement.status === 'accepted' && (
                          <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" disabled={!stage.eligible || Number(stage.available) <= 0} checked={selectedStages.includes(stage.id)} onChange={(event) => setSelectedStages((current) => event.target.checked ? [...current, stage.id] : current.filter((id) => id !== stage.id))} />
                            {t('finance.stage.addSettlement')}
                          </label>
                        )}
                      </div>
                      {stage.payments.map((payment) => (
                        <div key={payment.id} className="flex flex-wrap items-center gap-3 rounded bg-gray-50 p-3 text-sm dark:bg-gray-900">
                          <span>{money(payment.amount)} · {t('finance.payment.reference')}: {payment.reference} · {t(`finance.payment.${payment.status}`)}</span>
                          {payment.status === 'pending' && <><button disabled={saving} onClick={() => void run(() => adminFinanceService.verifyPayment(payment.id, 'confirmed'))} className="text-emerald-700 underline">{t('finance.payment.verify')}</button><button disabled={saving} onClick={() => void run(() => adminFinanceService.verifyPayment(payment.id, 'rejected'))} className="text-red-700 underline">{t('finance.payment.reject')}</button></>}
                        </div>
                      ))}
                      {agreement.status === 'accepted' && stage.recordable !== '0.00' && (
                        activePaymentStage === stage.id ? (
                          <form onSubmit={(event) => {
                            event.preventDefault();
                            const data = new FormData(event.currentTarget);
                            void run(() => adminFinanceService.createPayment(agreement.id, stage.id, {
                              amount: String(data.get('amount') || ''),
                              reference: String(data.get('reference') || ''),
                              method: String(data.get('method') || 'bank'),
                            }).then(() => setActivePaymentStage(null)));
                          }} className="grid gap-2 sm:grid-cols-4">
                            <input name="amount" required type="number" min="0.01" max={stage.recordable} step="0.01" defaultValue={stage.recordable} placeholder={t('finance.payment.amount')} className="rounded border p-2 dark:border-gray-600 dark:bg-gray-900" />
                            <input name="reference" required minLength={3} maxLength={120} placeholder={t('finance.payment.reference')} className="rounded border p-2 dark:border-gray-600 dark:bg-gray-900" />
                            <select name="method" aria-label={t('finance.payment.method')} className="rounded border p-2 dark:border-gray-600 dark:bg-gray-900"><option value="bank">{t('finance.payment.bank')}</option><option value="gateway">{t('finance.payment.gateway')}</option><option value="cash">{t('finance.payment.cash')}</option></select>
                            <div className="flex gap-2"><button disabled={saving} className="rounded bg-brand-primary px-3 text-white">{t('finance.payment.record')}</button><button type="button" onClick={() => setActivePaymentStage(null)} className="rounded border px-3">{t('finance.agreement.cancel')}</button></div>
                          </form>
                        ) : <button disabled={saving} onClick={() => setActivePaymentStage(stage.id)} className="rounded border px-3 py-1 dark:border-gray-600">{t('finance.payment.record')}</button>
                      )}
                      {stage.work_status === 'submitted' && (
                        <div className="grid gap-2 sm:grid-cols-2">
                          <textarea aria-label={t('finance.review.note')} value={reviewNotes[stage.id] || ''} onChange={(event) => setReviewNotes((current) => ({ ...current, [stage.id]: event.target.value }))} placeholder={t('finance.review.note')} className="rounded border p-2 dark:border-gray-600 dark:bg-gray-900" rows={2} />
                          <div className="flex items-center gap-2">
                            <button disabled={saving} onClick={() => void run(() => adminFinanceService.reviewStage(stage.id, 'approved'))} className="rounded bg-emerald-700 px-3 py-2 text-white">{t('finance.review.approve')}</button>
                            <button disabled={saving || (reviewNotes[stage.id] || '').trim().length < 5} onClick={() => void run(() => adminFinanceService.reviewStage(stage.id, 'returned', reviewNotes[stage.id]))} className="rounded border border-amber-500 px-3 py-2 text-amber-700">{t('finance.review.return')}</button>
                          </div>
                        </div>
                      )}
                      {stage.delivery_note && <p className="text-sm text-gray-600 dark:text-gray-300">{t('finance.review.delivery')}: {stage.delivery_note}</p>}
                      {stage.review_note && <p className="text-sm text-amber-700">{t('finance.review.comment')}: {stage.review_note}</p>}
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </section>

          <section className="rounded-xl border bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
            <h2 className="mb-4 text-lg font-bold">{t('finance.settlement.title')}</h2>
            {overview.settlements.length === 0 ? <p className="text-sm text-gray-500">{t('finance.settlement.none')}</p> : <div className="space-y-3">
              {overview.settlements.map((settlement) => (
                <div key={settlement.id} className="rounded-lg border p-4 dark:border-gray-700">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div><strong>{t('finance.csv.settlement')} #{settlement.id} · {settlement.educator_name}</strong><p className="text-sm text-gray-500">{money(settlement.amount)} · {t(`finance.settlement.status.${settlement.status}`)}</p><p className="text-xs text-gray-500">{settlement.items.map((item) => `${item.task_title} / ${item.stage_title}`).join('، ')}</p></div>
                    <div className="flex flex-wrap gap-2">
                      {settlement.status === 'review' && <button disabled={saving} onClick={() => void run(() => adminFinanceService.updateSettlement(settlement.id, 'approve'))} className="rounded bg-brand-primary px-3 py-1 text-white">{t('finance.settlement.approve')}</button>}
                      {settlement.status === 'approved' && <button disabled={saving} onClick={() => void run(() => adminFinanceService.updateSettlement(settlement.id, 'start'))} className="rounded bg-brand-primary px-3 py-1 text-white">{t('finance.settlement.start')}</button>}
                      {settlement.status === 'processing' && settlementActionId === settlement.id && <>
                        <input aria-label={t('finance.settlement.referenceOrReason')} value={actionText} onChange={(event) => setActionText(event.target.value)} placeholder={t('finance.settlement.referenceOrReason')} className="w-48 rounded border px-2 py-1 dark:border-gray-600 dark:bg-gray-900" />
                        <button disabled={saving || actionText.trim().length < 3} onClick={() => void run(() => adminFinanceService.updateSettlement(settlement.id, 'confirm', { reference: actionText }).then(() => { setActionText(''); setSettlementActionId(null); }))} className="rounded bg-emerald-700 px-3 py-1 text-white">{t('finance.settlement.confirm')}</button>
                        <button disabled={saving || actionText.trim().length < 5} onClick={() => void run(() => adminFinanceService.updateSettlement(settlement.id, 'fail', { reason: actionText }).then(() => { setActionText(''); setSettlementActionId(null); }))} className="rounded border border-red-500 px-3 py-1 text-red-700">{t('finance.settlement.fail')}</button>
                      </>}
                      {settlement.status === 'processing' && settlementActionId !== settlement.id && <button onClick={() => setSettlementActionId(settlement.id)} className="rounded border px-3 py-1 dark:border-gray-600">{t('finance.settlement.updateResult')}</button>}
                      {['review', 'approved'].includes(settlement.status) && (settlementCancelId === settlement.id ? <>
                        <input aria-label={t('finance.settlement.cancelReason')} value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} placeholder={t('finance.settlement.cancelReason')} className="w-48 rounded border px-2 py-1 dark:border-gray-600 dark:bg-gray-900" />
                        <button disabled={saving || cancelReason.trim().length < 5} onClick={() => void run(() => adminFinanceService.updateSettlement(settlement.id, 'cancel', { reason: cancelReason }).then(() => { setSettlementCancelId(null); setCancelReason(''); }))} className="rounded border border-red-500 px-3 py-1 text-red-700">{t('finance.settlement.confirmCancel')}</button>
                        <button onClick={() => { setSettlementCancelId(null); setCancelReason(''); }} className="rounded border px-3 py-1">{t('finance.agreement.cancel')}</button>
                      </> : <button disabled={saving} onClick={() => setSettlementCancelId(settlement.id)} className="rounded border border-red-500 px-3 py-1 text-red-700">{t('finance.agreement.cancel')}</button>)}
                    </div>
                  </div>
                  {settlement.reference && <p className="mt-2 text-sm">{t('finance.settlement.referenceLabel')}: {settlement.reference}</p>}
                  {settlement.reason && <p className="mt-1 text-sm text-gray-500">{t('finance.settlement.note')}: {settlement.reason}</p>}
                </div>
              ))}
            </div>}
          </section>
        </>
      )}
    </div>
  );
};

export default FinanceView;
