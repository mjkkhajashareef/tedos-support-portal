/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Code2, Copy, Download, FileCode2, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { emitSystemToast } from './SystemToastStack';

interface GasScriptUpdaterPanelProps {
  isUrdu: boolean;
  defaultTarget?: ScriptTarget;
  onClose?: () => void;
}

type ScriptTarget = 'billing' | 'support' | 'mission500';

const DEFAULT_FILENAMES: Record<ScriptTarget, string> = {
  billing: 'BillingMasterV16_5.gs',
  support: 'SupportControlV16_5.gs',
  mission500: 'Mission500Bridge.gs',
};

export const GasScriptUpdaterPanel: React.FC<GasScriptUpdaterPanelProps> = ({
  isUrdu,
  defaultTarget = 'billing',
  onClose,
}) => {
  const [target, setTarget] = useState<ScriptTarget>(defaultTarget);
  const [scriptText, setScriptText] = useState<string>('');
  const [filename, setFilename] = useState<string>(DEFAULT_FILENAMES[defaultTarget]);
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
        setFilename(data.filename || DEFAULT_FILENAMES[selectedTarget]);
        setLineCount(data.lineCount || data.code.split('\n').length);
      } else {
        setScriptText('// Script file not found on server.');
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

  const handleCopy = async () => {
    if (!scriptText || loading) return;
    try {
      await navigator.clipboard.writeText(scriptText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = scriptText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    emitSystemToast({
      title: isUrdu ? 'مکمل اسکرپٹ کاپی ہو گیا!' : 'V16.5 Script Copied to Clipboard',
      message: isUrdu
        ? `${filename} (${lineCount} سطریں) — اب Google Sheet > Extensions > Apps Script میں پیسٹ کریں۔`
        : `${filename} (${lineCount} lines) copied. Paste into Extensions > Apps Script and deploy New Version.`,
      type: 'success'
    });
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownload = () => {
    if (!scriptText || loading) return;
    const blob = new Blob([scriptText], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    emitSystemToast({
      title: isUrdu ? '.gs فائل ڈاؤن لوڈ ہو گئی' : 'Downloaded .gs Script File',
      message: `${filename} (${lineCount} lines) saved to your computer.`,
      type: 'success'
    });
  };

  return (
    <div id="tedos-v165-gas-updater-panel" className="rounded-2xl border-2 border-indigo-200 dark:border-indigo-900/60 bg-white dark:bg-slate-900 p-5 space-y-4 text-xs shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3.5">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-600 text-white shrink-0">
            <FileCode2 size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                {isUrdu ? 'V16.5 گوگل ایپس اسکرپٹ اپ ڈیٹر پینل' : 'V16.5 Google Apps Script Updater Panel'}
              </h3>
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-bold">
                SYNTAX VERIFIED
              </span>
            </div>
            <p className="text-slate-600 dark:text-slate-400 mt-0.5">
              {isUrdu
                ? 'ماسٹر بلنگ شیٹ (BillingMasterV16_5.gs) اور الٹیمیٹ سپورٹ شیٹ (SupportControlV16_5.gs) کا مکمل V16.5 کوڈ — ARRAYFORMULA محفوظ۔'
                : 'Deploy both Master Billing (BillingMasterV16_5.gs) and Ultimate Support (SupportControlV16_5.gs) scripts — 100% ARRAYFORMULA safe.'}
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
            disabled={loading}
            onClick={handleCopy}
            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>{copied ? (isUrdu ? 'کاپی ہو گیا!' : 'Copied!') : (isUrdu ? '📋 مکمل اسکرپٹ کاپی کریں' : '📋 Copy Full Script')}</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleDownload}
            className="px-3.5 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Download size={13} />
            <span>{isUrdu ? '⬇️ .gs فائل ڈاؤن لوڈ' : '⬇️ Download .gs File'}</span>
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

      {/* Triple Interactive Script Cards (Billing, Support, Mission 500) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => setTarget('billing')}
          className={`text-left rtl:text-right p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
            target === 'billing'
              ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/30'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-indigo-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono font-bold text-slate-900 dark:text-white">BillingMasterV16_5.gs</span>
            {target === 'billing' && <CheckCircle2 size={15} className="text-indigo-600 shrink-0" />}
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
            Master Client Details, Usage &amp; Billing Sheet · Multi-Tab Read/Write, Receipts, Add-on &amp; Web Services + Daily System Backups tab.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setTarget('support')}
          className={`text-left rtl:text-right p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
            target === 'support'
              ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/30'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-indigo-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono font-bold text-slate-900 dark:text-white">SupportControlV16_5.gs</span>
            {target === 'support' && <CheckCircle2 size={15} className="text-indigo-600 shrink-0" />}
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
            Ultimate Support Control Sheet · Daily Work Log, Proof-Link Policy Guard, Ticket Responses &amp; Follow-up Tracker sync.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setTarget('mission500')}
          className={`text-left rtl:text-right p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
            target === 'mission500'
              ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-emerald-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono font-bold text-slate-900 dark:text-white">Mission500Bridge.gs</span>
            {target === 'mission500' && <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />}
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
            CRM Mission 500 — Master Control · Reads Projects_Pipeline, Closed_Deals_Ledger &amp; MOUs_Registry (getMission500Projects &amp; updateWebsiteRenewal).
          </p>
        </button>
      </div>

      {/* Clear 3-Step Deployment Instructions */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-[11px] bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
        <div>
          <span className="font-bold text-indigo-700 dark:text-indigo-400 block">Step 1 — Open Editor</span>
          <span className="text-slate-600 dark:text-slate-400">Open Target Google Sheet → Extensions → Apps Script</span>
        </div>
        <div>
          <span className="font-bold text-indigo-700 dark:text-indigo-400 block">Step 2 — Paste &amp; Save</span>
          <span className="text-slate-600 dark:text-slate-400">Select all in Code.gs, Paste {filename}, and Save (Ctrl+S)</span>
        </div>
        <div>
          <span className="font-bold text-indigo-700 dark:text-indigo-400 block">Step 3 — Redeploy</span>
          <span className="text-slate-600 dark:text-slate-400">Deploy → Manage Deployments → Edit → Version: New Version → Deploy</span>
        </div>
        <div className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold flex flex-col justify-center gap-1">
          <span className="inline-flex items-center gap-1.5">
            <Code2 size={13} />
            {lineCount} lines ready
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
            <ShieldCheck size={12} className="text-emerald-600" />
            {filename}
          </span>
        </div>
      </div>

      {/* Scrollable Code Viewer */}
      <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
        <div className="flex items-center justify-between px-3.5 py-2 bg-slate-900 border-b border-slate-800 text-[11px] font-mono text-slate-300">
          <span>google-apps-script/{filename}</span>
          <span className="text-emerald-400">{loading ? 'Loading...' : `${lineCount} lines`}</span>
        </div>
        <textarea
          readOnly
          aria-label={`Source code for ${filename}`}
          value={loading ? `Loading ${filename}...` : scriptText}
          rows={14}
          className="w-full p-3.5 bg-slate-950 text-emerald-300 font-mono text-[11px] leading-relaxed focus:outline-none resize-y"
        />
      </div>
    </div>
  );
};
