/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CreditCard, ExternalLink, Globe, Loader2, ShieldCheck, UserCheck } from 'lucide-react';
import type { BillingModel, PlanTier, TrainingStage } from '../../types';
import { ModuleId } from '../../types';
import { SUPPORT_EXECUTIVE_ROSTER } from '../../config/sheetsContract';

interface PricingAndAccessProps {
  isUr: boolean;
  billingModel: BillingModel;
  onModelChange: (model: BillingModel) => void;
  planTier: PlanTier;
  setPlanTier: (tier: PlanTier) => void;
  perStudentRate: string;
  setPerStudentRate: (val: string) => void;
  studentCount: string;
  setStudentCount: (val: string) => void;
  setupAmount: string;
  setSetupAmount: (val: string) => void;
  setupPaid: string;
  setSetupPaid: (val: string) => void;
  setupRemaining: number;
  subscriptionAmount: string;
  setSubscriptionAmount: (val: string) => void;
  billingFrequency: 'Monthly' | 'Yearly';
  setBillingFrequency: (val: 'Monthly' | 'Yearly') => void;
  billingStartDate: string;
  setBillingStartDate: (val: string) => void;
  softwareUrl: string;
  setSoftwareUrl: (val: string) => void;
  assignedExecutive: string;
  setAssignedExecutive: (val: string) => void;
  trainingStage: TrainingStage;
  setTrainingStage: (val: TrainingStage) => void;
  remarks: string;
  setRemarks: (val: string) => void;
  sendWelcomeWhatsApp: boolean;
  setSendWelcomeWhatsApp: (val: boolean) => void;
  submitting: boolean;
  onCancel: () => void;
}

export const ClientOnboardingPricingAndAccessSections: React.FC<PricingAndAccessProps> = ({
  isUr,
  billingModel,
  onModelChange,
  planTier,
  setPlanTier,
  perStudentRate,
  setPerStudentRate,
  studentCount,
  setStudentCount,
  setupAmount,
  setSetupAmount,
  setupPaid,
  setSetupPaid,
  setupRemaining,
  subscriptionAmount,
  setSubscriptionAmount,
  billingFrequency,
  setBillingFrequency,
  billingStartDate,
  setBillingStartDate,
  softwareUrl,
  setSoftwareUrl,
  assignedExecutive,
  setAssignedExecutive,
  trainingStage,
  setTrainingStage,
  remarks,
  setRemarks,
  sendWelcomeWhatsApp,
  setSendWelcomeWhatsApp,
  submitting,
  onCancel,
}) => {
  const inputCls =
    'w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100';
  const numCls = `${inputCls} font-mono tabular-nums`;

  return (
    <>
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">
              {isUr ? 'سیکشن B — پلان، قیمت اور بلنگ ماڈل' : 'Section B — Plan, Pricing & Billing Model'}
            </h2>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
            Setup Remaining: <strong className="text-slate-900 dark:text-slate-100">₹{setupRemaining.toLocaleString()}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {isUr ? 'بلنگ ماڈل' : 'Billing Model'}
            </label>
            <select value={billingModel} onChange={e => onModelChange(e.target.value as BillingModel)} className={inputCls}>
              <option value="Plan Based">Plan Based</option>
              <option value="Per Student">Per Student</option>
              <option value="Trial">Trial</option>
            </select>
          </div>

          {billingModel === 'Plan Based' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isUr ? 'پلان ٹائر' : 'Plan Tier'}
              </label>
              <select value={planTier} onChange={e => setPlanTier(e.target.value as PlanTier)} className={inputCls}>
                <option value="Basic">Basic</option>
                <option value="Advance">Advance</option>
                <option value="Premium">Premium</option>
              </select>
            </div>
          )}

          {billingModel === 'Per Student' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isUr ? 'فی طالب علم ریٹ (₹)' : 'Per Student Rate (₹)'}
              </label>
              <input
                type="number"
                min={0}
                value={perStudentRate}
                onChange={e => {
                  setPerStudentRate(e.target.value);
                  setSubscriptionAmount(String((Number(e.target.value) || 0) * (Number(studentCount) || 0)));
                }}
                className={numCls}
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {isUr ? 'طلبہ کی تعداد' : 'No. of Students'}
            </label>
            <input
              type="number"
              min={0}
              value={studentCount}
              onChange={e => {
                setStudentCount(e.target.value);
                if (billingModel === 'Per Student') {
                  setSubscriptionAmount(String((Number(perStudentRate) || 0) * (Number(e.target.value) || 0)));
                }
              }}
              className={numCls}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {isUr ? 'بلنگ شروع تاریخ' : 'Billing Start Date'}
            </label>
            <input type="date" value={billingStartDate} onChange={e => setBillingStartDate(e.target.value)} className={numCls} />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {isUr ? 'سیٹ اپ فیس (₹)' : 'Setup Fee (₹)'}
            </label>
            <input type="number" min={0} value={setupAmount} onChange={e => setSetupAmount(e.target.value)} className={numCls} />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {isUr ? 'سیٹ اپ ادا شدہ (₹)' : 'Setup Paid (₹)'}
            </label>
            <input type="number" min={0} value={setupPaid} onChange={e => setSetupPaid(e.target.value)} className={numCls} />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {isUr ? 'سبسکرپشن دورانیہ' : 'Billing Cycle'}
            </label>
            <select value={billingFrequency} onChange={e => setBillingFrequency(e.target.value as 'Monthly' | 'Yearly')} className={inputCls}>
              <option value="Monthly">Monthly</option>
              <option value="Yearly">Yearly</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {isUr ? 'سبسکرپشن رقم (₹)' : `${billingFrequency} Subscription (₹)`}
            </label>
            <input
              type="number"
              min={0}
              value={billingModel === 'Trial' ? '0' : subscriptionAmount}
              disabled={billingModel === 'Trial'}
              onChange={e => setSubscriptionAmount(e.target.value)}
              className={`${numCls} disabled:opacity-60`}
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">
              {isUr ? 'سیکشن C — سافٹ ویئر رسائی، ٹریننگ اسٹیج اور سپورٹ' : 'Section C — Software Access, Training Stage & Support Assignment'}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
            {isUr ? 'ایگزیکٹو ایڈٹ صرف ٹریننگ اسٹیج میں کھلا رہتا ہے' : 'Support edits active only during Training Stage'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {isUr ? 'لائیو سافٹ ویئر لنک (URL)' : 'Live Software URL'}
            </label>
            <div className="relative">
              <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input value={softwareUrl} onChange={e => setSoftwareUrl(e.target.value)} placeholder="https://school.taleempro.com" className={`${inputCls} pl-9`} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {isUr ? 'تفویض کردہ سپورٹ ایگزیکٹو' : 'Assigned Support Executive'}
            </label>
            <select value={assignedExecutive} onChange={e => setAssignedExecutive(e.target.value)} className={inputCls}>
              {SUPPORT_EXECUTIVE_ROSTER.map(exec => (
                <option key={exec} value={exec}>{exec}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {isUr ? 'ٹریننگ اسٹیج' : 'Training Stage'}
            </label>
            <select value={trainingStage} onChange={e => setTrainingStage(e.target.value as TrainingStage)} className={inputCls}>
              <option value="Pending">Pending (Support Edit Open)</option>
              <option value="In Progress">In Progress (Support Edit Open)</option>
              <option value="Completed">Completed (Support Edit Locked)</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {isUr ? 'ابتدائی ریمارکس / نوٹس' : 'Initial Remarks'}
            </label>
            <textarea
              rows={2}
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              placeholder="Fee module migration, DLT header setup, WhatsApp training schedule..."
              className={inputCls}
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={sendWelcomeWhatsApp}
              onChange={e => setSendWelcomeWhatsApp(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>
              {isUr ? 'محفوظ کرنے پر Interakt ویلکم واٹس ایپ پیغام بھیجیں' : 'Trigger Interakt WhatsApp Welcome Message upon save'}
            </span>
          </label>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {isUr ? 'منسوخ کریں' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ExternalLink className="w-4 h-4" />}
              {submitting
                ? (isUr ? 'محفوظ اور سنک ہو رہا ہے...' : 'Saving & Syncing...')
                : (isUr ? 'محفوظ کریں اور گوگل شیٹ سنک کریں' : 'Save & Sync Institution')}
            </button>
          </div>
        </div>
      </section>
    </>
  );
};
