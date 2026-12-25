import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../app/providers/LanguageProvider';
import RequestDetailView from '../features/admin/views/RequestDetailView';
import {
  EducationalRequest,
  EducationalRequestStatus,
  FulfillmentStatus,
  PaymentStatus,
  PricingType,
  User,
  UserStatus,
} from '../shared/types';

const renderRequest = () => {
  vi.stubGlobal('localStorage', {
    getItem: () => 'en',
    setItem: () => undefined,
  });

  const user: User = {
    id: 'user-1',
    name: 'Client',
    email: 'client@example.test',
    phone: '',
    city: '',
    address: '',
    avatarUrl: '',
    registrationDate: '',
    status: UserStatus.ACTIVE,
  };
  const request: EducationalRequest = {
    id: 'request-1',
    title: 'Service request',
    description: 'Description',
    subject: '',
    educationLevel: '',
    requesterId: user.id,
    status: EducationalRequestStatus.ACCEPTED,
    paymentStatus: PaymentStatus.UNPAID,
    fulfillmentStatus: FulfillmentStatus.PENDING,
    budget: 600,
    pricingType: PricingType.FIXED,
    expectedDeliveryDate: null,
    attachments: [],
    finalAgreement: 'Legacy text',
    financialAgreements: [{
      id: 1,
      assignmentId: 1,
      taskTitle: 'Installation',
      educatorName: 'Provider',
      amount: '500.00',
      commissionAmount: '50.00',
      commissionBps: 1000,
      commissionRate: '10.00',
      providerNet: '450.00',
      status: 'accepted',
      acceptanceReference: 'CLIENT-APPROVAL-01',
      acceptedAt: '2026-12-13T10:00:00Z',
      scope: 'Install the agreed system',
      deliverables: 'Completed installation',
      deadline: '2026-12-31',
      deadlinePast: false,
      exclusions: 'Civil works excluded',
      stages: [{
        id: 1,
        title: 'Completion',
        amount: '500.00',
        commission: '50.00',
        providerNet: '450.00',
        confirmed: '0.00',
        pending: '250.00',
        remaining: '500.00',
        dueDate: '2026-12-31',
        workStatus: 'pending',
      }],
    }],
    financialSummary: {
      agreed: '500.00',
      confirmed: '0.00',
      remaining: '500.00',
      paymentStatus: 'unpaid',
    },
    hasManagedProjectTasks: true,
    activityLog: [],
    createdAt: '2026-12-13T10:00:00Z',
  };

  return renderToStaticMarkup(
    <LanguageProvider>
      <RequestDetailView
        request={request}
        users={[user]}
        linkedProject={null}
        navigateTo={() => undefined}
        onUpdateRequestStatus={() => undefined}
        onUpdatePaymentStatus={() => undefined}
        onUpdateFulfillmentStatus={() => undefined}
        onUpdateRequest={() => undefined}
        onAddNote={() => undefined}
      />
    </LanguageProvider>
  );
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('RequestDetailView financial agreement', () => {
  it('shows authoritative agreement totals and disables manual payment status changes', () => {
    const html = renderRequest();

    expect(html).toContain('Agreed price:');
    expect(html).toContain('Commission:');
    expect(html).toContain('Provider net:');
    expect(html).toContain('Confirmed collection:');
    expect(html).toContain('500.00');
    expect(html).toContain('Pending:');
    expect(html).toContain('250.00');
    expect(html).toContain('Legacy text (reference only)');
    expect(html).toContain('Execution status follows project task progress and completion approval.');
    expect(html).toMatch(/حالة الإنجاز:.*?<button[^>]*disabled=""/s);
    expect(html).toMatch(/حالة الدفع:.*?<button[^>]*disabled=""/s);
  });
});
