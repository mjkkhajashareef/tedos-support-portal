/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Code2, Download, Globe, Plus, Rocket } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { OverServiceEntry, UserRole } from '../../types';
import type { OverServiceWorkflowStage } from '../../types/operations';
import { getLocalDateString } from '../../utils/helpers';
import { buildWaMeUrl, sendInteraktMessage } from '../../utils/whatsappUtils';
import { emitSystemToast } from '../common/SystemToastStack';
import {
  OVER_SERVICE_WORKFLOW_STAGES,
  buildActiveAddonsSummary,
  buildBilingualServiceShareMessage,
  createDefaultAddonSoftwares,
  createDefaultDltConfig,
  createDefaultGatewayConfig,
  createDefaultWebsiteConfig,
  createDefaultWhatsappConfig,
  getEarliestRenewalInfo,
} from '../../utils/overServiceUtils';
import { OverServiceGatewayCards } from './overService/OverServiceGatewayCards';
import { OverServiceWebsiteCard } from './overService/OverServiceWebsiteCard';
import { OverServiceAddonSoftwareSection } from './overService/OverServiceAddonSoftwareSection';
import { OverServiceRegistryTable } from './overService/OverServiceRegistryTable';
import { Mission500WebsitesPanel } from './overService/Mission500WebsitesPanel';
import { GasScriptUpdaterPanel } from '../common/GasScriptUpdaterModal';

export const OverServiceView: React.FC<{ id?: string }> = ({ id }) => {
  const { overServices, addOverService, updateOverService, allClients, clients, billingRecords, users, currentUser, language } = useApp();
  const isUrdu = language === 'ur';
  const today = getLocalDateString();
  const sourceClients = allClients && allClients.length > 0 ? allClients : clients;

  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedClientId, setSelectedClientId] = useState<string>(sourceClients[0]?.id || '');
  const [executiveName, setExecutiveName] = useState<string>(currentUser?.name || 'Support Executive');
  const [workflowStage, setWorkflowStage] = useState<OverServiceWorkflowStage>('1. Requirement Captured (Support)');
  const [dltConfig, setDltConfig] = useState(() => createDefaultDltConfig(today));
  const [gatewayConfig, setGatewayConfig] = useState(() => createDefaultGatewayConfig(today));
  const [whatsappConfig, setWhatsappConfig] = useState(() => createDefaultWhatsappConfig(today));
  const [websiteConfig, setWebsiteConfig] = useState(() => createDefaultWebsiteConfig(today, false));
  const [addonSoftwares, setAddonSoftwares] = useState(() => createDefaultAddonSoftwares(today));
  const [customAddonSoftwareName, setCustomAddonSoftwareName] = useState('');
  const [remarks, setRemarks] = useState('');
  const [showGasUpdater, setShowGasUpdater] = useState(false);
  const [hubTab, setHubTab] = useState<'addons' | 'mission500'>('mission500');
  const [lastWaFallback, setLastWaFallback] = useState<{ label: string; url: string } | null>(null);

  const supportTeamNames = useMemo(() => {
    const names = new Set<string>(['Sumayya', 'Haneef', 'Farman', 'Umar Farooq', 'Nishat Fatima', 'Sumayya Medak', 'MMFI']);
    users.filter(u => u.role === UserRole.SUPPORT_EXECUTIVE || u.role === UserRole.SUPPORT_MANAGER).forEach(u => {
      if (u.name) names.add(u.name.trim());
    });
    sourceClients.forEach(c => { if (c.assignedExecutive) names.add(c.assignedExecutive.trim()); });
    return Array.from(names).filter(Boolean);
  }, [users, sourceClients]);

  const activeClient = useMemo(
    () => sourceClients.find(c => c.id === selectedClientId) || sourceClients[0],
    [sourceClients, selectedClientId]
  );

  const matchedBilling = useMemo(
    () => billingRecords.find(b => b.teId === activeClient?.teId || b.clientName === activeClient?.name),
    [billingRecords, activeClient]
  );

  const handleClientSelect = (cid: string) => {
    setSelectedClientId(cid);
    setEditingId(null);
    const found = sourceClients.find(c => c.id === cid);
    if (!found) return;
    if (found.assignedExecutive) setExecutiveName(found.assignedExecutive);

    const existing = overServices.find(
      o => (found.teId && o.teId === found.teId) || o.clientId === found.id || o.clientName === found.name
    );
    if (existing) {
      loadEntryForEdit(existing);
      return;
    }

    const isFreeEligible = /advance|premium/i.test(found.plan || '');
    setWorkflowStage('1. Requirement Captured (Support)');
    setDltConfig(createDefaultDltConfig(today));
    setGatewayConfig(createDefaultGatewayConfig(today));
    setWhatsappConfig({ ...createDefaultWhatsappConfig(today), wabaNumber: found.phone || '' });
    setWebsiteConfig(createDefaultWebsiteConfig(today, isFreeEligible));
    setAddonSoftwares(createDefaultAddonSoftwares(today));
    setCustomAddonSoftwareName('');
    setRemarks('');
  };

  const loadEntryForEdit = (entry: OverServiceEntry) => {
    setEditingId(entry.id);
    if (entry.clientId) setSelectedClientId(entry.clientId);
    if (entry.executiveName) setExecutiveName(entry.executiveName);
    setWorkflowStage(entry.workflowStage || '1. Requirement Captured (Support)');
    setDltConfig(entry.dltConfig || createDefaultDltConfig(today));
    setGatewayConfig(entry.paymentGatewayConfig || createDefaultGatewayConfig(today));
    setWhatsappConfig(entry.whatsappApiConfig || createDefaultWhatsappConfig(today));
    setWebsiteConfig(entry.websiteConfig || createDefaultWebsiteConfig(today, false));
    setAddonSoftwares(
      entry.addonSoftwares && entry.addonSoftwares.length > 0 ? entry.addonSoftwares : createDefaultAddonSoftwares(today)
    );
    setCustomAddonSoftwareName(entry.customAddonSoftwareName || '');
    setRemarks(entry.remarks || '');
  };

  const draftSummary = useMemo(
    () => buildActiveAddonsSummary({ dltConfig, paymentGatewayConfig: gatewayConfig, whatsappApiConfig: whatsappConfig, websiteConfig, addonSoftwares, customAddonSoftwareName }),
    [dltConfig, gatewayConfig, whatsappConfig, websiteConfig, addonSoftwares, customAddonSoftwareName]
  );

  const dispatchWhatsApp = async (
    kind: 'dlt' | 'gateway' | 'whatsapp' | 'website' | 'addon_software' | 'renewal_reminder',
    targetEntry?: Partial<OverServiceEntry>
  ) => {
    const entryObj: Partial<OverServiceEntry> = targetEntry || {
      clientName: activeClient?.name || 'Enterprise Client',
      clientPhone: activeClient?.phone || matchedBilling?.clientPhone,
      dltConfig,
      paymentGatewayConfig: gatewayConfig,
      whatsappApiConfig: whatsappConfig,
      websiteConfig,
      addonSoftwares,
      customAddonSoftwareName,
    };
    const msg = buildBilingualServiceShareMessage(kind, entryObj, isUrdu);
    const phone = entryObj.clientPhone || activeClient?.phone || matchedBilling?.clientPhone || '';
    try { await navigator.clipboard.writeText(msg); } catch {}
    const res = await sendInteraktMessage({
      phoneNumber: phone,
      message: msg,
      clientName: entryObj.clientName,
    });
    const fallbackUrl = res.fallbackUrl || buildWaMeUrl(phone, msg);
    setLastWaFallback({ label: `${entryObj.clientName || 'Client'} (${kind.replace('_', ' ')})`, url: fallbackUrl });
    emitSystemToast({
      title: res.success && !res.simulated ? 'Sent via Interakt WABA' : 'Message Copied & Link Ready',
      message: res.success && !res.simulated ? `Dispatched to ${entryObj.clientName}` : 'Use the Open WhatsApp link bar below if needed.',
      type: res.success && !res.simulated ? 'success' : 'info',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clientName = activeClient?.name || activeClient?.company || 'Enterprise Client';
    const teId = activeClient?.teId || matchedBilling?.teId || activeClient?.id || '';
    const renew = getEarliestRenewalInfo({ dltConfig, paymentGatewayConfig: gatewayConfig, whatsappApiConfig: whatsappConfig, websiteConfig, addonSoftwares });
    const autoStage: OverServiceWorkflowStage =
      (renew.severity === 'overdue' || renew.severity === 'due_soon') && workflowStage === '4. Active & Live'
        ? '5. Renewal Due / Expired'
        : workflowStage;

    const payload: Omit<OverServiceEntry, 'id'> = {
      clientId: selectedClientId || `CLI-${Date.now()}`,
      teId,
      clientName,
      clientPhone: activeClient?.phone || matchedBilling?.clientPhone || '',
      billingModel: matchedBilling?.billingModel || activeClient?.billingModel || 'Plan Based',
      date: today,
      executiveName: executiveName || currentUser?.name || 'Support Executive',
      workflowStage: autoStage,
      dltSms: dltConfig.enabled ? `${dltConfig.smsPlanCredits} · ${dltConfig.status}` : 'Not Taken',
      dltEntityId: dltConfig.entityId || dltConfig.senderHeader,
      dltConfig,
      paymentGateway: gatewayConfig.enabled ? `${gatewayConfig.provider} · ${gatewayConfig.status}` : 'Not Taken',
      paymentMerchantId: gatewayConfig.merchantId,
      paymentGatewayConfig: gatewayConfig,
      whatsappApi: whatsappConfig.enabled ? `${whatsappConfig.provider} · ${whatsappConfig.status}` : 'Not Taken',
      whatsappWabaNumber: whatsappConfig.wabaNumber,
      whatsappApiConfig: whatsappConfig,
      websiteConfig,
      addonSoftwares,
      customAddonSoftwareName: customAddonSoftwareName.trim(),
      activeSummaryBadge: draftSummary,
      overServiceDetails: draftSummary,
      status: autoStage === '4. Active & Live' ? 'Completed' : autoStage === '3. Pending Manager Purchase' ? 'In Progress' : 'Pending',
      remarks: remarks.trim(),
    };

    if (editingId) {
      updateOverService(editingId, payload);
      setEditingId(null);
    } else {
      addOverService(payload);
    }
  };

  const handleExportCSV = () => {
    const headers = ['TE ID', 'Institution', 'Executive', 'Workflow Stage', 'Active Add-on Services', 'Website Type', 'Website URL', 'Next Renewal', 'Remarks'];
    const rows = overServices.map(o => {
      const r = getEarliestRenewalInfo(o);
      return [
        o.teId || o.clientId, o.clientName, o.executiveName, o.workflowStage || o.status,
        o.activeSummaryBadge || buildActiveAddonsSummary(o),
        o.websiteConfig?.category || 'None', o.websiteConfig?.liveWebsiteUrl || '', r.earliestDate || '-', o.remarks || '',
      ].map(v => `"${String(v).replace(/"/g, '""')}"`);
    });
    const blob = new Blob([[headers.join(','), ...rows.map(r => r.join(','))].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TEDOS_Addon_Web_Services_${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div id={id || 'over-service-view'} className="space-y-6 max-w-7xl mx-auto pb-12 animate-slide-up" dir={isUrdu ? 'rtl' : 'ltr'}>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-600 text-white shrink-0"><Rocket size={22} /></div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
              {isUrdu ? 'ایڈ آن سروسز، ویب سائٹ اور تجدید مینجمنٹ حب' : 'Add-On Services, Website & Renewal Management Hub'}
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {isUrdu
                ? 'DLT SMS · Payment Gateway · WhatsApp API · Website/Domain/Hosting · Add-On Software (Payroll / Roznamcha Hifz) · Add-on & Web Services شیٹ سنک'
                : 'DLT SMS · Payment Gateway · WhatsApp API · Website/Domain/Hosting · Payroll & Roznamcha Hifz Add-Ons · Auto-synced to Google Sheets'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowGasUpdater(v => !v)}
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Code2 size={14} className="text-indigo-600 dark:text-indigo-400" />
            <span>{isUrdu ? 'گوگل شیٹ اسکرپٹ اپ ڈیٹ' : 'Apps Script Update'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={14} />
            <span>{isUrdu ? 'ایکسپورٹ CSV' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {showGasUpdater && <GasScriptUpdaterPanel isUrdu={isUrdu} defaultTarget={hubTab === 'mission500' ? 'mission500' : 'billing'} onClose={() => setShowGasUpdater(false)} />}

      {/* Hub Sub-Navigation: Mission 500 Websites & Renewals vs Add-On Services */}
      <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setHubTab('mission500')}
          className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
            hubTab === 'mission500'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Globe size={14} />
          <span>{isUrdu ? 'مشن 500 ویب سائٹس اور تجدید (Master Control)' : 'Mission 500 Websites & Renewals'}</span>
        </button>
        <button
          type="button"
          onClick={() => setHubTab('addons')}
          className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
            hubTab === 'addons'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Rocket size={14} />
          <span>{isUrdu ? 'ایڈ آن سروسز (DLT · PG · WhatsApp · Software)' : 'Add-On Services & Custom Web Hub'}</span>
        </button>
      </div>

      {hubTab === 'mission500' ? (
        <Mission500WebsitesPanel
          isUrdu={isUrdu}
          currentUserName={currentUser?.name || 'Support Executive'}
          onOpenBridgeScript={() => setShowGasUpdater(true)}
        />
      ) : (
        <>
          {lastWaFallback && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                <CheckCircle2 size={15} />
                WhatsApp draft copied for {lastWaFallback.label}.
              </span>
              <a
                href={lastWaFallback.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                Open WhatsApp Chat
              </a>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
        {/* Workflow Stage & Client Selection */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isUrdu ? 'ادارہ / کلائنٹ منتخب کریں *' : 'Select Client Institution *'}
              </label>
              <select
                value={selectedClientId}
                onChange={e => handleClientSelect(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-semibold"
              >
                {sourceClients.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.teId || c.id}) — {c.plan || 'Standard'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isUrdu ? 'تفویض سپورٹ ایگزیکٹو' : 'Assigned Support Executive'}
              </label>
              <select
                value={executiveName}
                onChange={e => setExecutiveName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-semibold"
              >
                {supportTeamNames.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isUrdu ? 'مین شیٹ سمری اسٹرنگ (خودکار)' : 'Main Sheet "Active Add-on Services" Summary'}
              </label>
              <div className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-indigo-700 dark:text-indigo-300 truncate" title={draftSummary}>
                {draftSummary}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              {isUrdu ? 'ورک فلو مرحلہ (Support → Manager Purchase → Live)' : 'Workflow Stage Tracker (Support → Manager Purchase → Live)'}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              {OVER_SERVICE_WORKFLOW_STAGES.map(stage => (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setWorkflowStage(stage)}
                  className={`px-3 py-2 rounded-lg text-[11px] font-semibold border text-left cursor-pointer transition-colors ${
                    workflowStage === stage
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {stage}
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <OverServiceGatewayCards
            isUrdu={isUrdu}
            dltConfig={dltConfig}
            setDltConfig={setDltConfig}
            gatewayConfig={gatewayConfig}
            setGatewayConfig={setGatewayConfig}
            whatsappConfig={whatsappConfig}
            setWhatsappConfig={setWhatsappConfig}
            onShareServiceWhatsApp={kind => dispatchWhatsApp(kind)}
          />
          <OverServiceWebsiteCard
            isUrdu={isUrdu}
            websiteConfig={websiteConfig}
            setWebsiteConfig={setWebsiteConfig}
            onShareWebsiteWhatsApp={() => dispatchWhatsApp('website')}
          />
        </div>

        <OverServiceAddonSoftwareSection
          isUrdu={isUrdu}
          addonSoftwares={addonSoftwares}
          setAddonSoftwares={setAddonSoftwares}
          customAddonSoftwareName={customAddonSoftwareName}
          setCustomAddonSoftwareName={setCustomAddonSoftwareName}
          onShareAddonWhatsApp={() => dispatchWhatsApp('addon_software')}
        />

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {isUrdu ? 'مینیجر / سی او او آڈٹ ریمارکس' : 'Manager Remarks & Provisioning Notes'}
            </label>
            <input
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              placeholder="Purchase approval ref, domain registrar login location, or add-on deployment notes..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus size={15} />
            <span>
              {editingId
                ? (isUrdu ? 'اپ ڈیٹ کریں اور گوگل شیٹ سنک کریں' : 'Update & Sync Add-On Services')
                : (isUrdu ? 'محفوظ کریں اور Add-on & Web Services سنک کریں' : 'Save & Sync to Add-on & Web Services')}
            </span>
          </button>
        </section>
      </form>

          <OverServiceRegistryTable
            isUrdu={isUrdu}
            entries={overServices}
            supportTeamNames={supportTeamNames}
            onLoadEntryForEdit={loadEntryForEdit}
            onUpdateStage={(entryId, stage) => updateOverService(entryId, { workflowStage: stage })}
            onSendRenewalReminder={entry => dispatchWhatsApp('renewal_reminder', entry)}
          />
        </>
      )}
    </div>
  );
};
