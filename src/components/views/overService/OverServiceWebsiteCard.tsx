/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ExternalLink, Globe, Send } from 'lucide-react';
import type {
  WebsiteCategoryType,
  WebsiteHostingServiceConfig,
  WebsitePagesOption,
} from '../../../types/operations';

interface OverServiceWebsiteCardProps {
  isUrdu: boolean;
  websiteConfig: WebsiteHostingServiceConfig;
  setWebsiteConfig: React.Dispatch<React.SetStateAction<WebsiteHostingServiceConfig>>;
  onShareWebsiteWhatsApp: () => void;
}

export const OverServiceWebsiteCard: React.FC<OverServiceWebsiteCardProps> = ({
  isUrdu,
  websiteConfig,
  setWebsiteConfig,
  onShareWebsiteWhatsApp,
}) => {
  const inputCls =
    'w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100';
  const numCls = `${inputCls} font-mono tabular-nums`;
  const lblCls = 'block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1';

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <Globe size={17} className="text-amber-600 dark:text-amber-400" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {isUrdu ? '(D) ویب سائٹ، ڈومین اور ہوسٹنگ' : '(D) Website, Domain & Hosting'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Free/Paid Website, Pages, Domain & Hosting Renewals
            </p>
          </div>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={websiteConfig.enabled}
            onChange={e =>
              setWebsiteConfig(prev => ({
                ...prev,
                enabled: e.target.checked,
                category:
                  e.target.checked && prev.category === 'None'
                    ? 'Free Basic Website (Included in Advance/Premium)'
                    : prev.category,
                pages: e.target.checked && prev.pages === 'None' ? '1-Page Basic' : prev.pages,
              }))
            }
            className="rounded border-slate-300 text-indigo-600"
          />
          <span>{websiteConfig.enabled ? (isUrdu ? 'فعال' : 'Active') : (isUrdu ? 'شامل کریں' : 'Enable')}</span>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={lblCls}>Website Category</label>
          <select
            value={websiteConfig.category}
            onChange={e => {
              const cat = e.target.value as WebsiteCategoryType;
              setWebsiteConfig(p => ({
                ...p,
                enabled: cat !== 'None',
                category: cat,
                websitePrice: cat.includes('Free') || cat === 'None' ? 0 : p.websitePrice,
                pages: cat.includes('Free') ? '1-Page Basic' : cat === 'None' ? 'None' : p.pages === 'None' ? '5-Page' : p.pages,
              }));
            }}
            className={inputCls}
          >
            <option value="None">None</option>
            <option value="Free Basic Website (Included in Advance/Premium)">
              Free Basic Website (Included in Advance/Premium)
            </option>
            <option value="Paid Custom Website">Paid Custom Website</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={lblCls}>No. of Pages</label>
            <select
              value={websiteConfig.pages}
              onChange={e => setWebsiteConfig(p => ({ ...p, pages: e.target.value as WebsitePagesOption }))}
              className={inputCls}
            >
              <option value="None">None</option>
              <option value="1-Page Basic">1-Page Basic</option>
              <option value="3-Page">3-Page</option>
              <option value="5-Page">5-Page</option>
              <option value="Dynamic Portal">Dynamic Portal</option>
            </select>
          </div>
          <div>
            <label className={lblCls}>Price (₹)</label>
            <input
              type="number"
              min={0}
              disabled={websiteConfig.category.includes('Free')}
              value={websiteConfig.category.includes('Free') ? 0 : websiteConfig.websitePrice}
              onChange={e => setWebsiteConfig(p => ({ ...p, websitePrice: Math.max(0, Number(e.target.value) || 0) }))}
              className={`${numCls} disabled:opacity-60`}
            />
          </div>
        </div>

        <div>
          <label className={lblCls}>Domain Name</label>
          <input
            value={websiteConfig.domainName}
            onChange={e => setWebsiteConfig(p => ({ ...p, domainName: e.target.value }))}
            placeholder="e.g. madrasaname.org"
            className={numCls}
          />
        </div>
        <div>
          <label className={lblCls}>Domain Registrar & Hosting Plan</label>
          <div className="grid grid-cols-2 gap-2">
            <input
              value={websiteConfig.domainRegistrar}
              onChange={e => setWebsiteConfig(p => ({ ...p, domainRegistrar: e.target.value }))}
              placeholder="GoDaddy"
              className={inputCls}
            />
            <input
              value={websiteConfig.hostingPlan}
              onChange={e => setWebsiteConfig(p => ({ ...p, hostingPlan: e.target.value }))}
              placeholder="Cloud Starter"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:col-span-2">
          <div>
            <label className={lblCls}>Order / Delivery</label>
            <input
              type="date"
              value={websiteConfig.orderDeliveryDate}
              onChange={e => setWebsiteConfig(p => ({ ...p, orderDeliveryDate: e.target.value }))}
              className={numCls}
            />
          </div>
          <div>
            <label className={lblCls}>Domain Renewal</label>
            <input
              type="date"
              value={websiteConfig.domainRenewalDate}
              onChange={e => setWebsiteConfig(p => ({ ...p, domainRenewalDate: e.target.value }))}
              className={numCls}
            />
          </div>
          <div>
            <label className={lblCls}>Hosting Renewal</label>
            <input
              type="date"
              value={websiteConfig.hostingRenewalDate}
              onChange={e => setWebsiteConfig(p => ({ ...p, hostingRenewalDate: e.target.value }))}
              className={numCls}
            />
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className={lblCls}>Live Website URL</label>
          <div className="flex items-center gap-2">
            <input
              value={websiteConfig.liveWebsiteUrl}
              onChange={e => setWebsiteConfig(p => ({ ...p, liveWebsiteUrl: e.target.value }))}
              placeholder="https://madrasaname.org"
              className={inputCls}
            />
            {websiteConfig.liveWebsiteUrl && (
              <a
                href={
                  websiteConfig.liveWebsiteUrl.startsWith('http')
                    ? websiteConfig.liveWebsiteUrl
                    : `https://${websiteConfig.liveWebsiteUrl}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <ExternalLink size={12} />
                <span>Preview</span>
              </a>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onShareWebsiteWhatsApp}
        className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Send size={13} className="text-emerald-600 dark:text-emerald-400" />
        <span>{isUrdu ? 'ویب سائٹ و ڈومین تفصیلات شیئر کریں' : 'Share Service Details & Requirements (WhatsApp)'}</span>
      </button>
    </section>
  );
};
