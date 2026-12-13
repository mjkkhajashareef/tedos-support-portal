/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { ClientUsageBillingEntry, PaymentReceiptRecord, SupportClient } from '../../../types';
import { computeOutstandingBalance } from '../../../utils/billingPolicy';
import { computeTotalCollectedRevenue, summarizeInstitutionLifecycle } from '../../../utils/dashboardMetrics';
import { Building2, DollarSign, GraduationCap, TrendingUp } from 'lucide-react';

interface CooExecutiveSummaryStripProps {
  billingRecords: ClientUsageBillingEntry[];
  payments: PaymentReceiptRecord[];
  clients: SupportClient[];
  teamKpiPercent: number;
  isUrdu: boolean;
}

export const CooExecutiveSummaryStrip: React.FC<CooExecutiveSummaryStripProps> = ({
  billingRecords,
  payments,
  clients,
  teamKpiPercent,
  isUrdu
}) => {
  const summary = useMemo(() => {
    const lifecycle = summarizeInstitutionLifecycle(clients, billingRecords);
    const revenue = computeTotalCollectedRevenue(billingRecords, payments);

    const totalPendingRecovery = billingRecords.reduce(
      (s, b) => (b.operationsStatus === 'Deactivated' ? s : s + computeOutstandingBalance(b)),
      0
    );

    const trainingPending = billingRecords.filter(
      b => b.trainingStage === 'Pending' || b.trainingStage === 'In Progress'
    ).length;

    return {
      totalSynced: lifecycle.totalSynced,
      activeCount: lifecycle.active,
      trialCount: lifecycle.trial,
      holdCount: lifecycle.hold,
      deactivatedCount: lifecycle.deactivated,
      collectedTotal: revenue.totalCollected,
      sheetHistoricalCollected: revenue.sheetHistoricalCollected,
      receiptCount: revenue.receiptCount,
      totalPendingRecovery,
      trainingPending
    };
  }, [billingRecords, payments, clients]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>{isUrdu ? 'اداروں کا لائف سائیکل' : 'Institution Lifecycle Split'}</span>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
            <Building2 size={13} />
            {summary.totalSynced} {isUrdu ? 'سنک' : 'Synced'}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1 text-center font-mono tabular-nums">
          <div className="rounded-md bg-emerald-500/10 py-1">
            <div className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{summary.activeCount}</div>
            <div className="text-[9px] text-slate-500">Active</div>
          </div>
          <div className="rounded-md bg-blue-500/10 py-1">
            <div className="text-sm font-bold text-blue-700 dark:text-blue-300">{summary.trialCount}</div>
            <div className="text-[9px] text-slate-500">Trial</div>
          </div>
          <div className="rounded-md bg-amber-500/10 py-1">
            <div className="text-sm font-bold text-amber-700 dark:text-amber-300">{summary.holdCount}</div>
            <div className="text-[9px] text-slate-500">Hold</div>
          </div>
          <div className="rounded-md bg-rose-500/10 py-1">
            <div className="text-sm font-bold text-rose-700 dark:text-rose-300">{summary.deactivatedCount}</div>
            <div className="text-[9px] text-slate-500">Deact</div>
          </div>
        </div>
        <div className="mt-1.5 text-[10px] font-mono text-slate-400 text-right">
          {summary.activeCount + summary.trialCount + summary.holdCount + summary.deactivatedCount}/{summary.totalSynced}{' '}
          {isUrdu ? 'مکمل تطبیق' : 'Reconciled'}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>{isUrdu ? 'وصول شدہ بمقابلہ بقایا ریکوری' : 'Collected vs Pending Recovery'}</span>
          <DollarSign size={15} className="text-emerald-500" />
        </div>
        <div className="mt-2 flex items-baseline justify-between font-mono tabular-nums">
          <div>
            <div className="text-base font-bold text-emerald-600 dark:text-emerald-400">
              ₹{summary.collectedTotal.toLocaleString('en-IN')}
            </div>
            <div className="text-[10px] text-slate-500">
              {isUrdu ? 'کل وصولی (شیٹ + رسیدیں)' : 'Collected (Sheet + TEDOS)'}
            </div>
          </div>
          <div className="text-right">
            <div className="text-base font-bold text-rose-600 dark:text-rose-400">
              ₹{summary.totalPendingRecovery.toLocaleString('en-IN')}
            </div>
            <div className="text-[10px] text-slate-500">Pending Recovery</div>
          </div>
        </div>
        <div className="mt-1.5 text-[10px] font-mono text-slate-400">
          Sheet: ₹{summary.sheetHistoricalCollected.toLocaleString('en-IN')} · {summary.receiptCount} Receipts
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>{isUrdu ? 'زیر تربیت ادارے' : 'Training Stage Pending'}</span>
          <GraduationCap size={15} className="text-amber-500" />
        </div>
        <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
          <span className="text-2xl font-bold text-slate-900 dark:text-white">{summary.trainingPending}</span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">Support edit open</span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>{isUrdu ? 'ٹیم کے پی آئی اسکور' : 'Team KPI Fulfillment'}</span>
          <TrendingUp size={15} className="text-purple-500" />
        </div>
        <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
          <span className="text-2xl font-bold text-purple-600 dark:text-purple-400">{teamKpiPercent}%</span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">420m daily target</span>
        </div>
      </div>
    </div>
  );
};
