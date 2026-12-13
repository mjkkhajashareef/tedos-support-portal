/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BillingOperationsStatus, ClientUsageBillingEntry, UserRole } from '../../../types';
import {
  buildBilingualPaymentReminder,
  calculateRetentionFee,
  computeOutstandingBalance,
  evaluateDueCycleState
} from '../../../utils/billingPolicy';
import { canEditClientConfiguration } from '../../../utils/rbac';
import { buildWaMeUrl, detectClientBrand, sendInteraktMessage } from '../../../utils/whatsappUtils';
import { emitSystemToast } from '../../common/SystemToastStack';
import { Edit3, ExternalLink, Lock, MessageCircle, Receipt, Trash2 } from 'lucide-react';

interface BillingRegistryTableProps {
  records: ClientUsageBillingEntry[];
  isUrdu: boolean;
  userRole?: UserRole;
  onOpenPayment: (record: ClientUsageBillingEntry) => void;
  onEdit: (record: ClientUsageBillingEntry) => void;
  onDelete: (id: string) => void;
  onLifecycleSwitch: (record: ClientUsageBillingEntry, status: BillingOperationsStatus) => Promise<void>;
}

const LIFECYCLE_ACTIONS: Array<{ status: BillingOperationsStatus; label: string }> = [
  { status: 'Active', label: 'Active' },
  { status: 'Trial', label: 'Trial' },
  { status: 'Hold / Suspended', label: 'Hold' },
  { status: 'Deactivated', label: 'Deactivate' }
];

export const BillingRegistryTable: React.FC<BillingRegistryTableProps> = ({
  records,
  isUrdu,
  userRole,
  onOpenPayment,
  onEdit,
  onDelete,
  onLifecycleSwitch
}) => {
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [remindingId, setRemindingId] = useState<string | null>(null);

  const handleLifecycle = async (rec: ClientUsageBillingEntry, nextStatus: BillingOperationsStatus) => {
    setSwitchingId(`${rec.id}-${nextStatus}`);
    try {
      await onLifecycleSwitch(rec, nextStatus);
    } finally {
      setSwitchingId(null);
    }
  };

  const handleRemind = async (rec: ClientUsageBillingEntry) => {
    const msg = buildBilingualPaymentReminder(rec, isUrdu);
    const phone = rec.clientPhone || rec.operatorPhone || '';
    if (!phone) {
      await navigator.clipboard.writeText(msg);
      emitSystemToast({ title: 'Reminder Copied', message: `${rec.clientName}: copied reminder to clipboard.`, type: 'info' });
      return;
    }
    setRemindingId(rec.id);
    try {
      const res = await sendInteraktMessage({
        phoneNumber: phone,
        message: msg,
        clientName: rec.clientName,
        clientBrand: detectClientBrand({ name: rec.clientName, department: rec.department }),
        templateKey: 'payment_reminder_5th_8th',
        templateValues: [rec.clientName, `₹${computeOutstandingBalance(rec).toLocaleString()}`, evaluateDueCycleState(rec).labelEn]
      });
      emitSystemToast({
        title: res.channel === 'INTERAKT_CENTRAL_WABA' ? 'Reminder Sent via Interakt' : 'WhatsApp Link Ready',
        message: res.message || `Reminder prepared for ${rec.clientName}`,
        type: 'success'
      });
    } finally {
      setRemindingId(null);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left rtl:text-right border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400 tracking-wider">
              <th className="py-3 px-4">{isUrdu ? 'ادارہ و کوڈ' : 'Institution & TE ID'}</th>
              <th className="py-3 px-4">{isUrdu ? 'ماڈل و ٹریننگ' : 'Model & Training'}</th>
              <th className="py-3 px-4">{isUrdu ? 'طلبہ و ڈیٹا برقراریت' : 'Users & 3-Yr Retention'}</th>
              <th className="py-3 px-4">{isUrdu ? 'بقایا و سبسکرپشن' : 'Setup & Outstanding'}</th>
              <th className="py-3 px-4">{isUrdu ? '5 / 8 تاریخ اسٹیٹس' : '5th/8th Cycle & Policy'}</th>
              <th className="py-3 px-4">{isUrdu ? 'لائف سائیکل' : '1-Click Lifecycle'}</th>
              <th className="py-3 px-4 text-right">{isUrdu ? 'ایکشن' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {records.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-500 dark:text-slate-400">
                  {isUrdu ? 'کوئی بلنگ ریکارڈ دستیاب نہیں ہے۔' : 'No billing records found matching your filters.'}
                </td>
              </tr>
            ) : (
              records.map(item => {
                const due = evaluateDueCycleState(item);
                const outstanding = computeOutstandingBalance(item);
                const retention = calculateRetentionFee(item.deactivatedStudentsCount, item.deactivatedStudentsSinceDate);
                const waUrl = buildWaMeUrl(item.clientPhone || item.operatorPhone || '', buildBilingualPaymentReminder(item, isUrdu));
                const canEditRow = !userRole || canEditClientConfiguration(userRole, item.trainingStage, item.softwareUsage || item.operationsStatus);

                return (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <span>{item.clientName}</span>
                        {item.softwareUrl && (
                          <a
                            href={item.softwareUrl.startsWith('http') ? item.softwareUrl : `https://${item.softwareUrl}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-600 dark:text-indigo-400"
                            title="Open Software URL"
                          >
                            <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.teId} · {item.department}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {item.billingModel || 'Plan Based'} · {item.plan}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                        <span>Training: {item.trainingStage || 'Completed'}</span>
                        {!canEditRow && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold">
                            <Lock size={10} />
                            {isUrdu ? 'صرف مطالعہ' : 'Read-Only'}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono tabular-nums">
                      <div className="text-slate-800 dark:text-slate-200">
                        {item.studentCount.toLocaleString()} active · {item.storageUsageGb} GB
                      </div>
                      {retention.deactivatedCount > 0 && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          Deact: {retention.deactivatedCount} ({retention.isWithinFreeWindow ? 'Free Yr 1–3' : `₹${retention.monthlyRetentionFee}/mo Yr 4+`})
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 font-mono tabular-nums">
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        ₹{outstanding.toLocaleString()} due
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Sub ₹{(item.amcAmount || 0).toLocaleString()} · Setup Rem ₹{(item.setupRemaining || 0).toLocaleString()}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-medium ${due.badgeClass}`}>
                        {item.overdueNoticeFlag || (isUrdu ? due.labelUr : due.labelEn)}
                      </span>
                      <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                        Renew {item.nextRenewalDate} · Policy 2027-01-01
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                        {LIFECYCLE_ACTIONS.map(act => {
                          const isSelected = item.operationsStatus === act.status;
                          return (
                            <button
                              key={act.status}
                              type="button"
                              disabled={!canEditRow || switchingId === `${item.id}-${act.status}`}
                              onClick={() => handleLifecycle(item, act.status)}
                              title={!canEditRow ? 'Post-training accounts are locked for Support Executives' : `Switch to ${act.label}`}
                              className={`px-2 py-1 text-[10px] font-medium transition-colors ${
                                !canEditRow ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                              } ${
                                isSelected
                                  ? act.status === 'Hold / Suspended'
                                    ? 'bg-amber-600 text-white'
                                    : act.status === 'Deactivated'
                                    ? 'bg-rose-600 text-white'
                                    : 'bg-indigo-600 text-white'
                                  : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              {act.label}
                            </button>
                          );
                        })}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {canEditRow && (
                          <button
                            type="button"
                            onClick={() => onOpenPayment(item)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-[11px] font-medium cursor-pointer"
                            title="Receive Payment & Generate Receipt"
                          >
                            <Receipt size={12} />
                            <span>Pay</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={remindingId === item.id}
                          onClick={() => handleRemind(item)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                          title="Send WhatsApp Reminder"
                        >
                          <MessageCircle size={13} />
                        </button>
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Open WhatsApp Web Fallback"
                        >
                          <ExternalLink size={12} />
                        </a>
                        {canEditRow ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onEdit(item)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 cursor-pointer"
                              title="Edit Billing"
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(item.id)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 size={13} />
                            </button>
                          </>
                        ) : (
                          <span
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400"
                            title={isUrdu ? 'ٹریننگ مکمل — ترمیم مقفل ہے' : 'Training Completed — Read-Only for Support Executive'}
                          >
                            <Lock size={13} />
                          </span>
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
  );
};
