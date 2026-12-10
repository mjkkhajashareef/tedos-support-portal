/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Check, Code2, Copy, Download, FileCode2, RefreshCw, X } from 'lucide-react';

interface GasScriptUpdaterPanelProps {
  isUrdu: boolean;
  onClose?: () => void;
}

type ScriptTarget = 'billing' | 'support';

export const GasScriptUpdaterPanel: React.FC<GasScriptUpdaterPanelProps> = ({ isUrdu, onClose }) => {
  const [target, setTarget] = useState<ScriptTarget>('billing');
  const [scriptText, setScriptText] = useState<string>('');
  const [filename, setFilename] = useState<string>('BillingMasterV16_5.gs');
  const [lineCount, setLineCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  const loadScript = async (selectedTarget: ScriptTarget = target) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/over-services/gas-script?target=${selectedTarget}`);
      const data = await res.json();
      if (data?.success && data.code) {
        setScriptText(data.code);
        setFilename(data.filename || (selectedTarget === 'billing' ? 'BillingMasterV16_5.gs' : 'SupportControlV16_5.gs'));
        setLineCount(data.lineCount || data.code.split('\n').length);
      }
    } catch {
      setScriptText('// Unable to load Google Apps Script from server. Ensure backend server.ts is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadScript(target);
  }, [target]);

  const handleCopy = () => {
    if (!scriptText) return;
    navigator.clipboard.writeText(scriptText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownload = () => {
    if (!scriptText) return;
    const blob = new Blob([scriptText], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-slate-900 text-white dark:bg-slate-800 shrink-0">
            <FileCode2 size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {isUrdu ? 'گوگل ایپس اسکرپٹ اپ ڈیٹ سینٹر (V16.5)' : 'Google Apps Script Updater & Sync Kit (V16.5)'}
            </h3>
            <p className="text-slate-600 dark:text-slate-400 mt-0.5">
              {isUrdu
                ? 'ماسٹر بلنگ شیٹ (BillingMasterV16_5.gs) یا الٹیمیٹ سپورٹ شیٹ (SupportControlV16_5.gs) کاپی یا ڈاؤن لوڈ کریں۔'
                : 'Switch between Master Billing Sheet (V16.5) and Ultimate Support Sheet (V16.5) scripts — 100% V16.2/V16.4 compatible & ARRAYFORMULA safe.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => loadScript(target)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>{isUrdu ? 'تازہ کریں' : 'Reload'}</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>{copied ? (isUrdu ? 'کاپی ہو گیا!' : 'Copied!') : (isUrdu ? 'مکمل اسکرپٹ کاپی کریں' : 'Copy Full Script')}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={13} />
            <span>Download {filename}</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Close"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Sheet Target Switcher */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTarget('billing')}
          className={`px-3.5 py-2 rounded-lg font-semibold border cursor-pointer transition-colors ${
            target === 'billing'
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
          }`}
        >
          1. Master Billing Sheet (BillingMasterV16_5.gs)
        </button>
        <button
          type="button"
          onClick={() => setTarget('support')}
          className={`px-3.5 py-2 rounded-lg font-semibold border cursor-pointer transition-colors ${
            target === 'support'
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
          }`}
        >
          2. Ultimate Support Sheet (SupportControlV16_5.gs)
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-[11px] bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
        <div>
          <span className="font-semibold text-slate-900 dark:text-slate-100">Step 1:</span>{' '}
          <span className="text-slate-600 dark:text-slate-400">Open Target Google Sheet → Extensions → Apps Script</span>
        </div>
        <div>
          <span className="font-semibold text-slate-900 dark:text-slate-100">Step 2:</span>{' '}
          <span className="text-slate-600 dark:text-slate-400">Select all in Code.gs & paste {filename}</span>
        </div>
        <div>
          <span className="font-semibold text-slate-900 dark:text-slate-100">Step 3:</span>{' '}
          <span className="text-slate-600 dark:text-slate-400">Deploy → Manage Deployments → Edit → New Version</span>
        </div>
        <div className="font-mono tabular-nums text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-1.5">
          <Code2 size={13} />
          <span>{lineCount} lines ready</span>
        </div>
      </div>

      <textarea
        readOnly
        value={loading ? `Loading ${filename}...` : scriptText}
        rows={10}
        className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-950 text-emerald-300 font-mono text-[11px] leading-relaxed"
      />
    </div>
  );
};
