/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ModuleId } from '../../types';
import { MaterialCard } from '../common/MaterialCard';
import { ClientInteractionTimelinePanel } from './clients/ClientInteractionTimelinePanel';
import { emitSystemToast } from '../common/SystemToastStack';
import { detectClientBrand, sendInteraktMessage, buildWaMeUrl } from '../../utils/whatsappUtils';
import { canEditClientConfiguration } from '../../utils/rbac';
import {
  ArrowLeft,
  Phone,
  Mail,
  ShieldCheck,
  ClipboardList,
  MessageSquareCode,
  Clock,
  ExternalLink,
  ChevronRight,
  Database,
  Lock
} from 'lucide-react';

interface ClientWorkspaceViewProps {
  id?: string;
}

export const ClientWorkspaceView: React.FC<ClientWorkspaceViewProps> = ({ id }) => {
  const {
    selectedClientId,
    setSelectedClientId,
    setCurrentModule,
    clients,
    workLogs,
    billingRecords,
    currentUser,
    language
  } = useApp();

  const isUrdu = language === 'ur';
  const [activeTab, setActiveTab] = useState<'logs' | 'profile' | 'training' | 'whatsapp'>('logs');
  const [sendingKey, setSendingKey] = useState<string | null>(null);
  const [lastWaFallback, setLastWaFallback] = useState<string | null>(null);

  const client = clients.find(c => c.id === selectedClientId) || clients[0];

  const matchingBilling = useMemo(
    () =>
      client
        ? billingRecords.find(
            b =>
              (client.teId && b.teId.toLowerCase() === client.teId.toLowerCase()) ||
              b.clientName.toLowerCase() === (client.company || client.name).toLowerCase()
          )
        : undefined,
    [billingRecords, client]
  );

  if (!client) {
    return (
      <div className="text-center py-12 max-w-md mx-auto">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {isUrdu ? 'فی الوقت کوئی کلائنٹ منتخب نہیں ہے۔ پہلے کلائنٹس ڈائریکٹری میں جائیں۔' : 'No client selected. Open Clients Directory first.'}
        </p>
        <button
          onClick={() => setCurrentModule(ModuleId.CLIENTS)}
          className="mt-4 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
        >
          {isUrdu ? 'کلائنٹس ڈائریکٹری کھولیں' : 'Open Clients Directory'}
        </button>
      </div>
    );
  }

  const clientLogs = workLogs.filter(log => log.clientId === client.id || (client.teId && log.teId === client.teId));
  const trainingStage = matchingBilling?.trainingStage || client.trainingStage || 'In Progress';
  const canEditCoreConfig = canEditClientConfiguration(
    currentUser?.role,
    trainingStage,
    matchingBilling?.softwareUsage || client.softwareUsageSnapshot || client.operationsStatus
  );

  const handleBackToClients = () => {
    setSelectedClientId(null);
    setCurrentModule(ModuleId.CLIENTS);
  };

  const handleWhatsAppTrigger = async (key: string, messageText: string) => {
    const phone = String(client.clientContact || client.phone || '');
    if (!phone) {
      emitSystemToast({
        title: isUrdu ? 'موبائل نمبر موجود نہیں' : 'No Mobile Number',
        message: 'Add a 10-digit WhatsApp mobile number for this institution first.',
        type: 'warning'
      });
      return;
    }
    setSendingKey(key);
    try {
      const res = await sendInteraktMessage({
        phoneNumber: phone,
        message: messageText,
        clientName: client.name || client.company,
        clientBrand: detectClientBrand(client)
      });
      if (res.fallbackUrl) setLastWaFallback(res.fallbackUrl);
      emitSystemToast({
        title: res.channel === 'INTERAKT_CENTRAL_WABA' ? 'WhatsApp Sent via Interakt' : 'WhatsApp Draft Ready',
        message: res.message || `Prepared alert for ${client.company || client.name}`,
        type: res.channel === 'INTERAKT_CENTRAL_WABA' ? 'success' : 'info'
      });
    } finally {
      setSendingKey(null);
    }
  };

  const tabs = [
    { id: 'logs', labelEn: 'Interaction Timeline', labelUr: 'رابطہ ٹائم لائن', icon: Clock },
    { id: 'profile', labelEn: 'License & Snapshot', labelUr: 'لائسنس اور تفصیلات', icon: ShieldCheck },
    { id: 'training', labelEn: 'Training Checklists', labelUr: 'ٹریننگ چیک لسٹ', icon: ClipboardList },
    { id: 'whatsapp', labelEn: 'WhatsApp Automation', labelUr: 'واٹس ایپ آٹومیشن', icon: MessageSquareCode }
  ] as const;

  const portalUrl = client.url || client.softwareUrl || matchingBilling?.softwareUrl || '';

  return (
    <div id={id} className="space-y-5 max-w-5xl mx-auto animate-slide-up" dir={isUrdu ? 'rtl' : 'ltr'}>
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          onClick={handleBackToClients}
          className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
        >
          <ArrowLeft size={16} className="rtl:rotate-180" />
          <span>{isUrdu ? 'کلائنٹس کی فہرست پر واپس جائیں' : 'Back to Clients'}</span>
        </button>
        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400 flex-wrap">
          <Database size={12} />
          <span>{client.teId || client.id} · Training: {trainingStage}</span>
          {!canEditCoreConfig && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30 font-semibold">
              <Lock size={11} />
              {isUrdu ? 'صرف مطالعہ (ٹریننگ مکمل)' : 'Read-Only (Post-Training Lock)'}
            </span>
          )}
        </div>
      </div>

      <MaterialCard variant="elevated" className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white font-bold text-lg flex items-center justify-center shrink-0">
              {(client.company || client.name).charAt(0)}
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {client.company || client.name}
                </h3>
                <span className="text-xs font-mono px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                  {matchingBilling?.operationsStatus || client.status}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {client.name} · {client.assignedExecutive} · {client.department || 'TaleemPro'}
              </p>
              <div className="flex items-center gap-3 flex-wrap text-xs">
                {portalUrl && (
                  <a
                    href={portalUrl.startsWith('http') ? portalUrl : `https://${portalUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                  >
                    <ExternalLink size={12} />
                    <span>{portalUrl}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setCurrentModule(ModuleId.TICKETS)}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-xs cursor-pointer"
                >
                  {isUrdu ? 'ٹکٹ بنائیں' : 'Raise Ticket'}
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-5 shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">
                {isUrdu ? 'صحت اسکور' : 'Health Index'}
              </div>
              <div className="text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {client.healthStatus}%
              </div>
            </div>
            <div className="w-px h-9 bg-slate-200 dark:bg-slate-800" />
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">
                {isUrdu ? 'ماڈل' : 'Billing Model'}
              </div>
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-1">
                {matchingBilling?.billingModel || client.billingModel || 'Plan Based'}
              </div>
            </div>
          </div>
        </div>
      </MaterialCard>

      <div className="flex items-center border-b border-slate-200 dark:border-slate-800 gap-1 overflow-x-auto pb-1">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 py-2.5 px-4 text-xs font-semibold whitespace-nowrap border-b-2 cursor-pointer transition-colors ${
                isActive
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon size={14} />
              <span>{isUrdu ? tab.labelUr : tab.labelEn}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'logs' && (
        <ClientInteractionTimelinePanel
          client={client}
          clientLogs={clientLogs}
          trainingStage={trainingStage}
          isUrdu={isUrdu}
        />
      )}

      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <MaterialCard variant="outlined" className="p-4 space-y-3 border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 uppercase block">
              {isUrdu ? 'تکنیکی کنفیگریشن' : 'Technical Configuration'}
            </span>
            <div className="space-y-2.5 text-xs text-slate-800 dark:text-slate-200">
              <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-slate-500 dark:text-slate-400">Plan / Tier</span>
                <span className="font-semibold">{matchingBilling?.plan || client.softwareDetails.licenseType}</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-slate-500 dark:text-slate-400">Next Renewal</span>
                <span className="font-mono tabular-nums font-semibold">{matchingBilling?.nextRenewalDate || client.softwareDetails.expiryDate}</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-slate-500 dark:text-slate-400">Assigned Support</span>
                <span className="font-semibold">{client.assignedExecutive}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Latest Summary</span>
                <span className="font-medium text-right max-w-[60%] truncate">{client.specialManagerRemark || client.noteSaad || 'Standard SLA'}</span>
              </div>
            </div>
          </MaterialCard>

          <MaterialCard variant="outlined" className="p-4 space-y-3 border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 uppercase block">
              {isUrdu ? 'رابطے کے ذرائع' : 'Direct Contact Outlets'}
            </span>
            <div className="space-y-2">
              <a
                href={`tel:${client.phone || client.clientContact || ''}`}
                className="w-full flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium"
              >
                <span className="flex items-center gap-2"><Phone size={14} className="text-indigo-600" /> {client.phone || client.clientContact || 'N/A'}</span>
                <ChevronRight size={14} className="text-slate-400 rtl:rotate-180" />
              </a>
              <a
                href={`mailto:${client.email || 'support@technoevident.com'}`}
                className="w-full flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium"
              >
                <span className="flex items-center gap-2"><Mail size={14} className="text-indigo-600" /> {client.email || 'support@technoevident.com'}</span>
                <ChevronRight size={14} className="text-slate-400 rtl:rotate-180" />
              </a>
            </div>
          </MaterialCard>
        </div>
      )}

      {activeTab === 'training' && (
        <MaterialCard variant="outlined" className="p-4 space-y-3 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {isUrdu ? 'آپریشنل ٹریننگ چیک لسٹ' : 'Operational Onboarding & Training Checklist'}
            </span>
            <span className="text-xs font-mono text-indigo-600 dark:text-indigo-400">Stage: {trainingStage}</span>
          </div>
          {[
            { titleEn: 'Institution portal provisioning & custom URL mapping', titleUr: 'ادارہ پورٹل اور کسٹم یو آر ایل سیٹ اپ', done: true },
            { titleEn: 'Fees, Admission & Attendance operator walkthrough', titleUr: 'فیس، داخلہ اور حاضری ٹریننگ سیشن', done: trainingStage !== 'Pending' },
            { titleEn: 'Exam module & WhatsApp notification verification', titleUr: 'امتحانات اور واٹس ایپ الرٹ کی تصدیق', done: trainingStage === 'Completed' },
            { titleEn: 'Daily cloud backup & supervisor sign-off', titleUr: 'کلاؤڈ بیک اپ اور حتمی منظوری', done: trainingStage === 'Completed' }
          ].map((item, idx) => (
            <div key={idx} className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs">
              <input type="checkbox" checked={item.done} readOnly className="h-4 w-4 rounded" />
              <span className={item.done ? 'text-slate-500 line-through' : 'text-slate-900 dark:text-slate-100 font-medium'}>
                {isUrdu ? item.titleUr : item.titleEn}
              </span>
            </div>
          ))}
        </MaterialCard>
      )}

      {activeTab === 'whatsapp' && (
        <MaterialCard variant="outlined" className="p-4 space-y-3 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {isUrdu ? 'Interakt واٹس ایپ آٹومیشن' : 'Interakt WhatsApp Quick Dispatch'}
            </span>
            <a
              href={lastWaFallback || buildWaMeUrl(String(client.clientContact || client.phone || ''), `Hello ${client.name || client.company}`)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
            >
              <ExternalLink size={12} />
              Open WhatsApp Web
            </a>
          </div>
          {[
            {
              key: 'backup',
              titleEn: 'Send Server Backup & Health Confirmation',
              titleUr: 'سرور بیک اپ اور صحت کی تصدیق بھیجیں',
              msg: `Assalamu Alaikum ${client.company || client.name}! Daily cloud backup and portal checks completed successfully by ${currentUser?.name || 'Support Team'}.`
            },
            {
              key: 'followup',
              titleEn: 'Send Support & Training Follow-up Check-in',
              titleUr: 'سپورٹ اور ٹریننگ فالو اپ پیغام بھیجیں',
              msg: `Assalamu Alaikum ${client.company || client.name}! Checking in from Techno Evident Support regarding your staff training & daily operations.`
            }
          ].map(item => (
            <button
              key={item.key}
              type="button"
              disabled={sendingKey === item.key}
              onClick={() => handleWhatsAppTrigger(item.key, item.msg)}
              className="w-full text-left rtl:text-right p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 flex items-center justify-between text-xs cursor-pointer"
            >
              <span className="font-medium text-slate-900 dark:text-slate-100">{isUrdu ? item.titleUr : item.titleEn}</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                {sendingKey === item.key ? 'Sending...' : isUrdu ? 'بھیجیں' : 'Dispatch'}
              </span>
            </button>
          ))}
        </MaterialCard>
      )}
    </div>
  );
};
