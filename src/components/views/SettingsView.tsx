/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { CloudUpload, Database, MessageSquare, RefreshCw, Settings, ShieldCheck } from 'lucide-react';
import { SettingsRoleMatrixTab } from './settings/SettingsRoleMatrixTab';
import { SettingsInteraktTab } from './settings/SettingsInteraktTab';
import { GasScriptUpdaterPanel } from '../common/GasScriptUpdaterModal';
import { emitSystemToast } from '../common/SystemToastStack';
import { FORBIDDEN_FORMULA_COLUMNS } from '../../config/sheetsContract';

interface SettingsViewProps {
  id?: string;
}

interface BackupStatusSummary {
  lastBackupAt: string | null;
  lastBackupIst?: string | null;
  filename?: string | null;
  cloudSynced?: boolean;
  retainedFilesCount?: number;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ id }) => {
  const { language, currentUser, forceTwoWaySync, isTwoWaySyncing, lastSyncedAt } = useApp();
  const isUrdu = language === 'ur';
  const [activeTab, setActiveTab] = useState<'sheets' | 'rules' | 'interakt'>('sheets');
  const [backupStatus, setBackupStatus] = useState<BackupStatusSummary>({ lastBackupAt: null });
  const [isBackingUp, setIsBackingUp] = useState(false);

  const loadBackupStatus = async () => {
    try {
      const res = await fetch('/api/system/backup-status');
      const data = await res.json();
      if (data?.success && data.status) {
        setBackupStatus(data.status);
      }
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadBackupStatus();
  }, []);

  const handleBackupNow = async () => {
    setIsBackingUp(true);
    try {
      const res = await fetch('/api/system/backup-now', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ triggeredBy: currentUser?.name || 'System Settings Manual Backup' })
      });
      const data = await res.json();
      if (data?.success && data.status) {
        setBackupStatus(data.status);
        emitSystemToast({
          title: isUrdu ? 'کلاؤڈ بیک اپ مکمل!' : 'Daily Cloud Backup Saved',
          message: `${data.status.filename || 'Snapshot'} (${data.status.retainedFilesCount || 1}/14 rolling days)`,
          type: 'success'
        });
      } else {
        emitSystemToast({
          title: isUrdu ? 'بیک اپ ناکام' : 'Backup Failed',
          message: data?.error || 'Could not create backup snapshot.',
          type: 'error'
        });
      }
    } catch (err: any) {
      emitSystemToast({
        title: isUrdu ? 'بیک اپ خرابی' : 'Backup Error',
        message: err?.message || 'Unable to reach backup endpoint.',
        type: 'error'
      });
    } finally {
      setIsBackingUp(false);
    }
  };

  return (
    <div id={id || 'settings-view'} className="space-y-5 max-w-6xl mx-auto pb-16 animate-slide-up" dir={isUrdu ? 'rtl' : 'ltr'}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900">
            <Settings size={20} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              {isUrdu ? 'سسٹم سیٹنگز، گوگل شیٹس اور رول مینیجمنٹ' : 'System Settings, Google Sheets V16.5 & Role Authority'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isUrdu
                ? 'V16.5 گوگل ایپس اسکرپٹس، خودکار کلاؤڈ بیک اپ، رول اختیارات اور انٹریکٹ واٹس ایپ ترتیب دیں۔'
                : 'Deploy V16.5 Google Apps Scripts, manage 14-day cloud backups, RBAC locks, and Interakt WABA templates.'}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab('sheets')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg cursor-pointer whitespace-nowrap ${
            activeTab === 'sheets'
              ? 'bg-indigo-600 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Database size={15} />
          <span>{isUrdu ? 'گوگل شیٹس و V16.5 اسکرپٹس' : 'Google Sheets & Formula Guard'}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('rules')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg cursor-pointer whitespace-nowrap ${
            activeTab === 'rules'
              ? 'bg-indigo-600 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <ShieldCheck size={15} />
          <span>{isUrdu ? 'رول مینیجمنٹ' : 'Role Management'}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('interakt')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg cursor-pointer whitespace-nowrap ${
            activeTab === 'interakt'
              ? 'bg-emerald-600 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <MessageSquare size={15} />
          <span>{isUrdu ? 'انٹریکٹ واٹس ایپ و ٹیمپلیٹس' : 'Interakt WhatsApp & Templates'}</span>
        </button>
      </div>

      {activeTab === 'rules' && <SettingsRoleMatrixTab isUrdu={isUrdu} />}

      {activeTab === 'sheets' && (
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5 text-xs">
          {/* Daily Cloud Auto-Backup Status Bar */}
          <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                <CloudUpload size={16} className="text-emerald-600" />
                <span>{isUrdu ? 'روزانہ خودکار کلاؤڈ بیک اپ (14 دن کی ہسٹری)' : 'Daily Automated Cloud & JSON Backup (14-Day Rolling)'}</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 font-mono">
                {backupStatus.lastBackupIst || backupStatus.lastBackupAt
                  ? `Last Auto-Backup: ${backupStatus.lastBackupIst || new Date(backupStatus.lastBackupAt!).toLocaleString()} · ${backupStatus.retainedFilesCount || 1} local snapshots · Cloud: ${backupStatus.cloudSynced ? 'Synced' : 'Local Safe'}`
                  : 'Scheduled daily at 10:00 AM IST · Click Backup Now to create an immediate sanitized snapshot.'}
              </p>
            </div>
            <button
              type="button"
              disabled={isBackingUp}
              onClick={handleBackupNow}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
            >
              <CloudUpload size={14} className={isBackingUp ? 'animate-pulse' : ''} />
              <span>{isBackingUp ? (isUrdu ? 'بیک اپ جاری...' : 'Backing Up...') : (isUrdu ? 'ابھی بیک اپ لیں' : 'Backup Now')}</span>
            </button>
          </div>

          <GasScriptUpdaterPanel isUrdu={isUrdu} />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Dual Google Apps Script Formula-Safe Sync</h3>
              <p className="text-slate-500 dark:text-slate-400">
                Synchronizes Master Client &amp; Billing Script (V16.5) and Ultimate Support Control (V16.5) without touching ARRAYFORMULA columns.
              </p>
            </div>
            <button
              type="button"
              disabled={isTwoWaySyncing}
              onClick={() => forceTwoWaySync()}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw size={14} className={isTwoWaySyncing ? 'animate-spin' : ''} />
              <span>{isTwoWaySyncing ? 'Syncing...' : 'Force 2-Way Sync Now'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono">
            {Object.entries(FORBIDDEN_FORMULA_COLUMNS).map(([tab, cols]) => (
              <div key={tab} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div className="font-semibold text-slate-800 dark:text-slate-200">{tab}</div>
                <div className="text-slate-500 mt-1">Protected ARRAYFORMULA Columns: {cols.join(', ')}</div>
              </div>
            ))}
          </div>

          {lastSyncedAt && (
            <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
              Last 2-Way Sync: {lastSyncedAt}
            </div>
          )}
        </div>
      )}

      {activeTab === 'interakt' && <SettingsInteraktTab isUrdu={isUrdu} />}

      <div className="p-5 rounded-xl bg-slate-900 text-white border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
        <div>
          <span className="font-mono uppercase text-indigo-400 text-[10px] tracking-wider block">
            System Architecture & Operational Blueprint
          </span>
          <h3 className="text-base font-bold mt-0.5">Mohammed Khaja Shareef (COO · Techno Evident Pvt. Ltd.)</h3>
          <p className="text-slate-400 mt-1">
            Software-First Operations, Billing, Recovery & Client Lifecycle Portal.
          </p>
        </div>
        <div className="font-mono text-right text-emerald-400 shrink-0">Techno Evident Pvt. Ltd.</div>
      </div>
    </div>
  );
};
