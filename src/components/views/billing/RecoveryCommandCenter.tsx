/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  BillingOperationsStatus,
  ClientUsageBillingEntry,
  DueCycleState,
  RecoveryCategory
} from '../../../types';
import { RECOVERY_CATEGORIES } from '../../../config/sheetsContract';
import {
  buildBilingualPaymentReminder,
  classifyRecoveryCategory,
  computeOutstandingBalance,
  evaluateDueCycleState
} from '../../../utils/billingPolicy';
import { buildWaMeUrl, detectClientBrand, sendInteraktMessage } from '../../../utils/whatsappUtils';
import { emitSystemToast } from '../../common/SystemToastStack';
import { Copy, ExternalLink, MessageSquare, Receipt, ShieldAlert } from 'lucide-react';

interface RecoveryCommandCenterProps {
  records: ClientUsageBillingEntry[];
  isUrdu: boolean;
  onOpenPaymentModal?: (record: ClientUsageBillingEntry) => void;
  onLifecycleSwitch?: (record: ClientUsageBillingEntry, status: BillingOperationsStatus) => Promise<void>;
}

export const RecoveryCommandCenter: React.FC<RecoveryCommandCenterProps> = ({
  records,
  isUrdu,
  onOpenPaymentModal,
  onLifecycleSwitch
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | RecoveryCategory>('ALL');
  const [dueFilter, setDueFilter] = useState<'ALL' | DueCycleState>('ALL');
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);

  const enriched = useMemo(
    () =>
      records.map(r => ({
        record: r,
        category: classifyRecoveryCategory(r),
        due: evaluateDueCycleState(r),
        outstanding: computeOutstandingBalance(r)
      })),
    [records]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    RECOVERY_CATEGORIES.forEach(c => { counts[c] = 0; });
    enriched.forEach(e => { counts[e.category] = (counts[e.category] || 0) + 1; });
    return counts;
  }, [enriched]);

  const filtered = useMemo(
    () =>
      enriched.filter(e => {
        if (selectedCategory !== 'ALL' && e.category !== selectedCategory) return false;
        if (dueFilter !== 'ALL' && e.due.state !== dueFilter) return false;
        return true;
      }),
    [enriched, selectedCategory, dueFilter]
  );

  const handleDispatchReminder = async (record: ClientUsageBillingEntry) => {
    const msg = buildBilingualPaymentReminder(record, isUrdu);
    const phone = record.clientPhone || record.operatorPhone || '';
    if (!phone) {
      await navigator.clipboard.writeText(msg);
      emitSystemToast({
        title: isUrdu ? 'میسج کاپی ہو گیا' : 'Reminder Copied (No Phone)',
        message: `${record.clientName}: copied bilingual billing reminder to clipboard.`,
        type: 'info'
      });
      return;
    }

    setDispatchingId(record.id);
    try {
      const res = await sendInteraktMessage({
        phoneNumber: phone,
        message: msg,
        clientName: record.clientName,
        clientBrand: detectClientBrand({ name: record.clientName, department: record.department }),
        templateKey: 'payment_reminder_5th_8th',
        templateValues: [
          record.clientName,
          `₹${computeOutstandingBalance(record).toLocaleString()}`,
          evaluateDueCycleState(record).labelEn
        ]
      });
      emitSystemToast({
        title: res.channel === 'INTERAKT_CENTRAL_WABA' ? 'WhatsApp Reminder Sent' : 'Interakt Fallback Ready',
        message: res.channel === 'INTERAKT_CENTRAL_WABA'
          ? `Dispatched 5th/8th due reminder to ${record.clientName}`
          : 'API key missing — click the WhatsApp link icon on the row to send via WhatsApp Web.',
        type: res.channel === 'INTERAKT_CENTRAL_WABA' ? 'success' : 'info'
      });
    } finally {
      setDispatchingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* 6 Recovery Category Filter Buttons */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isUrdu ? 'ریکوری کمانڈ سینٹر (6 زمرے)' : 'Recovery Command Center (Master Script V16.2)'}
            </h3>
          </div>
          <select
            value={dueFilter}
            onChange={e => setDueFilter(e.target.value as any)}
            className="px-2.5 py-1.5 rounded-lg text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Due Windows (5th/8th)</option>
            <option value="due_normal">1st–5th: Due Normal</option>
            <option value="grace_period">6th–8th: Grace Period (Final Warning)</option>
            <option value="overdue_suspend">After 8th: Overdue — Ready to Suspend</option>
            <option value="paid">Settled / Paid</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
              selectedCategory === 'ALL'
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            All ({records.length})
          </button>
          {RECOVERY_CATEGORIES.map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors font-mono tabular-nums ${
                selectedCategory === cat
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {cat} ({categoryCounts[cat] || 0})
            </button>
          ))}
        </div>
      </div>

      {/* Recovery Queue Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left rtl:text-right border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Institution & TE ID</th>
                <th className="py-3 px-4">Recovery Bucket</th>
                <th className="py-3 px-4">5th/8th Cycle</th>
                <th className="py-3 px-4">Outstanding ₹</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No institutions in this recovery bucket.
                  </td>
                </tr>
              ) : (
                filtered.map(({ record, category, due, outstanding }) => {
                  const reminderMsg = buildBilingualPaymentReminder(record, isUrdu);
                  const waHref = buildWaMeUrl(record.clientPhone || record.operatorPhone, reminderMsg);
                  return (
                    <tr key={record.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">{record.clientName}</div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {record.teId} · {record.assignedExecutive || 'Support'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-medium text-slate-800 dark:text-slate-200">{category}</span>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Status: {record.operationsStatus}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-medium ${due.badgeClass}`}>
                          {isUrdu ? due.labelUr : due.labelEn}
                        </span>
                        {record.overdueNoticeFlag && (
                          <div className="text-[10px] font-bold text-rose-600 dark:text-rose-400 mt-1">
                            {record.overdueNoticeFlag}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        ₹{outstanding.toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {onOpenPaymentModal && (
                            <button
                              type="button"
                              onClick={() => onOpenPaymentModal(record)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 font-medium cursor-pointer"
                            >
                              <Receipt size={12} />
                              <span>Receive</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={dispatchingId === record.id}
                            onClick={() => handleDispatchReminder(record)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                            title="Send via Interakt API"
                          >
                            <MessageSquare size={12} />
                            <span>{dispatchingId === record.id ? '...' : 'Remind'}</span>
                          </button>
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                            title="Open WhatsApp Web Fallback"
                          >
                            <ExternalLink size={12} />
                          </a>
                          <button
                            type="button"
                            onClick={async () => {
                              await navigator.clipboard.writeText(reminderMsg);
                              emitSystemToast({ title: 'Message Copied', message: record.clientName, type: 'info' });
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            title="Copy Bilingual Reminder"
                          >
                            <Copy size={12} />
                          </button>
                          {onLifecycleSwitch && due.state === 'overdue_suspend' && record.operationsStatus !== 'Hold / Suspended' && (
                            <button
                              type="button"
                              onClick={() => onLifecycleSwitch(record, 'Hold / Suspended')}
                              className="px-2 py-1 rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 font-medium cursor-pointer"
                            >
                              Hold
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
