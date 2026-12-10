/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ModuleId, UserRole } from '../../types';
import {
  Award,
  BarChart3,
  Clock,
  Download,
  FileCheck2,
  MessageSquare,
  Printer,
  RefreshCw,
  ShieldAlert,
  Ticket as TicketIcon
} from 'lucide-react';
import { exportWorkLogsToCSV, printDailyWorkLogReport } from '../../utils/exportUtils';
import { getLocalDateString, isLogPendingProof } from '../../utils/helpers';
import { CooExecutiveSummaryStrip } from './coo/CooExecutiveSummaryStrip';
import { CooApprovalsTab, CooProductivityTab } from './coo/CooProductivityAndApprovals';
import { CooSalariesTab, CooTicketsTab } from './coo/CooTicketsSalariesTab';
import { RecoveryCommandCenter } from './billing/RecoveryCommandCenter';

export const COODashboardView: React.FC = () => {
  const {
    workLogs,
    users,
    clients,
    tickets,
    billingRecords,
    payments,
    updateWorkLogApproval,
    updateClientLifecycle,
    setWhatsAppModalOpen,
    setCurrentModule,
    forceTwoWaySync,
    isTwoWaySyncing,
    language
  } = useApp();

  const isUrdu = language === 'ur';
  const todayStr = getLocalDateString();
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [daybookRange, setDaybookRange] = useState<'today' | 'yesterday' | 'this_week' | 'this_month' | 'all' | 'custom'>('all');
  const [selectedExecutiveFilter, setSelectedExecutiveFilter] = useState<string>('ALL');
  const [activeTab, setActiveTab] = useState<'productivity' | 'recovery' | 'approvals' | 'tickets' | 'salaries' | 'analytics'>('productivity');

  const supportTeamNames = useMemo(() => {
    const set = new Set<string>(['Umar Farooq', 'Sumayya', 'Farman', 'Haneef', 'Nishat Fatima', 'Sumayya Medak']);
    users.forEach(u => {
      if (u.name) set.add(u.name.trim());
    });
    return Array.from(set).sort();
  }, [users]);

  const supportExecutives = useMemo(() => {
    const list = users.filter(
      u => u.role === UserRole.SUPPORT_EXECUTIVE || u.role === UserRole.SUPPORT_MANAGER || u.role === UserRole.TECHNICAL_TEAM
    );
    const base = list.length === 0 ? users : list;
    return selectedExecutiveFilter === 'ALL'
      ? base
      : base.filter(u => u.name.toLowerCase().includes(selectedExecutiveFilter.toLowerCase()));
  }, [users, selectedExecutiveFilter]);

  const filteredWorkLogs = useMemo(
    () =>
      workLogs.filter(log => {
        const execName = (log.supportName || log.executiveName || '').toLowerCase();
        const matchExec = selectedExecutiveFilter === 'ALL' || execName.includes(selectedExecutiveFilter.toLowerCase());
        if (!matchExec) return false;
        if (daybookRange === 'all' || !log.date) return true;
        if (daybookRange === 'custom') return log.date === selectedDate;
        if (daybookRange === 'today') return log.date === todayStr;
        const diffDays = Math.floor((new Date(todayStr).getTime() - new Date(log.date).getTime()) / 86400000);
        if (daybookRange === 'yesterday') return diffDays === 1;
        if (daybookRange === 'this_week') return diffDays >= 0 && diffDays <= 7;
        return log.date.slice(0, 7) === todayStr.slice(0, 7);
      }),
    [workLogs, daybookRange, selectedDate, selectedExecutiveFilter, todayStr]
  );

  const executiveProductivity = useMemo(() => {
    const TARGET_MINUTES = 420;
    return supportExecutives.map(exec => {
      const execTokens = exec.name.toLowerCase().split(/\s+/).filter(Boolean);
      const firstToken = execTokens[0] || '';
      const logsToday = filteredWorkLogs.filter(log => {
        const logExec = (log.executiveName || log.supportName || '').toLowerCase().trim();
        return Boolean(
          logExec &&
            (logExec.includes(exec.name.toLowerCase()) ||
              exec.name.toLowerCase().includes(logExec) ||
              (firstToken && logExec.includes(firstToken)))
        );
      });
      const totalMinutes = logsToday.reduce((sum, l) => sum + (l.durationMinutes || 0), 0);
      const percentage = Math.min(100, Math.round((totalMinutes / TARGET_MINUTES) * 100));
      const hours = Math.floor(totalMinutes / 60);
      const mins = totalMinutes % 60;
      const firstLog = [...logsToday].sort((a, b) => (a.time || a.startTime || '').localeCompare(b.time || b.startTime || ''))[0];
      const firstLoginTime = firstLog?.startTime || firstLog?.time || 'No Entry';

      let statusTag: 'On Track' | 'Moderate' | 'Deficient' | 'Inactive' = 'Inactive';
      let statusTagUrdu = 'غیر حاضر';
      let statusColor = 'text-zinc-600 bg-zinc-100 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-400';
      if (totalMinutes >= TARGET_MINUTES) {
        statusTag = 'On Track';
        statusTagUrdu = 'مکمل ہدف';
        statusColor = 'text-emerald-700 bg-emerald-100 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300';
      } else if (totalMinutes >= 240) {
        statusTag = 'Moderate';
        statusTagUrdu = 'مناسب پیش رفت';
        statusColor = 'text-amber-700 bg-amber-100 border-amber-300 dark:bg-amber-950 dark:text-amber-300';
      } else if (totalMinutes > 0) {
        statusTag = 'Deficient';
        statusTagUrdu = 'ناکافی وقت';
        statusColor = 'text-rose-700 bg-rose-100 border-rose-300 dark:bg-rose-950 dark:text-rose-300';
      }

      return {
        executive: exec,
        totalCalls: logsToday.length,
        totalMinutes,
        durationStr: isUrdu ? `${hours} گھنٹے ${mins} منٹ` : `${hours}h ${mins}m`,
        percentage,
        statusTag,
        statusTagUrdu,
        statusColor,
        firstLoginTime,
        isLate: firstLoginTime !== 'No Entry' && firstLoginTime > '10:20',
        unverifiedCount: logsToday.filter(l => isLogPendingProof(l)).length
      };
    });
  }, [supportExecutives, filteredWorkLogs, isUrdu]);

  const teamKpiPercent = useMemo(() => {
    if (executiveProductivity.length === 0) return 0;
    return Math.round(
      executiveProductivity.reduce((s, r) => s + r.percentage, 0) / executiveProductivity.length
    );
  }, [executiveProductivity]);

  const flaggedCount = filteredWorkLogs.filter(
    l => l.approvalStatus === 'Pending' || Boolean(l.flagReason) || isLogPendingProof(l)
  ).length;

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-12 animate-fade-in" dir={isUrdu ? 'rtl' : 'ltr'}>
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-600 text-white">
            <ShieldAlert size={20} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
              {isUrdu ? 'ڈائریکٹر اور سی او او ایگزیکٹو آپریشنز ڈیش بورڈ' : 'Director & COO Executive Summary'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mohammed Khaja Shareef (COO, Techno Evident Pvt Ltd) · Live Lifecycle, Recovery & Audit Control
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedExecutiveFilter}
            onChange={e => setSelectedExecutiveFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
          >
            <option value="ALL">All Support Team</option>
            {supportTeamNames.map(n => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>

          <select
            value={daybookRange}
            onChange={e => setDaybookRange(e.target.value as any)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="this_week">This Week</option>
            <option value="this_month">This Month</option>
            <option value="custom">Custom Date</option>
          </select>

          <input
            type="date"
            value={selectedDate}
            onChange={e => {
              setSelectedDate(e.target.value);
              setDaybookRange('custom');
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
          />

          <button
            type="button"
            onClick={() => exportWorkLogsToCSV(filteredWorkLogs, `COO_WorkLogs_${selectedDate}`)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <Download size={13} /> CSV
          </button>
          <button
            type="button"
            onClick={() => printDailyWorkLogReport(filteredWorkLogs, `COO Operations Report (${daybookRange})`)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <Printer size={13} /> Report
          </button>
          <button
            type="button"
            disabled={isTwoWaySyncing}
            onClick={() => forceTwoWaySync()}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw size={13} className={isTwoWaySyncing ? 'animate-spin' : ''} />
            <span>{isTwoWaySyncing ? 'Syncing...' : 'Force 2-Way Sync'}</span>
          </button>
          <button
            type="button"
            onClick={() => setWhatsAppModalOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <MessageSquare size={13} /> Summary
          </button>
        </div>
      </div>

      {/* Director & COO Executive Summary Strip */}
      <CooExecutiveSummaryStrip
        billingRecords={billingRecords}
        payments={payments}
        clients={clients}
        teamKpiPercent={teamKpiPercent}
        isUrdu={isUrdu}
      />

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4 text-xs font-semibold overflow-x-auto pb-1">
        {[
          { id: 'productivity', label: isUrdu ? '7 گھنٹے نگرانی' : '7-Hour Productivity', icon: Clock },
          { id: 'recovery', label: isUrdu ? 'ریکوری کمانڈ سینٹر' : 'Recovery Command Center', icon: ShieldAlert },
          { id: 'approvals', label: isUrdu ? `آڈٹ قطار (${flaggedCount})` : `Audit Queue (${flaggedCount})`, icon: FileCheck2 },
          { id: 'tickets', label: `Tickets (${tickets.length})`, icon: TicketIcon },
          { id: 'salaries', label: 'Salaries & KPIs', icon: Award },
          { id: 'analytics', label: 'Benchmarks', icon: BarChart3 }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`pb-2.5 px-1 border-b-2 inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'border-purple-600 text-purple-600 dark:text-purple-400'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'productivity' && <CooProductivityTab rows={executiveProductivity} isUrdu={isUrdu} />}

      {activeTab === 'recovery' && (
        <RecoveryCommandCenter
          records={billingRecords}
          isUrdu={isUrdu}
          onOpenPaymentModal={() => setCurrentModule(ModuleId.CLIENT_USAGE_BILLING)}
          onLifecycleSwitch={async (rec, status) => {
            await updateClientLifecycle({
              teId: rec.teId,
              clientId: rec.id,
              clientName: rec.clientName,
              operationsStatus: status,
              phone: rec.clientPhone || rec.operatorPhone,
              softwareUrl: rec.softwareUrl,
              notifyWhatsApp: status === 'Hold / Suspended' || status === 'Active'
            });
          }}
        />
      )}

      {activeTab === 'approvals' && (
        <CooApprovalsTab
          logs={filteredWorkLogs}
          selectedDate={selectedDate}
          isUrdu={isUrdu}
          onUpdateApproval={updateWorkLogApproval}
        />
      )}

      {activeTab === 'tickets' && <CooTicketsTab tickets={tickets} isUrdu={isUrdu} />}

      {activeTab === 'salaries' && <CooSalariesTab executives={supportExecutives} workLogs={workLogs} isUrdu={isUrdu} />}

      {activeTab === 'analytics' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
            <h4 className="font-mono font-semibold text-slate-500 uppercase">Session Duration Profile</h4>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span>Quick Checks (≤ 5 mins)</span>
              <span className="font-mono font-semibold">{workLogs.filter(l => (l.durationMinutes || 0) <= 5).length}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span>Standard Diagnostics (6–30 mins)</span>
              <span className="font-mono font-semibold">{workLogs.filter(l => (l.durationMinutes || 0) > 5 && (l.durationMinutes || 0) <= 30).length}</span>
            </div>
            <div className="flex justify-between py-1">
              <span>Deep Troubleshooting (&gt; 30 mins)</span>
              <span className="font-mono font-semibold">{workLogs.filter(l => (l.durationMinutes || 0) > 30).length}</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
            <h4 className="font-mono font-semibold text-slate-500 uppercase">Software Usage Snapshot</h4>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800 text-emerald-600 dark:text-emerald-400">
              <span>Regular User</span>
              <span className="font-mono font-semibold">{clients.filter(c => c.softwareUsageSnapshot === 'Regular User').length}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800 text-rose-600 dark:text-rose-400">
              <span>Not Using</span>
              <span className="font-mono font-semibold">{clients.filter(c => c.softwareUsageSnapshot === 'Not Using').length}</span>
            </div>
            <div className="flex justify-between py-1 text-indigo-600 dark:text-indigo-400">
              <span>Need Training</span>
              <span className="font-mono font-semibold">{clients.filter(c => c.softwareUsageSnapshot === 'Need Training').length}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
