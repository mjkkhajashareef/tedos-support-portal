/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Building2, CheckCircle2, MessageSquare, Sparkles
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ModuleId, OFFICIAL_DEPARTMENTS } from '../../types';
import type { BillingModel, PlanTier, TrainingStage } from '../../types';
import {
  INSTITUTION_DEPARTMENT_TAGS,
  SUPPORT_EXECUTIVE_ROSTER,
  resolveSheetTabForBillingModel
} from '../../config/sheetsContract';
import { generateNextTeId } from '../../utils/billingPolicy';
import { buildWaMeUrl } from '../../utils/whatsappUtils';
import { ClientOnboardingPricingAndAccessSections } from './ClientOnboardingSections';

export const ClientActivationWizard: React.FC = () => {
  const {
    clients,
    billingRecords,
    language,
    onboardNewClient,
    setSelectedClientId,
    setCurrentModule
  } = useApp();

  const isUr = language === 'ur';
  const nextTeId = useMemo(
    () => generateNextTeId([...clients.map(c => c.teId), ...billingRecords.map(b => b.teId)]),
    [clients, billingRecords]
  );

  const [teId, setTeId] = useState(nextTeId);
  const [clientName, setClientName] = useState('');
  const [contactName, setContactName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [operatorPhone, setOperatorPhone] = useState('');
  const [department, setDepartment] = useState<string>(OFFICIAL_DEPARTMENTS[1]);
  const [institutionTags, setInstitutionTags] = useState<string[]>(['School']);

  const [billingModel, setBillingModel] = useState<BillingModel>('Plan Based');
  const [planTier, setPlanTier] = useState<PlanTier>('Basic');
  const [perStudentRate, setPerStudentRate] = useState('15');
  const [studentCount, setStudentCount] = useState('250');
  const [setupAmount, setSetupAmount] = useState('5000');
  const [setupPaid, setSetupPaid] = useState('5000');
  const [subscriptionAmount, setSubscriptionAmount] = useState('1500');
  const [billingFrequency, setBillingFrequency] = useState<'Monthly' | 'Yearly'>('Monthly');
  const [billingStartDate, setBillingStartDate] = useState(() => new Date().toISOString().slice(0, 10));

  const [softwareUrl, setSoftwareUrl] = useState('');
  const [assignedExecutive, setAssignedExecutive] = useState<string>(SUPPORT_EXECUTIVE_ROSTER[0]);
  const [trainingStage, setTrainingStage] = useState<TrainingStage>('Pending');
  const [remarks, setRemarks] = useState('');
  const [sendWelcomeWhatsApp, setSendWelcomeWhatsApp] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<{
    teId: string;
    clientId: string;
    clientName: string;
    targetTab: string;
    fallbackUrl?: string;
  } | null>(null);

  const setupFeeNum = Math.max(0, Number(setupAmount) || 0);
  const setupPaidNum = Math.max(0, Number(setupPaid) || 0);
  const setupRemaining = Math.max(0, setupFeeNum - setupPaidNum);

  const computedPerStudentSub = useMemo(() => {
    const rate = Math.max(0, Number(perStudentRate) || 0);
    const count = Math.max(0, Number(studentCount) || 0);
    return rate * count;
  }, [perStudentRate, studentCount]);

  const effectiveSubscription =
    billingModel === 'Per Student'
      ? Number(subscriptionAmount) || computedPerStudentSub
      : billingModel === 'Trial'
      ? 0
      : Math.max(0, Number(subscriptionAmount) || 0);

  const targetSheetTab = resolveSheetTabForBillingModel(billingModel);

  const toggleTag = (tag: string) => {
    setInstitutionTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const handleModelChange = (model: BillingModel) => {
    setBillingModel(model);
    if (model === 'Per Student') {
      setSubscriptionAmount(String(computedPerStudentSub));
    } else if (model === 'Trial') {
      setSetupAmount('0');
      setSetupPaid('0');
      setSubscriptionAmount('0');
    } else if (!Number(subscriptionAmount)) {
      setSubscriptionAmount('1500');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanPhone = clientPhone.replace(/\D/g, '');
    const cleanOpPhone = operatorPhone.replace(/\D/g, '');

    if (!teId.trim() || !clientName.trim()) {
      setError(isUr ? 'TE ID اور ادارے کا نام لازمی ہے۔' : 'TE ID and Institution Name are required.');
      return;
    }
    if (cleanPhone.length !== 10) {
      setError(isUr ? 'کلائنٹ واٹس ایپ نمبر 10 ہندسوں کا ہونا ضروری ہے۔' : 'Client WhatsApp Mobile must be exactly 10 digits.');
      return;
    }
    if (operatorPhone.trim() && cleanOpPhone.length !== 10) {
      setError(isUr ? 'آپریٹر موبائل نمبر 10 ہندسوں کا درج کریں یا خالی چھوڑیں۔' : 'Operator Mobile must be 10 digits if entered.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await onboardNewClient({
        teId: teId.trim().toUpperCase(),
        clientName: clientName.trim(),
        contactName: contactName.trim(),
        clientPhone: cleanPhone,
        operatorPhone: cleanOpPhone,
        department,
        institutionTags,
        billingModel,
        plan: billingModel === 'Per Student' ? `Per Student (₹${perStudentRate || 0})` : billingModel === 'Trial' ? 'Trial' : planTier,
        perStudentRate: Number(perStudentRate) || 0,
        studentCount: Number(studentCount) || 0,
        setupAmount: setupFeeNum,
        setupPaid: setupPaidNum,
        amcAmount: effectiveSubscription,
        billingFrequency,
        billingStartDate,
        softwareUrl: softwareUrl.trim(),
        assignedExecutive,
        trainingStage,
        remarks: remarks.trim(),
        sendWelcomeWhatsApp
      });

      const welcomeMsg = `Assalamu Alaikum ${clientName.trim()}! Welcome to Techno Evident (${department}). TE ID: ${teId.trim().toUpperCase()}. Portal: ${softwareUrl.trim() || 'Active'}. Support: ${assignedExecutive}`;
      setSavedResult({
        teId: res.billingRecord.teId,
        clientId: res.client.id,
        clientName: res.billingRecord.clientName,
        targetTab: targetSheetTab,
        fallbackUrl: res.whatsappResult?.fallbackUrl || buildWaMeUrl(cleanPhone, welcomeMsg)
      });
    } catch (err: any) {
      setError(err?.message || 'Unable to onboard client.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6" dir={isUr ? 'rtl' : 'ltr'}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            {isUr ? 'نیا کلائنٹ آن بورڈنگ فارم (سنگل پیج)' : 'Single-Page Client Onboarding'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {isUr
              ? 'ماسٹر بلنگ اور سپورٹ گوگل شیٹس میں محفوظ اندراج — ARRAYFORMULA کالمز سے محفوظ'
              : `Formula-safe registration synced directly to ${targetSheetTab} & Support Clients`}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
          <span>Target Tab:</span>
          <span className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-semibold text-slate-800 dark:text-slate-200">
            {targetSheetTab}
          </span>
        </div>
      </div>

      {savedResult && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                {savedResult.clientName} ({savedResult.teId}) registered & synced to {savedResult.targetTab}
              </p>
              <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-0.5">
                {isUr ? 'آپ اب ورک اسپیس یا بلنگ لیجر کھول سکتے ہیں۔' : 'Available immediately in Client Workspace, Follow-Up Desk, and Billing Ledger.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {savedResult.fallbackUrl && (
              <a
                href={savedResult.fallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                {isUr ? 'واٹس ایپ ویلکم کھولیں' : 'WhatsApp Welcome'}
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                setSelectedClientId(savedResult.clientId);
                setCurrentModule(ModuleId.CLIENT_WORKSPACE);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {isUr ? 'ورک اسپیس کھولیں' : 'Open Workspace'}
            </button>
            <button
              type="button"
              onClick={() => setCurrentModule(ModuleId.CLIENT_USAGE_BILLING)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700"
            >
              {isUr ? 'بلنگ دیکھیں' : 'Billing Registry'}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Building2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">
              {isUr ? 'سیکشن A — ادارہ اور رابطہ تفصیلات' : 'Section A — Institution & Contacts'}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isUr ? 'TE ID (تبدیل کیا جا سکتا ہے)' : 'TE ID (Auto-Generated, Editable)'}
              </label>
              <input
                value={teId}
                onChange={e => setTeId(e.target.value)}
                placeholder="TE-1045"
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isUr ? 'ادارے کا نام *' : 'Institution Name *'}
              </label>
              <input
                value={clientName}
                onChange={e => setClientName(e.target.value)}
                placeholder="e.g. Jamia Darul Uloom Al-Islamiya"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isUr ? 'کلائنٹ / مہتمم کا نام' : 'Client / Mohtamim Name'}
              </label>
              <input
                value={contactName}
                onChange={e => setContactName(e.target.value)}
                placeholder="Maulana / Principal Name"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isUr ? 'کلائنٹ واٹس ایپ موبائل (10 ہندسے) *' : 'Client WhatsApp Mobile (10 digits) *'}
              </label>
              <input
                value={clientPhone}
                onChange={e => setClientPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="9876543210"
                maxLength={10}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isUr ? 'آپریٹر موبائل (10 ہندسے)' : 'Operator Mobile (10 digits)'}
              </label>
              <input
                value={operatorPhone}
                onChange={e => setOperatorPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="9876543210"
                maxLength={10}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {isUr ? 'پروڈکٹ / سافٹ ویئر' : 'Product / Brand'}
              </label>
              <select
                value={department}
                onChange={e => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {OFFICIAL_DEPARTMENTS.map(dep => (
                  <option key={dep} value={dep}>{dep}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                {isUr ? 'ادارے کے شعبہ جات (متعدد منتخب کریں)' : 'Departments / Institution Tags'}
              </label>
              <div className="flex flex-wrap gap-2">
                {INSTITUTION_DEPARTMENT_TAGS.map(tag => {
                  const active = institutionTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <ClientOnboardingPricingAndAccessSections
          isUr={isUr}
          billingModel={billingModel}
          onModelChange={handleModelChange}
          planTier={planTier}
          setPlanTier={setPlanTier}
          perStudentRate={perStudentRate}
          setPerStudentRate={setPerStudentRate}
          studentCount={studentCount}
          setStudentCount={setStudentCount}
          setupAmount={setupAmount}
          setSetupAmount={setSetupAmount}
          setupPaid={setupPaid}
          setSetupPaid={setSetupPaid}
          setupRemaining={setupRemaining}
          subscriptionAmount={subscriptionAmount}
          setSubscriptionAmount={setSubscriptionAmount}
          billingFrequency={billingFrequency}
          setBillingFrequency={setBillingFrequency}
          billingStartDate={billingStartDate}
          setBillingStartDate={setBillingStartDate}
          softwareUrl={softwareUrl}
          setSoftwareUrl={setSoftwareUrl}
          assignedExecutive={assignedExecutive}
          setAssignedExecutive={setAssignedExecutive}
          trainingStage={trainingStage}
          setTrainingStage={setTrainingStage}
          remarks={remarks}
          setRemarks={setRemarks}
          sendWelcomeWhatsApp={sendWelcomeWhatsApp}
          setSendWelcomeWhatsApp={setSendWelcomeWhatsApp}
          submitting={submitting}
          onCancel={() => setCurrentModule(ModuleId.CLIENTS)}
        />
      </form>
    </div>
  );
};
