import { apiClient } from '../../../core/api/client';

export interface FinancePayment {
  id: number;
  amount: string;
  reference: string;
  method: string;
  status: 'pending' | 'confirmed' | 'rejected';
  created_at: string;
}

export interface FinanceStage {
  id: number;
  title: string;
  amount: string;
  amount_cents: number;
  commission: string;
  net: string;
  net_cents: number;
  confirmed: string;
  pending: string;
  remaining: string;
  recordable: string;
  eligible: boolean;
  available: string;
  available_cents: number;
  reserved: string;
  reserved_cents: number;
  transferred: string;
  transferred_cents: number;
  work_status: 'pending' | 'in_progress' | 'submitted' | 'approved';
  delivery_note: string | null;
  review_note: string | null;
  due_date: string | null;
  payments: FinancePayment[];
}

export interface FinanceAgreement {
  id: number;
  assignment_id: string;
  task_title: string;
  project_title: string;
  educator_id: number;
  educator_name: string;
  requester_name: string;
  amount: string;
  commission_bps: number;
  commission_rate: string;
  scope: string;
  deliverables: string | null;
  deadline: string | null;
  deadline_past: boolean;
  exclusions: string | null;
  status: 'pending_acceptance' | 'accepted';
  acceptance_reference: string | null;
  accepted_at: string | null;
  stages: FinanceStage[];
  summary: { eligible: string; available: string; reserved: string; transferred: string };
}

export interface FinanceAssignment {
  id: number;
  uuid: string;
  amount: string;
  expected_budget: string | null;
  task_title: string;
  project_title: string;
  educator_name: string;
  requester_name: string;
}

export interface FinanceSettlement {
  id: number;
  educator_id: number;
  educator_name: string;
  amount: string;
  status: 'review' | 'approved' | 'processing' | 'paid' | 'failed' | 'cancelled';
  reference: string | null;
  reason: string | null;
  created_at: string;
  approved_at: string | null;
  sent_at: string | null;
  paid_at: string | null;
  items: Array<{ stage_id: number; stage_title: string; task_title: string; amount: string }>;
}

export interface AdminFinanceOverview {
  assignments: FinanceAssignment[];
  agreements: FinanceAgreement[];
  settlements: FinanceSettlement[];
  summary: { collected: string; available: string; reserved: string; transferred: string };
}

export interface EducatorFinanceOverview {
  agreements: FinanceAgreement[];
  settlements: FinanceSettlement[];
  ledger: Array<{ id: number; type: string; description: string; credit: string; debit: string; created_at: string }>;
  summary: { earned: string; eligible: string; unearned: string; available: string; reserved: string; transferred: string; liability: string };
}

async function getFinance<T>(path: string): Promise<T> {
  const response = await apiClient.get<{ finance: T }>(path);
  return response.data.data.finance;
}

async function postFinance<T>(path: string, data?: Record<string, unknown>): Promise<T> {
  const response = await apiClient.post<T>(path, data);
  return response.data.data;
}

export const adminFinanceService = {
  getOverview: () => getFinance<AdminFinanceOverview>('/admin/finance'),
  createAgreement: (data: {
    assignment_id: string;
    amount: string;
    commission_bps: number;
    stage_count: number;
    scope: string;
    deliverables: string;
    exclusions: string;
    due_date: string;
  }) => postFinance<{ agreement: FinanceAgreement }>('/admin/finance/agreements', data),
  acceptAgreement: (id: number, acceptance_reference: string) =>
    postFinance<{ agreement: FinanceAgreement }>(`/admin/finance/agreements/${id}/accept`, { acceptance_reference }),
  createPayment: (agreementId: number, stageId: number, data: { amount: string; reference: string; method: string }) =>
    postFinance<{ payment: FinancePayment }>(`/admin/finance/agreements/${agreementId}/stages/${stageId}/payments`, data),
  verifyPayment: (id: number, decision: 'confirmed' | 'rejected') =>
    postFinance<{ payment: FinancePayment }>(`/admin/finance/payments/${id}/verify`, { decision }),
  reviewStage: (id: number, decision: 'approved' | 'returned', note?: string) =>
    postFinance<{ stage: { id: number; work_status: string } }>(`/admin/finance/stages/${id}/review`, { decision, note }),
  createSettlement: (stage_ids: number[]) =>
    postFinance<{ settlement: FinanceSettlement }>('/admin/finance/settlements', { stage_ids }),
  updateSettlement: (id: number, action: 'approve' | 'start' | 'confirm' | 'fail' | 'cancel', data?: { reference?: string; reason?: string }) =>
    postFinance<{ settlement: FinanceSettlement }>(`/admin/finance/settlements/${id}/${action}`, data),
};

export const educatorFinanceService = {
  getOverview: () => getFinance<EducatorFinanceOverview>('/educator/finance'),
  startStage: (id: number) => postFinance<{ stage: { id: number; work_status: string } }>(`/educator/finance/stages/${id}/start`),
  submitStage: (id: number, note: string) =>
    postFinance<{ stage: { id: number; work_status: string } }>(`/educator/finance/stages/${id}/submit`, { note }),
};
