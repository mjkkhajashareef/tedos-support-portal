/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { AlertTriangle, BellRing, Edit3, ExternalLink, Search, Send } from 'lucide-react';
import type { OverServiceEntry } from '../../../types';
import type { OverServiceFilterTab, OverServiceWorkflowStage } from '../../../types/operations';
import {
  OVER_SERVICE_WORKFLOW_STAGES,
  buildActiveAddonsSummary,
  getEarliestRenewalInfo,
} from '../../../utils/overServiceUtils';

interface OverServiceRegistryTableProps {
  isUrdu: boolean;
  entries: OverServiceEntry[];
  supportTeamNames: string[];
  onLoadEntryForEdit: (entry: OverServiceEntry) => void;
  onUpdateStage: (id: string, stage: OverServiceWorkflowStage) => void;
  onSendRenewalReminder: (entry: OverServiceEntry) => void;
}

const FILTER_TABS: Array<{ id: OverServiceFilterTab; labelEn: string; labelUr: string }> = [
  { id: 'ALL', labelEn: 'All Services', labelUr: 'تمام سروسز' },
  { id: 'PENDING_MANAGER', labelEn: 'Pending Manager Purchase', labelUr: 'مینیجر خریداری زیرِ التواء' },
  { id: 'FREE_WEBSITES', labelEn: 'Free Websites', labelUr: 'مفت ویب سائٹس' },
  { id: 'PAID_WEBSITES', labelEn: 'Paid Websites', labelUr: 'پیڈ ویب سائٹس' },
  { id: 'DLT_SMS', labelEn: 'DLT SMS Clients', labelUr: 'DLT SMS کلائنٹس' },
  { id: 'ADDON_SOFTWARE', labelEn: 'Add-On Software', labelUr: 'ایڈ آن سافٹ ویئر' },
  { id: 'RENEWALS_15_DAYS', labelEn: 'Renewals Due (Next 15 Days)', labelUr: 'آئندہ 15 دن تجدید' },
];

export const OverServiceRegistryTable: React.FC<OverServiceRegistryTableProps> = ({
  isUrdu,
  entries,
  supportTeamNames,
  onLoadEntryForEdit,
  onUpdateStage,
  onSendRenewalReminder,
}) => {
  const [activeTab, setActiveTab] = useState<OverServiceFilterTab>('ALL');
  const [execFilter, setExecFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filtered = useMemo(() => {
    return entries.filter(item => {
      if (execFilter !== 'ALL' && (item.executiveName || '').toLowerCase() !== execFilter.toLowerCase()) {
        return false;
      }

      const renew = getEarliestRenewalInfo(item);
      const isDue15 = renew.severity === 'due_soon' || renew.severity === 'overdue';
      const isPendingMgr =
        item.workflowStage === '3. Pending Manager Purchase' ||
        item.dltConfig?.status === 'Pending Manager Purchase' ||
        item.paymentGatewayConfig?.status === 'Pending Manager Approval' ||
        item.whatsappApiConfig?.status === 'Pending Manager Purchase' ||
        (item.addonSoftwares || []).some(s => s.enabled && s.status === 'Pending Manager Purchase');

      if (activeTab === 'PENDING_MANAGER' && !isPendingMgr) return false;
      if (activeTab === 'FREE_WEBSITES' && !(item.websiteConfig?.enabled && item.websiteConfig.category.includes('Free'))) return false;
      if (activeTab === 'PAID_WEBSITES' && !(item.websiteConfig?.enabled && item.websiteConfig.category.includes('Paid'))) return false;
      if (activeTab === 'DLT_SMS' && !item.dltConfig?.enabled && /not\s*(taken|configured)/i.test(item.dltSms || '')) return false;
      if (activeTab === 'ADDON_SOFTWARE' && !(item.addonSoftwares || []).some(s => s.enabled) && !item.customAddonSoftwareName) return false;
      if (activeTab === 'RENEWALS_15_DAYS' && !isDue15) return false;

      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      const summary = buildActiveAddonsSummary(item).toLowerCase();
      return (
        (item.clientName || '').toLowerCase().includes(q) ||
        (item.teId || '').toLowerCase().includes(q) ||
        (item.executiveName || '').toLowerCase().includes(q) ||
        (item.websiteConfig?.domainName || '').toLowerCase().includes(q) ||
        summary.includes(q)
      );
    });
  }, [entries, activeTab, execFilter, searchQuery]);

  const renewalDueCount = useMemo(
    () =>
      entries.filter(item => {
        const r = getEarliestRenewalInfo(item);
        return r.severity === 'due_soon' || r.severity === 'overdue';
      }).length,
    [entries]
  );

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            {isUrdu ? `کلائنٹ ایڈ آن اور ویب سائٹ رجسٹری (${filtered.length})` : `Client Add-On & Website Registry (${filtered.length})`}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isUrdu
              ? '15 دن کے اندر یا میعاد ختم تجدیدات پیلے/سرخ الرٹ کے ساتھ نمایاں ہیں'
              : `${renewalDueCount} client(s) flagged with renewals due within 15 days or overdue`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={execFilter}
            onChange={e => setExecFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Support Executives</option>
            {supportTeamNames.map(n => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>

          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={isUrdu ? 'ادارہ، TE ID یا ڈومین تلاش کریں...' : 'Search institution, TE ID, domain...'}
              className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
      </div>

      {/* Quick Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {FILTER_TABS.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === tab.id
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {isUrdu ? tab.labelUr : tab.labelEn}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
          {isUrdu ? 'اس فلٹر کے لیے کوئی سروس ریکارڈ نہیں ملا۔' : 'No add-on or website service records match this filter.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3">Institution & Support</th>
                <th className="py-2.5 px-3">Workflow Stage</th>
                <th className="py-2.5 px-3">Active Add-on Services Summary</th>
                <th className="py-2.5 px-3">Website / Domain</th>
                <th className="py-2.5 px-3">Next Renewal Alert</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map(item => {
                const summary = item.activeSummaryBadge || buildActiveAddonsSummary(item);
                const renew = getEarliestRenewalInfo(item);
                const rowTone =
                  renew.severity === 'overdue'
                    ? 'bg-rose-500/5'
                    : renew.severity === 'due_soon'
                    ? 'bg-amber-500/5'
                    : '';

                return (
                  <tr key={item.id} className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 ${rowTone}`}>
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900 dark:text-slate-100">{item.clientName}</div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {item.teId || item.clientId} · {item.executiveName} · {item.date}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <select
                        value={item.workflowStage || '1. Requirement Captured (Support)'}
                        onChange={e => onUpdateStage(item.id, e.target.value as OverServiceWorkflowStage)}
                        className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] font-medium text-slate-800 dark:text-slate-200"
                      >
                        {OVER_SERVICE_WORKFLOW_STAGES.map(st => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </td>

                    <td className="py-3 px-3 max-w-xs">
                      <div className="text-slate-800 dark:text-slate-200 font-medium">{summary}</div>
                      {item.remarks && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">{item.remarks}</div>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      {item.websiteConfig?.enabled && item.websiteConfig.category !== 'None' ? (
                        <div className="space-y-0.5">
                          <div className="font-medium text-slate-800 dark:text-slate-200">
                            {item.websiteConfig.category.includes('Free') ? 'Free' : `₹${Number(item.websiteConfig.websitePrice || 0).toLocaleString()}`} · {item.websiteConfig.pages}
                          </div>
                          {item.websiteConfig.liveWebsiteUrl ? (
                            <a
                              href={item.websiteConfig.liveWebsiteUrl.startsWith('http') ? item.websiteConfig.liveWebsiteUrl : `https://${item.websiteConfig.liveWebsiteUrl}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-mono"
                            >
                              <span>{item.websiteConfig.domainName || item.websiteConfig.liveWebsiteUrl}</span>
                              <ExternalLink size={10} />
                            </a>
                          ) : (
                            <span className="text-[11px] font-mono text-slate-500">{item.websiteConfig.domainName || 'No URL yet'}</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    <td className="py-3 px-3 font-mono tabular-nums">
                      {renew.severity === 'overdue' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 font-semibold text-[11px]">
                          <AlertTriangle size={12} />
                          <span>{isUrdu ? renew.badgeTextUr : renew.badgeTextEn}</span>
                        </span>
                      ) : renew.severity === 'due_soon' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 font-semibold text-[11px]">
                          <BellRing size={12} />
                          <span>{isUrdu ? renew.badgeTextUr : renew.badgeTextEn}</span>
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-600 dark:text-slate-400">
                          {isUrdu ? renew.badgeTextUr : renew.badgeTextEn}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onLoadEntryForEdit(item)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                          title="Edit in Form"
                        >
                          <Edit3 size={12} />
                          <span>{isUrdu ? 'ترمیم' : 'Edit'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSendRenewalReminder(item)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                          title="Send WhatsApp Renewal Reminder"
                        >
                          <Send size={12} />
                          <span>{isUrdu ? 'تجدید میسج' : 'Remind'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
