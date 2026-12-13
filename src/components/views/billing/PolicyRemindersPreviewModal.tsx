/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { emitSystemToast } from '../../common/SystemToastStack';
import { AlertTriangle, BellRing, CheckCircle2, Clock, RefreshCw, Send, X } from 'lucide-react';

interface AffectedPolicyClient {
  id: string;
  teId: string;
  clientName: string;
  phone: string;
  dueAmount: number;
  paymentStatus: string;
  alreadySentToday: boolean;
  willFlagOverdue: boolean;
}

interface PolicyPreviewData {
  istDate: string;
  istDay: number;
  istTime: string;
  effectiveMode: '5th' | '8th';
  policyDescription: string;
  templateName: string;
  totalActiveUnpaid: number;
  alreadySentTodayCount: number;
  readyToSendCount: number;
  missingPhoneCount: number;
  affectedClients: AffectedPolicyClient[];
  lastAutoReminderRun: string | null;
}

interface PolicyRemindersPreviewModalProps {
  isOpen: boolean;
  isUrdu: boolean;
  triggeredBy: string;
  onClose: () => void;
  onCompleted: () => Promise<void>;
}

export const PolicyRemindersPreviewModal: React.FC<PolicyRemindersPreviewModalProps> = ({
  isOpen,
  isUrdu,
  triggeredBy,
  onClose,
  onCompleted
}) => {
  const [mode, setMode] = useState<'auto' | '5th' | '8th'>('auto');
  const [preview, setPreview] = useState<PolicyPreviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [dispatching, setDispatching] = useState(false);

  const loadPreview = async (selectedMode: 'auto' | '5th' | '8th' = mode) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/billing/policy-reminders/preview?mode=${selectedMode}`);
      const data = await res.json();
      if (data?.success && data.preview) {
        setPreview(data.preview);
      }
    } catch {
      emitSystemToast({
        title: 'Preview Failed',
        message: 'Could not load policy reminder preview from server.',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadPreview(mode);
    }
  }, [isOpen, mode]);

  if (!isOpen) return null;

  const handleConfirmRun = async () => {
    setDispatching(true);
    try {
      const res = await fetch('/api/billing/policy-reminders/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, triggeredBy })
      });
      const data = await res.json();
      if (data?.success) {
        emitSystemToast({
          title: isUrdu ? 'پالیسی یاد دہانیاں بھیج دی گئیں' : `Policy Reminders Dispatched (${data.mode})`,
          message: `Sent: ${data.sentCount} · Skipped Duplicates: ${data.skippedDuplicateCount}${data.flaggedOverdueCount ? ` · Flagged Overdue: ${data.flaggedOverdueCount}` : ''}`,
          type: 'success'
        });
        await onCompleted();
        onClose();
      } else {
        emitSystemToast({ title: 'Dispatch Failed', message: data?.error || 'Could not dispatch reminders.', type: 'error' });
      }
    } catch (err: any) {
      emitSystemToast({ title: 'Network Error', message: err?.message || 'Unable to run policy reminders.', type: 'error' });
    } finally {
      setDispatching(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-xs">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <BellRing size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {isUrdu ? '5 اور 8 تاریخ بلنگ یاد دہانی پیش نظارہ' : "Run Today's Policy Reminders — Confirmation Preview"}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {preview ? `IST Clock: ${preview.istTime} · Auto-Schedule: Daily 10:00 AM IST` : 'Loading IST billing schedule...'}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Policy Mode Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
              {(['auto', '5th', '8th'] as const).map(opt => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setMode(opt)}
                  className={`px-3 py-1.5 font-semibold cursor-pointer ${
                    mode === opt
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt === 'auto' ? 'Auto (IST Date)' : opt === '5th' ? '5th Polite Due' : '8th Grace Expiry'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => loadPreview(mode)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>

          {preview && (
            <>
              <div className={`p-3.5 rounded-xl border ${
                preview.effectiveMode === '8th'
                  ? 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-200 dark:border-rose-900'
                  : 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-200 dark:border-amber-900'
              }`}>
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <AlertTriangle size={14} className={preview.effectiveMode === '8th' ? 'text-rose-600' : 'text-amber-600'} />
                  <span>{preview.policyDescription}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-2.5 font-mono text-center">
                  <div className="p-2 rounded-lg bg-white/80 dark:bg-slate-900/80">
                    <div className="text-sm font-bold text-indigo-600">{preview.totalActiveUnpaid}</div>
                    <div className="text-[10px] text-slate-500">Active Unpaid</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white/80 dark:bg-slate-900/80">
                    <div className="text-sm font-bold text-emerald-600">{preview.readyToSendCount}</div>
                    <div className="text-[10px] text-slate-500">Ready to Send</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white/80 dark:bg-slate-900/80">
                    <div className="text-sm font-bold text-amber-600">{preview.alreadySentTodayCount}</div>
                    <div className="text-[10px] text-slate-500">Deduped Today</div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span>Affected Active Unpaid Institutions ({preview.affectedClients.length})</span>
                  <span className="font-mono text-[10px] text-indigo-600">Template: {preview.templateName}</span>
                </div>
                <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {preview.affectedClients.length === 0 ? (
                    <div className="p-6 text-center text-slate-500">
                      <CheckCircle2 size={20} className="mx-auto text-emerald-500 mb-1" />
                      All Active institutions are settled — zero unpaid dues to remind.
                    </div>
                  ) : (
                    preview.affectedClients.map(c => (
                      <div key={c.teId || c.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">{c.clientName}</div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {c.teId} · {c.phone || 'No WhatsApp #'} · Due ₹{c.dueAmount.toLocaleString('en-IN')}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          {c.alreadySentToday ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono text-[10px]">
                              <Clock size={10} /> Sent Today
                            </span>
                          ) : c.willFlagOverdue ? (
                            <span className="inline-flex px-2 py-0.5 rounded bg-rose-500/10 text-rose-700 dark:text-rose-300 font-mono text-[10px] font-semibold">
                              🔴 Flag Overdue
                            </span>
                          ) : (
                            <span className="inline-flex px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-semibold">
                              Ready
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
          >
            {isUrdu ? 'منسوخ کریں' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={dispatching || loading || !preview || preview.totalActiveUnpaid === 0}
            onClick={handleConfirmRun}
            className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send size={13} />
            <span>
              {dispatching
                ? (isUrdu ? 'بھیجا جا رہا ہے...' : 'Dispatching...')
                : (isUrdu ? 'تصدیق کریں اور بھیجیں' : `Confirm & Dispatch (${preview?.readyToSendCount || 0})`)}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
