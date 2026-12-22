'use client';

import { useState } from 'react';

import { useBudgets, useI18n } from '@aura/core';
import { Badge, PageHeader, SectionCard } from '@aura/ui';

import { useAuth } from '@/components/auth-provider';
import { ErrorBlock, LoadingBlock } from '@/components/resource-state';

export function BudgetsScreen() {
  const auth = useAuth();
  const { t, formatCurrency, formatDate, budgetStatusLabel } = useI18n();
  const [status, setStatus] = useState<'all' | 'draft' | 'sent' | 'approved' | 'rejected' | 'expired'>('all');
  const [orderBy, setOrderBy] = useState<'createdAt' | 'updatedAt' | 'validUntil' | 'totalAmount'>(
    'createdAt',
  );
  const { data, loading, error } = useBudgets(auth.client, {
    status: status === 'all' ? undefined : status,
    orderBy,
    orderDirection: 'desc',
  });

  if (auth.loading || loading) {
    return <LoadingBlock title={t('nav.budgets')} />;
  }

  if (error || !data) {
    return <ErrorBlock message={error ?? t('budgets.emptyDescription')} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('budgets.eyebrow')}
        title={t('budgets.title')}
        description={t('budgets.description')}
      />

      <SectionCard
        title={t('budgets.listTitle')}
        description={t('budgets.listDescription')}
      >
        <div className="mb-4 grid gap-3 md:grid-cols-2">
          <label className="space-y-2 text-sm text-stone-600">
            <span>{t('agenda.status')}</span>
            <select
              value={status}
              onChange={(event) =>
                setStatus(
                  event.target.value as
                    | 'all'
                    | 'draft'
                    | 'sent'
                    | 'approved'
                    | 'rejected'
                    | 'expired',
                )
              }
              className="w-full rounded-2xl border border-stone-200 px-4 py-3 outline-none transition focus:border-stone-950"
            >
              <option value="all">{t('budgets.allStatuses')}</option>
              {(['draft', 'sent', 'approved', 'rejected', 'expired'] as const).map((item) => (
                <option key={item} value={item}>
                  {budgetStatusLabel(item)}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2 text-sm text-stone-600">
            <span>{t('clients.orderBy')}</span>
            <select
              value={orderBy}
              onChange={(event) =>
                setOrderBy(
                  event.target.value as 'createdAt' | 'updatedAt' | 'validUntil' | 'totalAmount',
                )
              }
              className="w-full rounded-2xl border border-stone-200 px-4 py-3 outline-none transition focus:border-stone-950"
            >
              <option value="createdAt">{t('clients.order.createdAt')}</option>
              <option value="updatedAt">{t('clients.order.updatedAt')}</option>
              <option value="validUntil">{t('budgets.order.validUntil')}</option>
              <option value="totalAmount">{t('budgets.order.totalAmount')}</option>
            </select>
          </label>
        </div>

        {!data.length ? (
          <div className="rounded-[1.5rem] border border-dashed border-stone-300 bg-stone-50 p-6 text-sm text-stone-600">
            {t('budgets.emptyDescription')}
          </div>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
          {data.map((budget) => (
            <div key={budget.id} className="rounded-[1.25rem] border border-stone-200 p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-2xl font-semibold text-stone-950">
                    {formatCurrency(budget.totalAmount)}
                  </p>
                  <p className="mt-1 text-sm text-stone-600">
                    {budget.validUntil
                      ? t('budgets.validUntil', { date: formatDate(budget.validUntil) })
                      : t('budgets.noExpiry')}
                  </p>
                </div>
                <Badge tone={budget.status === 'approved' ? 'success' : 'warning'}>
                  {budgetStatusLabel(budget.status)}
                </Badge>
              </div>
              <div className="mt-4 space-y-2">
                {budget.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-sm text-stone-600">
                    <span>{item.description}</span>
                    <span>{formatCurrency(item.totalPrice)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
