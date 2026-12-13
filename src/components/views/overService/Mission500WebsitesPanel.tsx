/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  ExternalLink,
  Globe,
  MessageSquare,
  Receipt,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { Mission500Project } from '../../../types';
import {
  buildMission500RenewalWhatsAppMessage,
  buildSafeWebsiteHref,
  evaluateMission500Renewal,
} from '../../../utils/mission500RenewalEngine';
import { buildWaMeUrl, sendInteraktMessage } from '../../../utils/whatsappUtils';
import { emitSystemToast } from '../../common/SystemToastStack';
import { Mission500RenewalReceiptModal } from './Mission500RenewalReceiptModal';

interface Mission500WebsitesPanelProps {
  isUrdu: boolean;
  currentUserName: string;
  onOpenBridgeScript: () => void;
}

type FilterBucket = 'active' | 'overdue' | 'due_soon' | 'year1_free' | 'year2_paid' | 'excluded';

export const Mission500WebsitesPanel: React.FC<Mission500WebsitesPanelProps> = ({
  isUrdu,
  currentUserName,
  onOpenBridgeScript,
}) => {
  const [projects, setProjects] = useState<Mission500Project[]>([]);
  const [sheetUrlConfigured, setSheetUrlConfigured] = useState(false);
  const [connectedToSheet, setConnectedToSheet] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBucket, setFilterBucket] = useState<FilterBucket>('active');
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [waFallback, setWaFallback] = useState<{ label: string; url: string } | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<{
    project: Mission500Project;
    evaluation: ReturnType<typeof evaluateMission500Renewal>;
  } | null>(null);

  const loadProjects = async (refresh = false) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/mission500/projects${refresh ? '?refresh=true' : ''}`);
      const data = await res.json();
      if (data?.success) {
        setProjects(Array.isArray(data.projects) ? data.projects : []);
        setSheetUrlConfigured(Boolean(data.sheetUrlConfigured));
        setConnectedToSheet(Boolean(data.connectedToSheet));
        if (data.lastSyncedAt) setLastSyncedAt(data.lastSyncedAt);
      }
    } catch {
      emitSystemToast({
        title: 'Load Error',
        message: 'Unable to fetch Mission 500 website projects.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects(false);
  }, []);

  const handleSyncSheet = async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/mission500/sync', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        emitSystemToast({
          title: isUrdu ? 'مشن 500 شیٹ کنکشن درکار' : 'Mission 500 Sheet Sync Notice',
          message: data?.error || 'Deploy Mission500Bridge.gs and configure VITE_GAS_MISSION500_URL.',
          type: 'warning',
        });
        return;
      }
      setProjects(Array.isArray(data.projects) ? data.projects : []);
      setSheetUrlConfigured(true);
      setConnectedToSheet(true);
      setLastSyncedAt(data.lastSyncedAt || new Date().toLocaleString());
      emitSystemToast({
        title: isUrdu ? 'مشن 500 شیٹ سنک مکمل' : 'CRM Mission 500 Sheet Synced',
        message: `Loaded ${data.count} projects (${data.excludedCount} refunded/cancelled excluded from renewals).`,
        type: 'success',
      });
    } catch (err: any) {
      emitSystemToast({ title: 'Sync Error', message: err?.message || 'Network error', type: 'error' });
    } finally {
      setSyncing(false);
    }
  };

  const evaluated = useMemo(
    () => projects.map((project) => ({ project, evaluation: evaluateMission500Renewal(project) })),
    [projects]
  );

  const stats = useMemo(() => {
    const active = evaluated.filter((e) => !e.evaluation.isExcluded);
    return {
      activeCount: active.length,
      year1Free: active.filter((e) => e.evaluation.isYearOneFree && e.evaluation.severity !== 'overdue').length,
      year2Paid: active.filter((e) => !e.evaluation.isYearOneFree).length,
      dueSoon: active.filter((e) => e.evaluation.severity === 'due_soon').length,
      overdue: active.filter((e) => e.evaluation.severity === 'overdue').length,
      excluded: evaluated.filter((e) => e.evaluation.isExcluded).length,
    };
  }, [evaluated]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return evaluated.filter(({ project, evaluation }) => {
      if (filterBucket === 'excluded') {
        if (!evaluation.isExcluded) return false;
      } else {
        if (evaluation.isExcluded) return false;
        if (filterBucket === 'overdue' && evaluation.severity !== 'overdue') return false;
        if (filterBucket === 'due_soon' && evaluation.severity !== 'due_soon') return false;
        if (filterBucket === 'year1_free' && !evaluation.isYearOneFree) return false;
        if (filterBucket === 'year2_paid' && evaluation.isYearOneFree) return false;
      }
      if (!q) return true;
      return [
        project.projectId,
        project.leadId,
        project.mouReference,
        project.institutionName,
        project.institutionNameUr,
        project.contactPerson,
        project.domainName,
        project.city,
        project.executive,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [evaluated, filterBucket, searchTerm]);

  const handleSendRenewalReminder = async (
    project: Mission500Project,
    evaluation: ReturnType<typeof evaluateMission500Renewal>
  ) => {
    const msg = buildMission500RenewalWhatsAppMessage(project, evaluation, isUrdu);
    try { await navigator.clipboard.writeText(msg); } catch {}
    const waHref = buildWaMeUrl(project.phone, msg);

    if (!project.phone) {
      setWaFallback({ label: project.institutionName, url: waHref });
      emitSystemToast({
        title: 'Reminder Copied (No Phone)',
        message: `${project.institutionName}: renewal notice copied to clipboard.`,
        type: 'info',
      });
      return;
    }

    setSendingId(project.id);
    try {
      const res = await sendInteraktMessage({
        phoneNumber: project.phone,
        message: msg,
        clientName: project.institutionName,
        templateKey: 'payment_reminder_5th_8th',
        templateValues: [
          project.institutionName,
          `₹${evaluation.annualRenewalFee || 800}`,
          evaluation.computedNextHostingRenewalDate || 'Renewal Due',
        ],
      });
      setWaFallback({ label: project.institutionName, url: res.fallbackUrl || waHref });
      emitSystemToast({
        title: res.success && !res.simulated ? 'Interakt Renewal Reminder Sent' : 'Reminder Copied & WhatsApp Ready',
        message: res.success && !res.simulated
          ? `Sent ₹${evaluation.annualRenewalFee || 800} renewal reminder to ${project.institutionName}`
          : 'Interakt fallback ready — click Open WhatsApp below.',
        type: res.success && !res.simulated ? 'success' : 'info',
      });
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-600 text-white shrink-0">
            <Globe size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {isUrdu ? 'مشن 500 ویب سائٹس اور سالانہ ہوسٹنگ تجدید (₹800/سال)' : 'Mission 500 Websites & Annual Renewal Control'}
              </h2>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                connectedToSheet
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : sheetUrlConfigured
                  ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                  : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
              }`}>
                {connectedToSheet ? 'LIVE SHEET SYNCED' : sheetUrlConfigured ? 'SHEET URL READY' : 'BRIDGE SETUP NEEDED'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              CRM Mission 500 — Master Control (`Projects_Pipeline`, `Closed_Deals_Ledger`, `MOUs_Registry`) · Year 1 Free (₹0) · Year 2+ ₹800/yr
              {lastSyncedAt ? ` · Last Sync: ${lastSyncedAt}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenBridgeScript}
            className="px-3 py-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-indigo-500/20"
          >
            <Code2 size={14} />
            <span>Mission500Bridge.gs</span>
          </button>
          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncSheet}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
            <span>{syncing ? 'Syncing Sheet...' : isUrdu ? 'مشن 500 شیٹ سنک کریں' : 'Sync Mission 500 Sheet'}</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
        {[
          ['Active Live', stats.activeCount, 'text-slate-900 dark:text-white'],
          ['🟢 Year 1 Free (₹0)', stats.year1Free, 'text-emerald-600 dark:text-emerald-400'],
          ['Year 2+ (₹800/yr)', stats.year2Paid, 'text-sky-600 dark:text-sky-400'],
          ['🟡 Due ≤30 Days', stats.dueSoon, 'text-amber-600 dark:text-amber-400'],
          ['🔴 Overdue (₹800)', stats.overdue, 'text-rose-600 dark:text-rose-400'],
          ['Excluded (Refunded)', stats.excluded, 'text-slate-500'],
        ].map(([label, val, cls]) => (
          <div key={String(label)} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{label}</div>
            <div className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${cls}`}>{val}</div>
          </div>
        ))}
      </div>

      {waFallback && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-emerald-900 dark:text-emerald-200 inline-flex items-center gap-1.5">
            <CheckCircle2 size={14} />
            Renewal reminder copied for {waFallback.label}.
          </span>
          <a href={waFallback.url} target="_blank" rel="noopener noreferrer" className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold">
            Open WhatsApp Chat
          </a>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {([
            ['active', `Active (${stats.activeCount})`],
            ['overdue', `🔴 Overdue (${stats.overdue})`],
            ['due_soon', `🟡 Due ≤30d (${stats.dueSoon})`],
            ['year1_free', `🟢 Year 1 Free (${stats.year1Free})`],
            ['year2_paid', `Year 2+ ₹800 (${stats.year2Paid})`],
            ['excluded', `Excluded (${stats.excluded})`],
          ] as Array<[FilterBucket, string]>).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterBucket(key)}
              className={`px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer ${
                filterBucket === key
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search Project ID, MOU, Domain, Institution..."
            className="pl-8 pr-3 py-1.5 rounded-lg text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 w-full md:w-72"
          />
        </div>
      </div>

      {/* Websites & Renewal Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-500">Loading Mission 500 websites...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <ShieldAlert size={28} className="mx-auto text-slate-400" />
            <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
              {projects.length === 0
                ? 'No Mission 500 Projects Synced Yet'
                : 'No Websites Match This Filter'}
            </div>
            <p className="text-xs text-slate-500 max-w-lg mx-auto">
              {projects.length === 0
                ? 'Deploy Mission500Bridge.gs on your CRM Mission 500 — Master Control Google Sheet, set VITE_GAS_MISSION500_URL in Secrets/Env, and click "Sync Mission 500 Sheet" to pull Projects_Pipeline, Closed_Deals_Ledger, and MOUs_Registry automatically.'
                : 'Try switching filter tabs or clearing your search query.'}
            </p>
            {projects.length === 0 && (
              <button
                type="button"
                onClick={onOpenBridgeScript}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Code2 size={14} />
                <span>Open Mission500Bridge.gs Setup Script</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left rtl:text-right border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Institution, MOU &amp; ID</th>
                  <th className="py-3 px-4">Domain &amp; Plan</th>
                  <th className="py-3 px-4">Launch &amp; Renewal Dates</th>
                  <th className="py-3 px-4">Hosting Policy Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filtered.map(({ project, evaluation }) => {
                  const safeUrl = buildSafeWebsiteHref(project.domainName);
                  return (
                    <tr key={project.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">{project.institutionName}</div>
                        {project.institutionNameUr && (
                          <div className="text-[11px] text-slate-600 dark:text-slate-300 font-urdu" dir="rtl">
                            {project.institutionNameUr}
                            {project.authorizedPersonUr ? ` · ${project.authorizedPersonUr}` : ''}
                          </div>
                        )}
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                          {project.projectId}
                          {project.mouReference ? ` · ${project.mouReference}` : ''}
                          {project.city ? ` · ${project.city}` : ''}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {safeUrl ? (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                          >
                            <span>{project.domainName}</span>
                            <ExternalLink size={11} />
                          </a>
                        ) : (
                          <span className="font-mono text-slate-500">{project.domainName || 'Domain Pending'}</span>
                        )}
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {project.packagePlan} · Exec: {project.executive || 'Team'}
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px] space-y-0.5">
                        <div>Launch: <span className="text-slate-700 dark:text-slate-200">{project.launchDate || '—'}</span></div>
                        <div>Domain: <span className="text-slate-700 dark:text-slate-200">{evaluation.computedDomainRenewalDate || '—'}</span></div>
                        <div>Hosting: <strong className="text-slate-900 dark:text-white">{evaluation.computedNextHostingRenewalDate || '—'}</strong></div>
                      </td>

                      <td className="py-3 px-4">
                        <span className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${evaluation.badgeClass}`}>
                          {isUrdu ? evaluation.badgeUr : evaluation.badgeEn}
                        </span>
                        {project.hostingRenewalStatus && (
                          <div className="text-[10px] text-slate-500 mt-1">{project.hostingRenewalStatus}</div>
                        )}
                        {project.paymentStatus && (
                          <div className="text-[10px] text-slate-400">
                            Deal: ₹{(project.dealValue || project.packageFee || 0).toLocaleString()} · {project.paymentStatus}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        {!evaluation.isExcluded ? (
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <button
                              type="button"
                              disabled={sendingId === project.id}
                              onClick={() => handleSendRenewalReminder(project, evaluation)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                            >
                              <MessageSquare size={12} />
                              <span>{sendingId === project.id ? '...' : isUrdu ? 'یاددہانی' : 'Send Renewal Reminder'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setReceiptTarget({ project, evaluation })}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                            >
                              <Receipt size={12} />
                              <span>{isUrdu ? '₹800 رسید' : 'Record ₹800 Receipt'}</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 float-right">{evaluation.exclusionReason}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Mission500RenewalReceiptModal
        project={receiptTarget?.project || null}
        evaluation={receiptTarget?.evaluation || null}
        isUrdu={isUrdu}
        recordedBy={currentUserName}
        onClose={() => setReceiptTarget(null)}
        onSuccess={() => loadProjects(false)}
      />
    </div>
  );
};
