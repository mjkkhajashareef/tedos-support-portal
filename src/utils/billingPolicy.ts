/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ClientUsageBillingEntry } from '../types';
import { DueCycleState, RecoveryCategory } from '../types/operations';

export const BANK_RECEIPT_DETAILS = {
  companyName: 'Techno Evident Pvt. Ltd.',
  bankName: 'Axis Bank',
  accountNumber: '923020006887531',
  ifscCode: 'UTIB0000425',
  signatory: 'Mufti Abuhassan Naqshbandi (Mohammed Khaja Shareef Mazahiri)',
  subscriptionPolicyDate: '2027-01-01',
} as const;

export interface DueCycleBadgeInfo {
  state: DueCycleState;
  labelEn: string;
  labelUr: string;
  badgeClass: string;
  dayOfMonth: number;
}

/**
 * Evaluates 5th Due Date & 8th Grace Period automated status:
 * - Paid -> green
 * - 1st–5th (Unpaid) -> Due (Normal — Send Reminder)
 * - 6th–8th (Unpaid) -> Grace Period (Expires 8th — Final Warning)
 * - After 8th (Unpaid) -> Overdue — Ready to Suspend
 */
export function evaluateDueCycleState(
  entry: Pick<ClientUsageBillingEntry, 'paymentStatus' | 'totalOutstanding' | 'setupRemaining' | 'subscriptionDue' | 'amcAmount'>,
  referenceDate: Date = new Date()
): DueCycleBadgeInfo {
  const dayOfMonth = referenceDate.getDate();
  const outstanding = computeOutstandingBalance(entry);

  if (entry.paymentStatus === 'Paid' && outstanding <= 0) {
    return {
      state: 'paid',
      labelEn: 'Paid / Settled',
      labelUr: 'ادا شدہ',
      badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
      dayOfMonth,
    };
  }

  if (dayOfMonth <= 5) {
    return {
      state: 'due_normal',
      labelEn: 'Due (Normal — Send Reminder)',
      labelUr: 'واجب الادا (1 تا 5 تاریخ — یاد دہانی بھیجیں)',
      badgeClass: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
      dayOfMonth,
    };
  }

  if (dayOfMonth <= 8) {
    return {
      state: 'grace_period',
      labelEn: 'Grace Period (Expires 8th — Final Warning)',
      labelUr: 'مہلتِ ادائیگی (8 تاریخ آخری وارننگ)',
      badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
      dayOfMonth,
    };
  }

  return {
    state: 'overdue_suspend',
    labelEn: 'Overdue — Ready to Suspend',
    labelUr: 'تاخیر شدہ — معطلی کے لیے تیار',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    dayOfMonth,
  };
}

export interface RetentionFeeBreakdown {
  deactivatedCount: number;
  monthsElapsed: number;
  billableMonthsYear4Plus: number;
  monthlyRetentionFee: number;
  isWithinFreeWindow: boolean;
}

/**
 * 3-Year Deactivated Student Data Retention Policy:
 * - Free for 36 months (Years 1–3) while institution is active
 * - Year 4 onwards (month 37+): ₹1 / deactivated student / month
 */
export function calculateRetentionFee(
  deactivatedCountInput?: number,
  deactivationStartDate?: string,
  referenceDate: Date = new Date()
): RetentionFeeBreakdown {
  const deactivatedCount = Math.max(0, Number(deactivatedCountInput) || 0);
  if (deactivatedCount === 0 || !deactivationStartDate) {
    return {
      deactivatedCount,
      monthsElapsed: 0,
      billableMonthsYear4Plus: 0,
      monthlyRetentionFee: 0,
      isWithinFreeWindow: true,
    };
  }

  const start = new Date(deactivationStartDate);
  if (isNaN(start.getTime())) {
    return {
      deactivatedCount,
      monthsElapsed: 0,
      billableMonthsYear4Plus: 0,
      monthlyRetentionFee: 0,
      isWithinFreeWindow: true,
    };
  }

  const rawMonths =
    (referenceDate.getFullYear() - start.getFullYear()) * 12 +
    (referenceDate.getMonth() - start.getMonth());
  const monthsElapsed = Math.max(0, rawMonths);
  const billableMonthsYear4Plus = Math.max(0, monthsElapsed - 36);
  const isWithinFreeWindow = billableMonthsYear4Plus === 0;
  const monthlyRetentionFee = isWithinFreeWindow ? 0 : deactivatedCount * 1;

  return {
    deactivatedCount,
    monthsElapsed,
    billableMonthsYear4Plus,
    monthlyRetentionFee,
    isWithinFreeWindow,
  };
}

export function computeOutstandingBalance(
  entry: Partial<ClientUsageBillingEntry>
): number {
  if (typeof entry.totalOutstanding === 'number' && !isNaN(entry.totalOutstanding)) {
    return Math.max(0, entry.totalOutstanding);
  }
  const setupRem = Math.max(0, Number(entry.setupRemaining) || 0);
  const subDue = Math.max(0, Number(entry.subscriptionDue) || 0);
  if (setupRem > 0 || subDue > 0) return setupRem + subDue;
  return entry.paymentStatus === 'Paid' ? 0 : Math.max(0, Number(entry.amcAmount) || 0);
}

/**
 * Classifies a billing entry into Master Script V16.2 Recovery Command Center buckets.
 */
export function classifyRecoveryCategory(
  entry: ClientUsageBillingEntry,
  referenceDate: Date = new Date()
): RecoveryCategory {
  if (entry.recoveryCategory) return entry.recoveryCategory;

  const ops = (entry.operationsStatus || 'Active').toLowerCase();
  const outstanding = computeOutstandingBalance(entry);
  const dueState = evaluateDueCycleState(entry, referenceDate);

  if (ops.includes('deactivat') || ops.includes('remov')) {
    return 'Deactivation Review (Admin)';
  }
  if (ops.includes('hold') || ops.includes('suspend')) {
    return outstanding > 0
      ? 'Escalated Recovery (Admin/Manager)'
      : 'Priority Follow-up';
  }
  if (ops.includes('trial') || (entry.billingModel === 'Trial')) {
    return 'Standard Recovery';
  }
  if ((entry.trainingStage || '').toLowerCase() === 'pending' || (entry.remarks || '').toLowerCase().includes('operator')) {
    return 'Priority Follow-up';
  }
  if (dueState.state === 'overdue_suspend' && (Number(entry.monthsDue) || 0) >= 3) {
    return 'Escalated Recovery (Admin/Manager)';
  }
  if (outstanding > 0 || entry.paymentStatus !== 'Paid') {
    return 'Payment Reminding';
  }
  return 'Active / Settled (No Action)';
}

export function generateReceiptNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `RCPT-${y}${m}${d}-${rand}`;
}

export function generateNextTeId(existingIds: Array<string | undefined>): string {
  let maxNum = 1044;
  for (const raw of existingIds) {
    if (!raw) continue;
    const match = String(raw).match(/^TE-(\d{3,6})$/i);
    if (match) {
      const n = Number(match[1]);
      if (!isNaN(n) && n > maxNum) maxNum = n;
    }
  }
  return `TE-${maxNum + 1}`;
}

export function buildBilingualPaymentReminder(
  record: ClientUsageBillingEntry,
  isUrdu: boolean
): string {
  const outstanding = computeOutstandingBalance(record);
  const due = evaluateDueCycleState(record);
  if (isUrdu) {
    return `السلام علیکم ورحمۃ اللہ، محترم ${record.clientName}!\nٹیکنو ایویڈنٹ (${record.department}) کی جانب سے ماہانہ/سالانہ بلنگ یاد دہانی (${due.labelUr})۔\nواجب الادا رقم: ₹${outstanding.toLocaleString()}\nمقررہ تاریخ: ہر ماہ کی 5 تاریخ (آخری مہلت 8 تاریخ)۔\nبینک تفصیلات: ${BANK_RECEIPT_DETAILS.bankName} | A/c: ${BANK_RECEIPT_DETAILS.accountNumber} | IFSC: ${BANK_RECEIPT_DETAILS.ifscCode}\nبرائے کرم ادائیگی کر کے اسکرین شاٹ شیئر فرمائیں۔ شکریہ!`;
  }
  return `Assalamu Alaikum Dear ${record.clientName},\nSubscription billing notice from ${BANK_RECEIPT_DETAILS.companyName} (${record.department}) — Status: ${due.labelEn}.\nOutstanding Balance: ₹${outstanding.toLocaleString()}\nPolicy: Due 5th of every month | Grace Period ends 8th.\nBank Transfer: ${BANK_RECEIPT_DETAILS.bankName} A/c ${BANK_RECEIPT_DETAILS.accountNumber} (IFSC: ${BANK_RECEIPT_DETAILS.ifscCode}).\nPlease share transaction reference once remitted.`;
}

export function buildBilingualReceiptMessage(
  clientName: string,
  receiptNumber: string,
  amountPaid: number,
  remainingBalance: number,
  paymentMode: string,
  isUrdu: boolean
): string {
  if (isUrdu) {
    return `السلام علیکم محترم ${clientName}!\nآپ کی ادائیگی کامیابی سے موصول ہو گئی ہے۔\n🧾 رسید نمبر: ${receiptNumber}\n💰 وصول شدہ رقم: ₹${amountPaid.toLocaleString()} (${paymentMode})\n📌 بقایا بیلنس: ₹${remainingBalance.toLocaleString()}\nتصدیق کنندہ: ${BANK_RECEIPT_DETAILS.signatory}\nٹیکنو ایویڈنٹ پرائیویٹ لمیٹڈ کا شکریہ!`;
  }
  return `Payment Receipt — ${BANK_RECEIPT_DETAILS.companyName}\nInstitution: ${clientName}\nReceipt #: ${receiptNumber}\nAmount Received: ₹${amountPaid.toLocaleString()} (${paymentMode})\nRemaining Balance: ₹${remainingBalance.toLocaleString()}\nAuthorized Signatory: ${BANK_RECEIPT_DETAILS.signatory}`;
}

export function formatInvoiceCurrency(amount: number): string {
  return `₹${Math.max(0, Number(amount) || 0).toLocaleString('en-IN')}`;
}
