/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Ticket, User, WorkLogEntry } from '../../../types';

interface CooTicketsTabProps {
  tickets: Ticket[];
  isUrdu: boolean;
}

export const CooTicketsTab: React.FC<CooTicketsTabProps> = ({ tickets, isUrdu }) => (
  <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
    <div className="flex items-center justify-between">
      <div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          {isUrdu ? 'ٹکٹ ریس اور الٹیمیٹ رسپانس 1' : 'Raised Tickets — Ultimate Sheet Response 1 Feed'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Tracks every raised ticket (FROM → TO), resolution owner, and attachment URL.
        </p>
      </div>
      <span className="text-xs font-mono font-semibold text-purple-600 dark:text-purple-400">{tickets.length} tickets</span>
    </div>

    <div className="space-y-2.5 text-xs">
      {tickets.map(t => (
        <div key={t.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono font-bold text-purple-600 dark:text-purple-400">{t.id}</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">{t.clientName}</span>
              <span className="text-[11px] font-mono text-slate-500">
                {t.raisedFrom || t.raisedBy || 'Support'} → {t.raisedTo || 'COO'}
              </span>
              <span className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 font-medium">{t.status}</span>
            </div>
            <span className="text-[10px] font-mono text-slate-500">{t.createdAt}</span>
          </div>
          <p className="text-slate-700 dark:text-slate-300">{t.issue}</p>
        </div>
      ))}
    </div>
  </div>
);

interface CooSalariesTabProps {
  executives: User[];
  workLogs: WorkLogEntry[];
  isUrdu: boolean;
}

export const CooSalariesTab: React.FC<CooSalariesTabProps> = ({ executives, workLogs, isUrdu }) => (
  <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
    <div>
      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
        {isUrdu ? 'تنخواہیں، ماہانہ انعامات اور کے پی آئی' : 'Executive & Freelancer Salaries, Incentives & KPI Tracker'}
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Base salary, monthly incentives, logged hours, and KPI fulfillment.
      </p>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-mono uppercase text-[10px]">
            <th className="py-2.5 px-3">Executive</th>
            <th className="py-2.5 px-3">Role / Type</th>
            <th className="py-2.5 px-3">Base Salary</th>
            <th className="py-2.5 px-3">Incentive</th>
            <th className="py-2.5 px-3">Sessions</th>
            <th className="py-2.5 px-3">KPI Score</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
          {executives.map((u, idx) => {
            const uLogs = workLogs.filter(
              l =>
                (l.supportName || '').toLowerCase().includes(u.name.toLowerCase()) ||
                (l.executiveName || '').toLowerCase().includes(u.name.toLowerCase())
            );
            const totalMins = uLogs.reduce((acc, l) => acc + (l.durationMinutes || 0), 0);
            const baseSalary = u.baseSalary || (u.employmentType === 'Freelancer' ? 18000 : 28000 + (idx % 4) * 2500);
            const incentive = u.monthlyIncentive || Math.min(5000, uLogs.length * 150);
            const kpi = u.kpiScore || Math.min(98, 78 + uLogs.length * 2);
            return (
              <tr key={u.id}>
                <td className="py-2.5 px-3 font-sans font-semibold text-slate-900 dark:text-slate-100">{u.name}</td>
                <td className="py-2.5 px-3 font-sans">{u.employmentType || u.role}</td>
                <td className="py-2.5 px-3">₹{baseSalary.toLocaleString()}</td>
                <td className="py-2.5 px-3 text-emerald-600 dark:text-emerald-400">+₹{incentive.toLocaleString()}</td>
                <td className="py-2.5 px-3">{uLogs.length} calls ({(totalMins / 60).toFixed(1)}h)</td>
                <td className="py-2.5 px-3 font-semibold text-emerald-700 dark:text-emerald-300">{kpi}%</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </div>
);
