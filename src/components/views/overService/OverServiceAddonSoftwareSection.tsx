/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Layers, Send } from 'lucide-react';
import type { AddonSoftwareModuleEntry } from '../../../types/operations';
import { ADDON_SOFTWARE_CATALOG } from '../../../config/sheetsContract';

interface OverServiceAddonSoftwareSectionProps {
  isUrdu: boolean;
  addonSoftwares: AddonSoftwareModuleEntry[];
  setAddonSoftwares: React.Dispatch<React.SetStateAction<AddonSoftwareModuleEntry[]>>;
  customAddonSoftwareName: string;
  setCustomAddonSoftwareName: (val: string) => void;
  onShareAddonWhatsApp: () => void;
}

export const OverServiceAddonSoftwareSection: React.FC<OverServiceAddonSoftwareSectionProps> = ({
  isUrdu,
  addonSoftwares,
  setAddonSoftwares,
  customAddonSoftwareName,
  setCustomAddonSoftwareName,
  onShareAddonWhatsApp,
}) => {
  const toggleModule = (id: string) => {
    setAddonSoftwares(prev =>
      prev.map(mod =>
        mod.id === id
          ? {
              ...mod,
              enabled: !mod.enabled,
              status: !mod.enabled && mod.status === 'Not Taken' ? 'Active & Live' : mod.status,
            }
          : mod
      )
    );
  };

  const updateModule = (id: string, patch: Partial<AddonSoftwareModuleEntry>) => {
    setAddonSoftwares(prev => prev.map(mod => (mod.id === id ? { ...mod, ...patch } : mod)));
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <Layers size={17} className="text-violet-600 dark:text-violet-400" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {isUrdu
                ? '(E) ایڈ آن سافٹ ویئر ماڈیولز (Payroll • Roznamcha Hifz و دیگر)'
                : '(E) Add-On Software Modules (Beyond Edsof / TaleemPro / Philsof)'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isUrdu
                ? 'کوئی کلائنٹ پے رول لیتا ہے، کوئی روزنامچہ حفظ یا دونوں — یہاں منتخب کر کے شیٹ اور سافٹ ویئر دونوں میں سنک کریں۔'
                : 'Select Payroll, Roznamcha Hifz, Both, or extra standalone modules synced to Google Sheets & billing summary.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onShareAddonWhatsApp}
          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Send size={13} className="text-emerald-600 dark:text-emerald-400" />
          <span>{isUrdu ? 'ماڈیول پرائسنگ واٹس ایپ کریں' : 'Share Add-On Software Pricing'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {addonSoftwares.map(mod => {
          const catalogItem = ADDON_SOFTWARE_CATALOG.find(c => c.id === mod.id);
          return (
            <div
              key={mod.id}
              className={`rounded-lg border p-3 space-y-2.5 transition-colors ${
                mod.enabled
                  ? 'border-indigo-500/50 bg-indigo-500/5 dark:bg-indigo-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60'
              }`}
            >
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {isUrdu && catalogItem ? catalogItem.nameUr : mod.name}
                </span>
                <input
                  type="checkbox"
                  checked={mod.enabled}
                  onChange={() => toggleModule(mod.id)}
                  className="rounded border-slate-300 text-indigo-600"
                />
              </label>

              {mod.enabled && (
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <label className="text-slate-500 dark:text-slate-400 block mb-0.5">Status</label>
                    <select
                      value={mod.status}
                      onChange={e => updateModule(mod.id, { status: e.target.value as AddonSoftwareModuleEntry['status'] })}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      <option value="Requirement Requested">Requirement Requested</option>
                      <option value="Pending Manager Purchase">Pending Manager Purchase</option>
                      <option value="Active & Live">Active & Live</option>
                      <option value="Renewal Due">Renewal Due</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-500 dark:text-slate-400 block mb-0.5">Price (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={mod.price}
                      onChange={e => updateModule(mod.id, { price: Math.max(0, Number(e.target.value) || 0) })}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="text-slate-500 dark:text-slate-400 block mb-0.5">Purchase Date</label>
                    <input
                      type="date"
                      value={mod.purchaseDate}
                      onChange={e => updateModule(mod.id, { purchaseDate: e.target.value })}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="text-slate-500 dark:text-slate-400 block mb-0.5">Next Renewal</label>
                    <input
                      type="date"
                      value={mod.nextRenewalDate}
                      onChange={e => updateModule(mod.id, { nextRenewalDate: e.target.value })}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div>
        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
          {isUrdu ? 'دیگر کسٹم ایڈ آن سافٹ ویئر کا نام (اختیاری)' : 'Other Standalone Add-On Software Name (Optional)'}
        </label>
        <input
          value={customAddonSoftwareName}
          onChange={e => setCustomAddonSoftwareName(e.target.value)}
          placeholder="e.g. Darul Ifta Fatwa Portal, Donation Receipt App, Examination OMR Add-on..."
          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
        />
      </div>
    </section>
  );
};
