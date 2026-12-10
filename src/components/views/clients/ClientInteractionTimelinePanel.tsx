/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ClientInteractionEntry,
  RecoveryCategory,
  SupportClient,
  TrainingStage,
  UserRole,
  WorkLogEntry
} from '../../../types';
import { useApp } from '../../../context/AppContext';
import { RECOVERY_CATEGORIES } from '../../../config/sheetsContract';
import { Calendar, Clock, Lock, Plus, RefreshCw, ShieldAlert } from 'lucide-react';

interface ClientInteractionTimelinePanelProps {
  client: SupportClient;
  clientLogs: WorkLogEntry[];
  trainingStage: TrainingStage;
  isUrdu: boolean;
}

export const ClientInteractionTimelinePanel: React.FC<ClientInteractionTimelinePanelProps> = ({
  client,
  clientLogs,
  trainingStage,
  isUrdu
}) => {
  const { currentUser, clientInteractions, addClientInteraction, billingRecords } = useApp();

  const matchingBilling = useMemo(
    () =>
      billingRecords.find(
        b =>
          (client.teId && b.teId.toLowerCase() === client.teId.toLowerCase()) ||
          b.clientName.toLowerCase() === (client.company || client.name).toLowerCase()
      ),
    [billingRecords, client]
  );

  const isSupportExecLocked =
    currentUser?.role === UserRole.SUPPORT_EXECUTIVE &&
    (trainingStage === 'Completed' || matchingBilling?.trainingStage === 'Completed');

  const [workType, setWorkType] = useState('Training Session');
  const [outcomeStatus, setOutcomeStatus] = useState('Connected & Guided');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [softwareUsage, setSoftwareUsage] = useState<'Regular User' | 'Not Using' | 'Need Training'>(
    client.softwareUsageSnapshot || 'Regular User'
  );
  const [recoveryAction, setRecoveryAction] = useState<string>(
    client.recoveryAction || matchingBilling?.recoveryCategory || RECOVERY_CATEGORIES[2]
  );
  const [detailedSummary, setDetailedSummary] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const clientTimeline = useMemo(() => {
    const matchedInteractions: ClientInteractionEntry[] = clientInteractions.filter(i => {
      const teMatch = client.teId && i.teId && i.teId.toLowerCase() === client.teId.toLowerCase();
      const idMatch = i.clientId && i.clientId.toLowerCase() === client.id.toLowerCase();
      const nameMatch =
        i.clientName &&
        (i.clientName.toLowerCase() === client.name.toLowerCase() ||
          i.clientName.toLowerCase() === client.company.toLowerCase());
      return Boolean(teMatch || idMatch || nameMatch);
    });

    const mappedLegacyLogs: ClientInteractionEntry[] = clientLogs
      .filter(l => !matchedInteractions.some(m => m.id === l.id))
      .map(l => ({
        id: l.id,
        clientId: l.clientId,
        teId: client.teId || client.id,
        clientName: l.clientName || client.company,
        timestamp: l.timestamp,
        date: l.date || l.timestamp.slice(0, 10),
        time: l.time || l.timestamp.slice(11, 16),
        executiveName: l.executiveName,
        executiveRole: 'Support Executive',
        workType: l.category || 'Support Work Log',
        outcomeStatus: l.status,
        detailedSummary: l.details,
        channel: 'Support Portal'
      }));

    return [...matchedInteractions, ...mappedLegacyLogs].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [clientInteractions, clientLogs, client]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailedSummary.trim() || isSupportExecLocked) return;
    setSubmitting(true);
    try {
      await addClientInteraction({
        clientId: client.id,
        teId: client.teId || client.id,
        clientName: client.name || client.company,
        executiveName: currentUser?.name || 'Support Executive',
        executiveRole: currentUser?.role || 'Support Executive',
        workType,
        outcomeStatus,
        nextFollowUpDate: nextFollowUpDate || undefined,
        detailedSummary: detailedSummary.trim(),
        softwareUsage,
        recoveryAction: recoveryAction as RecoveryCategory,
        channel: 'Support Portal'
      });
      setDetailedSummary('');
      setNextFollowUpDate('');
    } finally {
      setSubmitting(false);
    }
  };

  const liveLastContact =
    clientTimeline[0]?.date || client.lastContactDate || matchingBilling?.lastContactDate || '—';
  const liveNextFollowUp =
    client.nextFollowUpDate || matchingBilling?.nextFollowUpDate || '—';
  const liveUsage = client.softwareUsageSnapshot || 'Regular User';
  const liveRecovery = client.recoveryAction || matchingBilling?.recoveryCategory || 'Priority Follow-up';

  return (
    <div className="space-y-5">
      {/* Live Snapshot Strip */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
            {isUrdu ? 'لائیو اسنیپ شاٹ (تازہ ترین کیفیت)' : 'Live Master Snapshot (Auto-Synced Without Overwriting History)'}
          </span>
          <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {clientTimeline.length} {isUrdu ? 'ریکارڈ شدہ اندراجات' : 'logged entries'}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2.5">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Last Contact Date</div>
            <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{liveLastContact}</div>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2.5">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Next Follow-up</div>
            <div className="font-mono tabular-nums font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">{liveNextFollowUp}</div>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2.5">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Software Usage</div>
            <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{liveUsage}</div>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2.5">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Recovery Action</div>
            <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5 truncate" title={String(liveRecovery)}>{liveRecovery}</div>
          </div>
        </div>
      </div>

      {/* Append-Only Interaction Form OR Training Lock Notice */}
      {isSupportExecLocked ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
          <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              {isUrdu ? 'ٹریننگ مکمل ہونے پر سپورٹ ایڈٹ مقفل ہے' : 'Training Stage Completed — Support Executive Edit Locked'}
            </p>
            <p className="text-amber-800 dark:text-amber-300 mt-0.5">
              {isUrdu
                ? 'مزید تبدیلیاں یا ریکوری اپڈیٹس صرف ڈائریکٹر، COO یا مینیجر کر سکتے ہیں۔'
                : 'Support edit permissions stay open only during Training Stage. Raise a ticket or contact COO / Support Manager for post-training updates.'}
            </p>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              {isUrdu ? 'نیا مستقل رابطہ / ٹریننگ / ریکوری نوٹ شامل کریں' : 'Append New Interaction (Never Overwrites Past Notes)'}
            </span>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              Training: {matchingBilling?.trainingStage || trainingStage}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <div>
              <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">Call / Work Type</label>
              <select
                value={workType}
                onChange={e => setWorkType(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="Training Session">Training Session</option>
                <option value="Exam Module Setup">Exam Module Setup</option>
                <option value="Technical Support">Technical Support</option>
                <option value="Follow Up">Follow Up</option>
                <option value="Recovery Call">Recovery Call</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">Outcome Status</label>
              <select
                value={outcomeStatus}
                onChange={e => setOutcomeStatus(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="Connected & Guided">Connected & Guided</option>
                <option value="Resolved">Resolved</option>
                <option value="Promised to Pay">Promised to Pay</option>
                <option value="Callback Scheduled">Callback Scheduled</option>
                <option value="No Answer">No Answer</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">Software Usage</label>
              <select
                value={softwareUsage}
                onChange={e => setSoftwareUsage(e.target.value as any)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="Regular User">Regular User</option>
                <option value="Need Training">Need Training</option>
                <option value="Not Using">Not Using</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">Recovery / Priority</label>
              <select
                value={recoveryAction}
                onChange={e => setRecoveryAction(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {RECOVERY_CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">Next Follow-up</label>
              <input
                type="date"
                value={nextFollowUpDate}
                onChange={e => setNextFollowUpDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={detailedSummary}
              onChange={e => setDetailedSummary(e.target.value)}
              placeholder={isUrdu ? 'تفصیلی خلاصہ درج کریں (محفوظ ریکارڈ میں شامل ہو گا)...' : 'Detailed interaction summary (permanently appended to timeline)...'}
              className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              required
            />
            <button
              type="submit"
              disabled={submitting || !detailedSummary.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              {isUrdu ? 'ٹائم لائن میں شامل کریں' : 'Append & Sync'}
            </button>
          </div>
        </form>
      )}

      {/* Permanent Append-Only Timeline */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <span>{isUrdu ? 'مستقل تعاملات کی تاریخ' : 'Immutable Interaction History Timeline'}</span>
          <span>{clientTimeline.length} {isUrdu ? 'ریکارڈز' : 'entries'}</span>
        </div>

        {clientTimeline.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            {isUrdu ? 'ابھی تک کوئی رابطہ ریکارڈ درج نہیں ہوا۔' : 'No recorded interactions yet. Append the first call or training note above.'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {clientTimeline.map(item => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-slate-100">
                    <span>{item.workType}</span>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="text-indigo-600 dark:text-indigo-400">{item.outcomeStatus}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    <Clock className="w-3 h-3" />
                    <span>{item.date} {item.time}</span>
                  </div>
                </div>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{item.detailedSummary}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>
                    {item.executiveName} · <span className="font-mono">{item.executiveRole}</span>
                  </span>
                  {item.nextFollowUpDate && (
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                      <Calendar className="w-3 h-3" />
                      Next: {item.nextFollowUpDate}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
