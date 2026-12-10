/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  DEFAULT_INTERAKT_CONFIG,
  fetchInteraktConfig,
  InteraktConfig,
  saveInteraktConfig,
  testInteraktConnection
} from '../../../utils/whatsappUtils';
import { InteraktTemplateMapping } from '../../../types';
import { Check, CheckCircle2, Eye, EyeOff, Key, MessageSquare, PhoneCall, RefreshCw, Save, Sparkles } from 'lucide-react';

interface SettingsInteraktTabProps {
  isUrdu: boolean;
}

export const SettingsInteraktTab: React.FC<SettingsInteraktTabProps> = ({ isUrdu }) => {
  const [config, setConfig] = useState<InteraktConfig>(DEFAULT_INTERAKT_CONFIG);
  const [newApiKey, setNewApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [testPhoneNumber, setTestPhoneNumber] = useState('9063807153');
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    fetchInteraktConfig().then(cfg => setConfig(cfg));
  }, []);

  const handleSave = async () => {
    const updated = await saveInteraktConfig({
      ...config,
      apiKey: newApiKey.trim() ? newApiKey.trim() : undefined
    });
    setConfig(updated);
    setNewApiKey('');
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    const res = await testInteraktConnection(newApiKey.trim(), testPhoneNumber);
    setIsTesting(false);
    setTestResult({ success: res.success, message: res.message });
  };

  const updateTemplate = (index: number, patch: Partial<InteraktTemplateMapping>) => {
    setConfig(prev => {
      const next = [...(prev.templates || [])];
      next[index] = { ...next[index], ...patch };
      return { ...prev, templates: next };
    });
  };

  return (
    <div className="space-y-5">
      {/* Status Banner */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
            <MessageSquare size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {isUrdu ? 'انٹریکٹ واٹس ایپ بزنس API و ٹیمپلیٹ نقشہ' : 'Interakt WABA API & Template Mappings'}
              </h2>
              <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold ${
                config.enabled && config.hasApiKey
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              }`}>
                {config.enabled && config.hasApiKey ? `Configured (${config.keySource})` : 'API Key Not Set'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Secret API Key stays server-side (.env INTERAKT_API_KEY or encrypted store) and is never sent back to browser state.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          {savedNotice ? <Check size={14} /> : <Save size={14} />}
          <span>{savedNotice ? 'Saved!' : 'Save Interakt Settings'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Credentials */}
        <div className="lg:col-span-6 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Key size={15} className="text-emerald-600" /> Credentials & Central Sender
            </h3>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={e => setConfig(prev => ({ ...prev, enabled: e.target.checked }))}
              />
              <span>Enabled</span>
            </label>
          </div>

          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">
              Update Interakt Secret Key {config.hasApiKey ? `(Active: ${config.maskedApiKey})` : ''}
            </label>
            <div className="relative">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={newApiKey}
                onChange={e => setNewApiKey(e.target.value)}
                placeholder={config.hasApiKey ? 'Leave blank to keep existing server secret key' : 'Paste new Interakt Secret Key'}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono pr-9"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showApiKey ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Central Business Number</label>
            <input
              value={config.senderNumber}
              onChange={e => setConfig(prev => ({ ...prev, senderNumber: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Company Display Name</label>
            <input
              value={config.companyDisplayName}
              onChange={e => setConfig(prev => ({ ...prev, companyDisplayName: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Default Language Strategy</label>
            <select
              value={config.defaultLanguageMode}
              onChange={e => setConfig(prev => ({ ...prev, defaultLanguageMode: e.target.value as any }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="auto">Auto (TaleemPro: Urdu · EdSof: English)</option>
              <option value="ur">Urdu Only</option>
              <option value="en">English Only</option>
            </select>
          </div>
        </div>

        {/* Test Connection Sandbox */}
        <div className="lg:col-span-6 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 text-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <PhoneCall size={15} className="text-emerald-600" /> Connection Test Sandbox
          </h3>
          <div>
            <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Test Recipient Mobile (India 10-digit)</label>
            <input
              value={testPhoneNumber}
              onChange={e => setTestPhoneNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
            />
          </div>
          <button
            type="button"
            disabled={isTesting}
            onClick={handleTest}
            className="w-full py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {isTesting ? <RefreshCw size={14} className="animate-spin" /> : <Sparkles size={14} />}
            <span>{isTesting ? 'Pinging Interakt...' : 'Test API Connection'}</span>
          </button>

          {testResult && (
            <div className={`p-3 rounded-lg border ${testResult.success ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200' : 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200'}`}>
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 size={14} />
                <span>{testResult.message}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Approved Template Names & Variable Mappings */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 text-xs">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {isUrdu ? 'انٹریکٹ منظور شدہ ٹیمپلیٹس اور متغیرات' : 'Approved Interakt Template Names & Variable Mappings'}
          </h3>
          <p className="text-slate-500 dark:text-slate-400">
            Map your approved Interakt WhatsApp Business templates for onboarding, receipts, 5th/8th reminders, and Hold/Restore actions.
          </p>
        </div>

        <div className="space-y-2.5">
          {(config.templates || []).map((tpl, idx) => (
            <div
              key={tpl.key}
              className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40"
            >
              <div className="md:col-span-4">
                <div className="font-semibold text-slate-900 dark:text-slate-100">{isUrdu ? tpl.labelUr : tpl.labelEn}</div>
                <div className="text-[11px] font-mono text-slate-500">{tpl.key}</div>
              </div>
              <div className="md:col-span-4">
                <label className="block text-[10px] text-slate-500 mb-0.5">Interakt Template Name</label>
                <input
                  value={tpl.templateName}
                  onChange={e => updateTemplate(idx, { templateName: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[10px] text-slate-500 mb-0.5">Language</label>
                <select
                  value={tpl.languageCode}
                  onChange={e => updateTemplate(idx, { languageCode: e.target.value as any })}
                  className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                >
                  <option value="en">en</option>
                  <option value="ur">ur</option>
                  <option value="hi">hi</option>
                </select>
              </div>
              <div className="md:col-span-2 text-[10px] font-mono text-slate-500 truncate" title={tpl.variableMapping.join(', ')}>
                {tpl.variableMapping.join(', ')}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
