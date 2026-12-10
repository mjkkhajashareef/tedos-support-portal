/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User, WorkLogEntry } from '../../../types';
import { isLogPendingProof } from '../../../utils/helpers';
import { AlertTriangle, CheckCircle2, Link2, ThumbsDown, ThumbsUp } from 'lucide-react';

export interface ExecProductivityRow {
  executive: User;
  totalCalls: number;
  totalMinutes: number;
  durationStr: string;
  percentage: number;
  statusTag: 'On Track' | 'Moderate' | 'Deficient' | 'Inactive';
  statusTagUrdu: string;
  statusColor: string;
  firstLoginTime: string;
  isLate: boolean;
  unverifiedCount: number;
}

interface ProductivityMonitorProps {
  rows: ExecProductivityRow[];
  isUrdu: boolean;
}

export const CooProductivityTab: React.FC<ProductivityMonitorProps> = ({ rows, isUrdu }) => (
  <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
    <div className="flex items-center justify-between">
      <div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {isUrdu ? 'یومیہ 420 منٹ ہدف کی تکمیل کا جائزہ' : 'Daily 420-Minute Target Fulfillment'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {isUrdu
            ? 'TE پالیسی کے مطابق روزانہ 7 گھنٹے (420 منٹ) کلائنٹ سپورٹ کام لازمی ہے۔'
            : 'TE Policy requires 7 logged hours (420 minutes) of client work per working day.'}
        </p>
      </div>
      <span className="text-xs font-mono font-bold text-purple-700 dark:text-purple-300 bg-purple-500/10 px-2.5 py-1 rounded-md">
        Target: 420m / 7.0h
      </span>
    </div>

    <div className="space-y-3">
      {rows.map(item => (
        <div
          key={item.executive.id}
          className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-2"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-xs text-slate-900 dark:text-slate-100">{item.executive.name}</span>
                <span className="text-[10px] font-mono text-slate-500">({item.executive.employeeId || item.executive.id})</span>
                <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${item.statusColor}`}>
                  {isUrdu ? item.statusTagUrdu : item.statusTag}
                </span>
                {item.isLate && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                    Late ({item.firstLoginTime})
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                First Entry: {item.firstLoginTime} · {item.totalCalls} calls · {item.unverifiedCount} unverified
              </span>
            </div>
            <div className="text-right rtl:text-left font-mono tabular-nums">
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{item.durationStr}</div>
              <div className="text-[10px] text-slate-500">
                {item.totalMinutes} / 420 min ({item.percentage}%)
              </div>
            </div>
          </div>

          <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                item.percentage >= 100 ? 'bg-emerald-500' : item.percentage >= 60 ? 'bg-amber-500' : 'bg-rose-500'
              }`}
              style={{ width: `${item.percentage}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  </div>
);

interface CooApprovalsTabProps {
  logs: WorkLogEntry[];
  selectedDate: string;
  isUrdu: boolean;
  onUpdateApproval: (logId: string, status: 'Approved' | 'Rejected', remark?: string) => void;
}

export const CooApprovalsTab: React.FC<CooApprovalsTabProps> = ({
  logs,
  selectedDate,
  isUrdu,
  onUpdateApproval
}) => {
  const [approvalFilter, setApprovalFilter] = useState<'All' | 'Pending' | 'Flagged'>('All');
  const [approvalRemark, setApprovalRemark] = useState<Record<string, string>>({});

  const queue = logs.filter(log => {
    const pendingProof = isLogPendingProof(log);
    const pending = log.approvalStatus === 'Pending';
    const flagged = Boolean(log.flagReason) || pendingProof;
    if (approvalFilter === 'Pending') return pending;
    if (approvalFilter === 'Flagged') return flagged;
    return pending || flagged || log.approvalStatus === 'Approved' || log.approvalStatus === 'Rejected';
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {isUrdu ? 'تصدیق اور آڈٹ ریویو قطار' : 'Proof Approval & Audit Review Queue'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Logs flagged for duration &gt; 5 min without proof or supervisor review.
          </p>
        </div>

        <div className="flex bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs">
          {(['All', 'Pending', 'Flagged'] as const).map(f => (
            <button
              key={f}
              type="button"
              onClick={() => setApprovalFilter(f)}
              className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                approvalFilter === f ? 'bg-purple-600 text-white' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {queue.length === 0 ? (
        <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <CheckCircle2 size={28} className="text-emerald-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">No Flagged Logs in Queue</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">All logs for {selectedDate} have been verified.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {queue.map(log => {
            const missingProof = (log.durationMinutes || 0) > 5 && (!log.proofLink || !log.proofLink.trim());
            return (
              <div
                key={log.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{log.clientName || 'Client Log'}</span>
                    <span className="font-mono text-slate-500">by {log.executiveName || log.supportName}</span>
                    <span className="font-mono px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                      {log.duration || `${log.durationMinutes}m`}
                    </span>
                    {missingProof && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                        <AlertTriangle size={11} /> Missing Proof
                      </span>
                    )}
                  </div>
                  {log.approvalStatus && (
                    <span className="font-mono font-semibold text-slate-600 dark:text-slate-300">{log.approvalStatus}</span>
                  )}
                </div>

                <p className="text-slate-600 dark:text-slate-400">{log.details || log.summary || 'No summary'}</p>

                {log.proofLink && (
                  <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-mono">
                    <Link2 size={12} />
                    <a href={log.proofLink} target="_blank" rel="noopener noreferrer" className="hover:underline truncate max-w-md">
                      {log.proofLink}
                    </a>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-2">
                  <input
                    value={approvalRemark[log.id] || ''}
                    onChange={e => setApprovalRemark({ ...approvalRemark, [log.id]: e.target.value })}
                    placeholder="Audit remark..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateApproval(log.id, 'Approved', approvalRemark[log.id] || 'Approved by COO')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ThumbsUp size={12} /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateApproval(log.id, 'Rejected', approvalRemark[log.id] || 'Rejected by COO')}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ThumbsDown size={12} /> Reject
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
