/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CreditCard, MessageSquare, Send, Smartphone } from 'lucide-react';
import type {
  DltSmsServiceConfig,
  DltSmsServiceStatus,
  PaymentGatewayServiceConfig,
  PaymentGatewayServiceStatus,
  WhatsappApiServiceConfig,
  WhatsappApiServiceStatus,
} from '../../../types/operations';

interface OverServiceGatewayCardsProps {
  isUrdu: boolean;
  dltConfig: DltSmsServiceConfig;
  setDltConfig: React.Dispatch<React.SetStateAction<DltSmsServiceConfig>>;
  gatewayConfig: PaymentGatewayServiceConfig;
  setGatewayConfig: React.Dispatch<React.SetStateAction<PaymentGatewayServiceConfig>>;
  whatsappConfig: WhatsappApiServiceConfig;
  setWhatsappConfig: React.Dispatch<React.SetStateAction<WhatsappApiServiceConfig>>;
  onShareServiceWhatsApp: (kind: 'dlt' | 'gateway' | 'whatsapp') => void;
}

export const OverServiceGatewayCards: React.FC<OverServiceGatewayCardsProps> = ({
  isUrdu,
  dltConfig,
  setDltConfig,
  gatewayConfig,
  setGatewayConfig,
  whatsappConfig,
  setWhatsappConfig,
  onShareServiceWhatsApp,
}) => {
  const inputCls =
    'w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100';
  const numCls = `${inputCls} font-mono tabular-nums`;
  const lblCls = 'block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1';

  return (
    <>
      {/* Card (A) — DLT SMS Integration */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <MessageSquare size={17} className="text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isUrdu ? '(A) DLT SMS انضمام' : '(A) DLT SMS Integration'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Operator, Entity ID, Credits & Renewal</p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={dltConfig.enabled}
              onChange={e =>
                setDltConfig(prev => ({
                  ...prev,
                  enabled: e.target.checked,
                  status: e.target.checked && prev.status === 'Not Taken' ? 'Requirement Requested' : prev.status,
                }))
              }
              className="rounded border-slate-300 text-indigo-600"
            />
            <span>{dltConfig.enabled ? (isUrdu ? 'فعال' : 'Active') : (isUrdu ? 'شامل کریں' : 'Enable')}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={lblCls}>Status</label>
            <select
              value={dltConfig.status}
              onChange={e => setDltConfig(p => ({ ...p, status: e.target.value as DltSmsServiceStatus, enabled: e.target.value !== 'Not Taken' }))}
              className={inputCls}
            >
              <option value="Not Taken">Not Taken</option>
              <option value="Requirement Requested">Requirement Requested</option>
              <option value="Pending Manager Purchase">Pending Manager Purchase</option>
              <option value="Active & Live">Active & Live</option>
              <option value="Renewal Due">Renewal Due</option>
            </select>
          </div>
          <div>
            <label className={lblCls}>SMS Plan / Credits</label>
            <select
              value={dltConfig.smsPlanCredits}
              onChange={e => setDltConfig(p => ({ ...p, smsPlanCredits: e.target.value }))}
              className={inputCls}
            >
              <option value="10,000 SMS">10,000 SMS</option>
              <option value="25,000 SMS">25,000 SMS</option>
              <option value="50,000 SMS">50,000 SMS</option>
              <option value="1 Lakh SMS">1 Lakh SMS</option>
            </select>
          </div>
          <div>
            <label className={lblCls}>Operator & Entity ID</label>
            <input
              value={dltConfig.entityId}
              onChange={e => setDltConfig(p => ({ ...p, entityId: e.target.value }))}
              placeholder="Jio/Airtel ID e.g. 120115900..."
              className={numCls}
            />
          </div>
          <div>
            <label className={lblCls}>6-Char Sender Header</label>
            <input
              value={dltConfig.senderHeader}
              maxLength={8}
              onChange={e => setDltConfig(p => ({ ...p, senderHeader: e.target.value.toUpperCase() }))}
              placeholder="TALEEM"
              className={numCls}
            />
          </div>
          <div>
            <label className={lblCls}>Amount Paid (₹)</label>
            <input
              type="number"
              min={0}
              value={dltConfig.amountPaid}
              onChange={e => setDltConfig(p => ({ ...p, amountPaid: Math.max(0, Number(e.target.value) || 0) }))}
              className={numCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={lblCls}>Purchase Date</label>
              <input type="date" value={dltConfig.purchaseDate} onChange={e => setDltConfig(p => ({ ...p, purchaseDate: e.target.value }))} className={numCls} />
            </div>
            <div>
              <label className={lblCls}>Next Renewal</label>
              <input type="date" value={dltConfig.nextRenewalDate} onChange={e => setDltConfig(p => ({ ...p, nextRenewalDate: e.target.value }))} className={numCls} />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onShareServiceWhatsApp('dlt')}
          className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Send size={13} className="text-emerald-600 dark:text-emerald-400" />
          <span>{isUrdu ? 'DLT SMS تفصیلات واٹس ایپ پر شیئر کریں' : 'Share Service Details & Requirements (WhatsApp)'}</span>
        </button>
      </section>

      {/* Card (B) — Payment Gateway */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <CreditCard size={17} className="text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isUrdu ? '(B) پیمنٹ گیٹ وے' : '(B) Payment Gateway'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Provider, Merchant ID & Annual Charge</p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={gatewayConfig.enabled}
              onChange={e =>
                setGatewayConfig(prev => ({
                  ...prev,
                  enabled: e.target.checked,
                  status: e.target.checked && prev.status === 'Not Taken' ? 'KYC Pending' : prev.status,
                }))
              }
              className="rounded border-slate-300 text-indigo-600"
            />
            <span>{gatewayConfig.enabled ? (isUrdu ? 'فعال' : 'Active') : (isUrdu ? 'شامل کریں' : 'Enable')}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={lblCls}>Status</label>
            <select
              value={gatewayConfig.status}
              onChange={e => setGatewayConfig(p => ({ ...p, status: e.target.value as PaymentGatewayServiceStatus, enabled: e.target.value !== 'Not Taken' }))}
              className={inputCls}
            >
              <option value="Not Taken">Not Taken</option>
              <option value="KYC Pending">KYC Pending</option>
              <option value="Pending Manager Approval">Pending Manager Approval</option>
              <option value="Active & Live">Active & Live</option>
            </select>
          </div>
          <div>
            <label className={lblCls}>Provider</label>
            <select
              value={gatewayConfig.provider}
              onChange={e => setGatewayConfig(p => ({ ...p, provider: e.target.value as PaymentGatewayServiceConfig['provider'] }))}
              className={inputCls}
            >
              <option value="Razorpay">Razorpay</option>
              <option value="Easebuzz">Easebuzz</option>
              <option value="PhonePe">PhonePe</option>
              <option value="PayU">PayU</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className={lblCls}>Merchant ID / Key Ref</label>
            <input
              value={gatewayConfig.merchantId}
              onChange={e => setGatewayConfig(p => ({ ...p, merchantId: e.target.value }))}
              placeholder="MID-RZP-88210"
              className={numCls}
            />
          </div>
          <div>
            <label className={lblCls}>Setup / Annual Charge (₹)</label>
            <input
              type="number"
              min={0}
              value={gatewayConfig.setupAnnualCharge}
              onChange={e => setGatewayConfig(p => ({ ...p, setupAnnualCharge: Math.max(0, Number(e.target.value) || 0) }))}
              className={numCls}
            />
          </div>
          <div>
            <label className={lblCls}>Activation Date</label>
            <input type="date" value={gatewayConfig.activationDate} onChange={e => setGatewayConfig(p => ({ ...p, activationDate: e.target.value }))} className={numCls} />
          </div>
          <div>
            <label className={lblCls}>Next Renewal Date</label>
            <input type="date" value={gatewayConfig.nextRenewalDate} onChange={e => setGatewayConfig(p => ({ ...p, nextRenewalDate: e.target.value }))} className={numCls} />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onShareServiceWhatsApp('gateway')}
          className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Send size={13} className="text-emerald-600 dark:text-emerald-400" />
          <span>{isUrdu ? 'پیمنٹ گیٹ وے تفصیلات شیئر کریں' : 'Share Service Details & Requirements (WhatsApp)'}</span>
        </button>
      </section>

      {/* Card (C) — WhatsApp Business API */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <Smartphone size={17} className="text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isUrdu ? '(C) واٹس ایپ بزنس API' : '(C) WhatsApp Business API'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">WABA Provider, Number & Subscription Cycle</p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={whatsappConfig.enabled}
              onChange={e =>
                setWhatsappConfig(prev => ({
                  ...prev,
                  enabled: e.target.checked,
                  status: e.target.checked && prev.status === 'Not Taken' ? 'Docs Shared' : prev.status,
                }))
              }
              className="rounded border-slate-300 text-indigo-600"
            />
            <span>{whatsappConfig.enabled ? (isUrdu ? 'فعال' : 'Active') : (isUrdu ? 'شامل کریں' : 'Enable')}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={lblCls}>Status</label>
            <select
              value={whatsappConfig.status}
              onChange={e => setWhatsappConfig(p => ({ ...p, status: e.target.value as WhatsappApiServiceStatus, enabled: e.target.value !== 'Not Taken' }))}
              className={inputCls}
            >
              <option value="Not Taken">Not Taken</option>
              <option value="Docs Shared">Docs Shared</option>
              <option value="Pending Manager Purchase">Pending Manager Purchase</option>
              <option value="Connected & Live">Connected & Live</option>
              <option value="Renewal Due">Renewal Due</option>
            </select>
          </div>
          <div>
            <label className={lblCls}>Provider</label>
            <select
              value={whatsappConfig.provider}
              onChange={e => setWhatsappConfig(p => ({ ...p, provider: e.target.value as WhatsappApiServiceConfig['provider'] }))}
              className={inputCls}
            >
              <option value="Interakt">Interakt</option>
              <option value="Meta Cloud Direct">Meta Cloud Direct</option>
              <option value="AiSensy">AiSensy</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className={lblCls}>Connected WABA Number</label>
            <input
              value={whatsappConfig.wabaNumber}
              onChange={e => setWhatsappConfig(p => ({ ...p, wabaNumber: e.target.value }))}
              placeholder="+91 9876543210"
              className={numCls}
            />
          </div>
          <div>
            <label className={lblCls}>Plan Tier</label>
            <input
              value={whatsappConfig.planTier}
              onChange={e => setWhatsappConfig(p => ({ ...p, planTier: e.target.value }))}
              placeholder="Growth / Starter"
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={lblCls}>Cycle</label>
              <select
                value={whatsappConfig.billingCycle}
                onChange={e => setWhatsappConfig(p => ({ ...p, billingCycle: e.target.value as 'Monthly' | 'Yearly' }))}
                className={inputCls}
              >
                <option value="Monthly">Monthly</option>
                <option value="Yearly">Yearly</option>
              </select>
            </div>
            <div>
              <label className={lblCls}>Charge (₹)</label>
              <input
                type="number"
                min={0}
                value={whatsappConfig.chargeAmount}
                onChange={e => setWhatsappConfig(p => ({ ...p, chargeAmount: Math.max(0, Number(e.target.value) || 0) }))}
                className={numCls}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={lblCls}>Start Date</label>
              <input type="date" value={whatsappConfig.startDate} onChange={e => setWhatsappConfig(p => ({ ...p, startDate: e.target.value }))} className={numCls} />
            </div>
            <div>
              <label className={lblCls}>Next Renewal</label>
              <input type="date" value={whatsappConfig.nextRenewalDate} onChange={e => setWhatsappConfig(p => ({ ...p, nextRenewalDate: e.target.value }))} className={numCls} />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onShareServiceWhatsApp('whatsapp')}
          className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Send size={13} className="text-emerald-600 dark:text-emerald-400" />
          <span>{isUrdu ? 'واٹس ایپ API تفصیلات شیئر کریں' : 'Share Service Details & Requirements (WhatsApp)'}</span>
        </button>
      </section>
    </>
  );
};
