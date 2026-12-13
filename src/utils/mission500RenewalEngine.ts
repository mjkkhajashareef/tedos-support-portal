/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Mission500Project, Mission500RenewalEvaluation } from '../types/mission500';
import { BANK_RECEIPT_DETAILS } from './billingPolicy';

export const MISSION500_ANNUAL_HOSTING_FEE = 800;
export const MISSION500_ALERT_WINDOW_DAYS = 30;

export function parseIsoDate(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const raw = String(dateStr).trim();
  if (!raw) return null;
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const dt = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDateIso(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addYearsIso(dateStr?: string, years = 1): string {
  const base = parseIsoDate(dateStr) || new Date();
  const next = new Date(base.getFullYear() + years, base.getMonth(), base.getDate());
  return formatDateIso(next);
}

export function daysBetween(targetDateStr?: string, refDate: Date = new Date()): number | null {
  const target = parseIsoDate(targetDateStr);
  if (!target) return null;
  const todayStart = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate()).getTime();
  const targetStart = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  return Math.round((targetStart - todayStart) / 86_400_000);
}

export function monthsBetween(startDateStr?: string, refDate: Date = new Date()): number {
  const start = parseIsoDate(startDateStr);
  if (!start) return 0;
  let months = (refDate.getFullYear() - start.getFullYear()) * 12 + (refDate.getMonth() - start.getMonth());
  if (refDate.getDate() < start.getDate()) {
    months -= 1;
  }
  return Math.max(0, months);
}

/**
 * Automatically excludes Refunded / Rejected / Cancelled deals from active renewals.
 */
export function isExcludedMission500Deal(project: Partial<Mission500Project>): { excluded: boolean; reason: string | null } {
  const refund = String(project.refundStatus || '').trim().toLowerCase();
  const payment = String(project.paymentStatus || '').trim().toLowerCase();
  const mgr = String(project.managerStage || '').trim().toLowerCase();
  const dev = String(project.developerStage || '').trim().toLowerCase();
  const hosting = String(project.hostingRenewalStatus || '').trim().toLowerCase();

  if (refund.includes('refund')) return { excluded: true, reason: 'Refunded' };
  if (refund.includes('reject') || refund.includes('cancel')) return { excluded: true, reason: 'Rejected / Cancelled' };
  if (payment.includes('refund')) return { excluded: true, reason: 'Refunded' };
  if (mgr.includes('reject') || mgr.includes('cancel') || mgr.includes('refund')) return { excluded: true, reason: 'Rejected / Cancelled' };
  if (dev.includes('cancel') || dev.includes('reject')) return { excluded: true, reason: 'Rejected / Cancelled' };
  if (hosting.includes('cancel') || hosting.includes('refund')) return { excluded: true, reason: 'Cancelled' };
  return { excluded: false, reason: null };
}

/**
 * Computes annual hosting renewal date from Launch_Date if not explicitly populated in sheet.
 */
export function computeAnnualHostingRenewalDate(project: Partial<Mission500Project>, refDate: Date = new Date()): string {
  const explicit = parseIsoDate(project.nextHostingRenewalDate);
  if (explicit) return formatDateIso(explicit);

  const launch = parseIsoDate(project.launchDate);
  if (!launch) return '';

  // First renewal is exactly 1 year after Launch_Date (end of Year-1 Free Hosting)
  const firstRenewal = new Date(launch.getFullYear() + 1, launch.getMonth(), launch.getDate());
  if (refDate < firstRenewal) {
    return formatDateIso(firstRenewal);
  }
  // If already in Year 2+ without a recorded renewal date, keep the unpaid due date at the most recent anniversary
  const yearsElapsed = Math.max(1, Math.floor(monthsBetween(project.launchDate, refDate) / 12));
  const anniversary = new Date(launch.getFullYear() + yearsElapsed, launch.getMonth(), launch.getDate());
  return formatDateIso(anniversary);
}

/**
 * Evaluates Year 1 Free (0–12 months) vs Year 2+ (₹800/year) renewal rules
 * and highlights 30-day Domain / Hosting renewal windows or overdue balances.
 */
export function evaluateMission500Renewal(
  project: Partial<Mission500Project>,
  refDate: Date = new Date()
): Mission500RenewalEvaluation {
  const { excluded, reason } = isExcludedMission500Deal(project);
  const monthsSinceLaunch = monthsBetween(project.launchDate, refDate);
  const computedNextHostingRenewalDate = computeAnnualHostingRenewalDate(project, refDate);
  const computedDomainRenewalDate =
    parseIsoDate(project.domainRenewalDate)
      ? formatDateIso(parseIsoDate(project.domainRenewalDate)!)
      : project.launchDate
      ? addYearsIso(project.launchDate, 1)
      : '';

  if (excluded) {
    return {
      isExcluded: true,
      exclusionReason: reason || 'Excluded',
      monthsSinceLaunch,
      isYearOneFree: false,
      annualRenewalFee: 0,
      computedNextHostingRenewalDate,
      computedDomainRenewalDate,
      hostingDaysRemaining: null,
      domainDaysRemaining: null,
      earliestDaysRemaining: null,
      severity: 'excluded',
      badgeEn: `Excluded — ${reason || 'Cancelled'}`,
      badgeUr: `خارج شدہ — ${reason || 'منسوخ'}`,
      badgeClass: 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700',
      alertLabelEn: null,
      alertLabelUr: null,
    };
  }

  const isYearOneFree = Boolean(project.launchDate) ? monthsSinceLaunch < 12 : true;
  const configuredFee = Number(project.hostingCost) > 0 ? Number(project.hostingCost) : MISSION500_ANNUAL_HOSTING_FEE;
  const annualRenewalFee = isYearOneFree ? 0 : configuredFee;

  const hostingDaysRemaining = daysBetween(computedNextHostingRenewalDate, refDate);
  const domainDaysRemaining = daysBetween(computedDomainRenewalDate, refDate);
  const validDays = [hostingDaysRemaining, domainDaysRemaining].filter((d): d is number => d !== null);
  const earliestDaysRemaining = validDays.length > 0 ? Math.min(...validDays) : null;

  const isOverdue =
    (hostingDaysRemaining !== null && hostingDaysRemaining < 0) ||
    (domainDaysRemaining !== null && domainDaysRemaining < 0);

  const isDueSoon =
    !isOverdue &&
    ((hostingDaysRemaining !== null && hostingDaysRemaining <= MISSION500_ALERT_WINDOW_DAYS) ||
      (domainDaysRemaining !== null && domainDaysRemaining <= MISSION500_ALERT_WINDOW_DAYS));

  if (isOverdue) {
    const dueFee = configuredFee || MISSION500_ANNUAL_HOSTING_FEE;
    return {
      isExcluded: false,
      exclusionReason: null,
      monthsSinceLaunch,
      isYearOneFree,
      annualRenewalFee: dueFee,
      computedNextHostingRenewalDate,
      computedDomainRenewalDate,
      hostingDaysRemaining,
      domainDaysRemaining,
      earliestDaysRemaining,
      severity: 'overdue',
      badgeEn: `🔴 Overdue — ₹${dueFee} Due`,
      badgeUr: `🔴 میعاد ختم — ₹${dueFee} واجب الادا`,
      badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40',
      alertLabelEn: `🔴 Overdue — ₹${dueFee} Due`,
      alertLabelUr: `🔴 میعاد ختم — ₹${dueFee} واجب الادا`,
    };
  }

  if (isDueSoon) {
    const dueFee = configuredFee || MISSION500_ANNUAL_HOSTING_FEE;
    return {
      isExcluded: false,
      exclusionReason: null,
      monthsSinceLaunch,
      isYearOneFree,
      annualRenewalFee: dueFee,
      computedNextHostingRenewalDate,
      computedDomainRenewalDate,
      hostingDaysRemaining,
      domainDaysRemaining,
      earliestDaysRemaining,
      severity: 'due_soon',
      badgeEn: `🟡 Renewal Due Soon (${earliestDaysRemaining}d)`,
      badgeUr: `🟡 تجدید قریب ہے (${earliestDaysRemaining} دن)`,
      badgeClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40',
      alertLabelEn: '🟡 Renewal Due Soon',
      alertLabelUr: '🟡 تجدید قریب ہے',
    };
  }

  if (isYearOneFree) {
    return {
      isExcluded: false,
      exclusionReason: null,
      monthsSinceLaunch,
      isYearOneFree: true,
      annualRenewalFee: 0,
      computedNextHostingRenewalDate,
      computedDomainRenewalDate,
      hostingDaysRemaining,
      domainDaysRemaining,
      earliestDaysRemaining,
      severity: 'free_year1',
      badgeEn: '🟢 Year 1 — Free Hosting (₹0)',
      badgeUr: '🟢 سال اول — مفت ہوسٹنگ (₹0)',
      badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
      alertLabelEn: null,
      alertLabelUr: null,
    };
  }

  return {
    isExcluded: false,
    exclusionReason: null,
    monthsSinceLaunch,
    isYearOneFree: false,
    annualRenewalFee: configuredFee,
    computedNextHostingRenewalDate,
    computedDomainRenewalDate,
    hostingDaysRemaining,
    domainDaysRemaining,
    earliestDaysRemaining,
    severity: 'active_paid',
    badgeEn: `🟢 Year 2+ Active (₹${configuredFee}/yr)`,
    badgeUr: `🟢 سال دوم+ فعال (₹${configuredFee}/سال)`,
    badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35',
    alertLabelEn: null,
    alertLabelUr: null,
  };
}

export function buildMission500RenewalWhatsAppMessage(
  project: Mission500Project,
  evaluation: Mission500RenewalEvaluation,
  isUrdu: boolean
): string {
  const fee = evaluation.annualRenewalFee > 0 ? evaluation.annualRenewalFee : MISSION500_ANNUAL_HOSTING_FEE;
  const domain = project.domainName || 'Your Institution Website';
  const renewDate = evaluation.computedNextHostingRenewalDate || project.nextHostingRenewalDate || 'Upcoming';
  const mouLine = project.mouReference ? `MOU Ref: ${project.mouReference}\n` : '';

  if (isUrdu) {
    return `السلام علیکم *${project.institutionNameUr || project.institutionName}*،
*Techno Evident Pvt. Ltd. (Mission 500)* کی جانب سے آپ کی ویب سائٹ ہوسٹنگ/ڈومین تجدید کی یاددہانی:

• ویب سائٹ ڈومین: *${domain}*
${mouLine ? `• ایم او یو حوالہ: ${project.mouReference}\n` : ''}• تجدید کی تاریخ: *${renewDate}*
• سالانہ ہوسٹنگ فیس (سال دوم+): *₹${fee}/سال*

برائے کرم وقت پر ادائیگی کر کے ویب سائٹ کی بلا تعطل سروس جاری رکھیں:
*بینک تفصیلات:* ${BANK_RECEIPT_DETAILS.companyName} | ${BANK_RECEIPT_DETAILS.bankName}
A/C: ${BANK_RECEIPT_DETAILS.accountNumber} | IFSC: ${BANK_RECEIPT_DETAILS.ifscCode}

ادائیگی کے بعد رسید کا اسکرین شاٹ اسی نمبر پر ارسال فرمائیں۔ جزاکم اللہ خیراً!`;
  }

  return `Assalamu Alaikum *${project.institutionName}*,
Annual Website & Hosting Renewal Notice from *${BANK_RECEIPT_DETAILS.companyName} (Mission 500)*:

• Website Domain: *${domain}*
${mouLine}• Next Renewal Date: *${renewDate}*
• Annual Hosting Renewal Fee (Year 2+): *₹${fee}/year*
• Current Status: ${evaluation.badgeEn}

Please settle your annual renewal to keep your website live without interruption:
*Bank Details:* ${BANK_RECEIPT_DETAILS.companyName} | ${BANK_RECEIPT_DETAILS.bankName}
A/C: ${BANK_RECEIPT_DETAILS.accountNumber} | IFSC: ${BANK_RECEIPT_DETAILS.ifscCode}

Kindly share the payment screenshot here for instant receipt confirmation.`;
}

export function buildSafeWebsiteHref(domain?: string): string | null {
  const raw = String(domain || '').trim();
  if (!raw || /\s/.test(raw) || !raw.includes('.')) return null;
  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}
