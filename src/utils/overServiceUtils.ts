/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  AddonSoftwareModuleEntry,
  DltSmsServiceConfig,
  OverServiceWorkflowStage,
  PaymentGatewayServiceConfig,
  WebsiteHostingServiceConfig,
  WhatsappApiServiceConfig,
} from '../types/operations';
import type { OverServiceEntry } from '../types/tickets';
import { ADDON_SOFTWARE_CATALOG } from '../config/sheetsContract';

export const OVER_SERVICE_WORKFLOW_STAGES: readonly OverServiceWorkflowStage[] = [
  '1. Requirement Captured (Support)',
  '2. Docs / KYC Collected',
  '3. Pending Manager Purchase',
  '4. Active & Live',
  '5. Renewal Due / Expired',
] as const;

export function addMonthsIso(dateStr: string, months: number): string {
  const base = dateStr ? new Date(dateStr) : new Date();
  if (isNaN(base.getTime())) return '';
  base.setMonth(base.getMonth() + months);
  return base.toISOString().slice(0, 10);
}

export function createDefaultDltConfig(today: string): DltSmsServiceConfig {
  return {
    enabled: false,
    status: 'Not Taken',
    operator: 'Jio TrueConnect / Airtel',
    entityId: '',
    senderHeader: '',
    smsPlanCredits: '25,000 SMS',
    amountPaid: 0,
    purchaseDate: today,
    nextRenewalDate: addMonthsIso(today, 12),
  };
}

export function createDefaultGatewayConfig(today: string): PaymentGatewayServiceConfig {
  return {
    enabled: false,
    status: 'Not Taken',
    provider: 'Razorpay',
    merchantId: '',
    setupAnnualCharge: 0,
    activationDate: today,
    nextRenewalDate: addMonthsIso(today, 12),
  };
}

export function createDefaultWhatsappConfig(today: string): WhatsappApiServiceConfig {
  return {
    enabled: false,
    status: 'Not Taken',
    provider: 'Interakt',
    wabaNumber: '',
    planTier: 'Growth (Monthly)',
    chargeAmount: 999,
    billingCycle: 'Monthly',
    startDate: today,
    nextRenewalDate: addMonthsIso(today, 1),
  };
}

export function createDefaultWebsiteConfig(today: string, isFreeEligible = false): WebsiteHostingServiceConfig {
  return {
    enabled: false,
    category: isFreeEligible ? 'Free Basic Website (Included in Advance/Premium)' : 'None',
    pages: isFreeEligible ? '1-Page Basic' : 'None',
    websitePrice: 0,
    orderDeliveryDate: today,
    domainName: '',
    domainRegistrar: 'GoDaddy / BigRock',
    domainRenewalDate: addMonthsIso(today, 12),
    hostingPlan: isFreeEligible ? 'Shared Starter (Included)' : 'Cloud Basic Linux',
    hostingRenewalDate: addMonthsIso(today, 12),
    liveWebsiteUrl: '',
  };
}

export function createDefaultAddonSoftwares(today: string): AddonSoftwareModuleEntry[] {
  return ADDON_SOFTWARE_CATALOG.map(item => ({
    id: item.id,
    name: item.name,
    enabled: false,
    status: 'Not Taken',
    price: item.defaultPrice,
    purchaseDate: today,
    nextRenewalDate: addMonthsIso(today, 12),
  }));
}

export interface RenewalAlertStatus {
  severity: 'overdue' | 'due_soon' | 'active' | 'none';
  daysLeft: number | null;
  earliestDate: string;
  serviceLabel: string;
  badgeTextEn: string;
  badgeTextUr: string;
}

export function evaluateSingleRenewalDate(dateStr?: string, refDate: Date = new Date()): {
  severity: 'overdue' | 'due_soon' | 'active' | 'none';
  daysLeft: number | null;
} {
  if (!dateStr) return { severity: 'none', daysLeft: null };
  const target = new Date(dateStr);
  if (isNaN(target.getTime())) return { severity: 'none', daysLeft: null };
  const refMid = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate()).getTime();
  const targetMid = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  const daysLeft = Math.ceil((targetMid - refMid) / 86400000);
  if (daysLeft < 0) return { severity: 'overdue', daysLeft };
  if (daysLeft <= 15) return { severity: 'due_soon', daysLeft };
  return { severity: 'active', daysLeft };
}

export function getEarliestRenewalInfo(entry: Partial<OverServiceEntry>): RenewalAlertStatus {
  const candidates: Array<{ date: string; label: string }> = [];
  if (entry.dltConfig?.enabled && entry.dltConfig.nextRenewalDate) {
    candidates.push({ date: entry.dltConfig.nextRenewalDate, label: 'DLT SMS' });
  }
  if (entry.paymentGatewayConfig?.enabled && entry.paymentGatewayConfig.nextRenewalDate) {
    candidates.push({ date: entry.paymentGatewayConfig.nextRenewalDate, label: 'Payment Gateway' });
  }
  if (entry.whatsappApiConfig?.enabled && entry.whatsappApiConfig.nextRenewalDate) {
    candidates.push({ date: entry.whatsappApiConfig.nextRenewalDate, label: 'WhatsApp API' });
  }
  if (entry.websiteConfig?.enabled) {
    if (entry.websiteConfig.domainRenewalDate) {
      candidates.push({ date: entry.websiteConfig.domainRenewalDate, label: 'Domain' });
    }
    if (entry.websiteConfig.hostingRenewalDate) {
      candidates.push({ date: entry.websiteConfig.hostingRenewalDate, label: 'Hosting' });
    }
  }
  (entry.addonSoftwares || []).forEach(sw => {
    if (sw.enabled && sw.nextRenewalDate) {
      candidates.push({ date: sw.nextRenewalDate, label: sw.name });
    }
  });

  if (candidates.length === 0) {
    return {
      severity: 'none',
      daysLeft: null,
      earliestDate: '',
      serviceLabel: '—',
      badgeTextEn: 'No renewal dates set',
      badgeTextUr: 'کوئی تجدید تاریخ مقرر نہیں',
    };
  }

  candidates.sort((a, b) => a.date.localeCompare(b.date));
  const earliest = candidates[0];
  const check = evaluateSingleRenewalDate(earliest.date);
  if (check.severity === 'overdue') {
    const overdueDays = Math.abs(check.daysLeft || 0);
    return {
      severity: 'overdue',
      daysLeft: check.daysLeft,
      earliestDate: earliest.date,
      serviceLabel: earliest.label,
      badgeTextEn: `Overdue ${overdueDays}d (${earliest.label})`,
      badgeTextUr: `${overdueDays} دن تاخیر (${earliest.label})`,
    };
  }
  if (check.severity === 'due_soon') {
    return {
      severity: 'due_soon',
      daysLeft: check.daysLeft,
      earliestDate: earliest.date,
      serviceLabel: earliest.label,
      badgeTextEn: `Due in ${check.daysLeft}d (${earliest.label})`,
      badgeTextUr: `${check.daysLeft} دن باقی (${earliest.label})`,
    };
  }
  return {
    severity: 'active',
    daysLeft: check.daysLeft,
    earliestDate: earliest.date,
    serviceLabel: earliest.label,
    badgeTextEn: `Next: ${earliest.date} (${earliest.label})`,
    badgeTextUr: `تجدید: ${earliest.date} (${earliest.label})`,
  };
}

export function buildActiveAddonsSummary(entry: Partial<OverServiceEntry>): string {
  const parts: string[] = [];
  if (entry.dltConfig?.enabled) {
    const cr = entry.dltConfig.smsPlanCredits?.replace(',000 SMS', 'k').replace(' SMS', '') || 'DLT';
    parts.push(`DLT SMS (${cr})`);
  } else if (entry.dltSms && !/not\s*(taken|configured)/i.test(entry.dltSms)) {
    parts.push('DLT SMS');
  }

  if (entry.websiteConfig?.enabled && entry.websiteConfig.category !== 'None') {
    const isFree = entry.websiteConfig.category.includes('Free');
    parts.push(`${isFree ? 'Free' : 'Paid'} ${entry.websiteConfig.pages} Web`);
  }

  if (entry.whatsappApiConfig?.enabled) {
    parts.push(`WhatsApp API (${entry.whatsappApiConfig.provider})`);
  } else if (entry.whatsappApi && !/not\s*(taken|configured)/i.test(entry.whatsappApi)) {
    parts.push('WhatsApp API');
  }

  if (entry.paymentGatewayConfig?.enabled) {
    parts.push(`PG (${entry.paymentGatewayConfig.provider})`);
  } else if (entry.paymentGateway && !/not\s*(taken|configured)/i.test(entry.paymentGateway)) {
    parts.push('Payment Gateway');
  }

  const activeSw = (entry.addonSoftwares || []).filter(s => s.enabled).map(s => s.name);
  if (activeSw.length > 0) parts.push(...activeSw);
  if (entry.customAddonSoftwareName?.trim()) parts.push(entry.customAddonSoftwareName.trim());

  return parts.length > 0 ? parts.join(' | ') : 'No Active Add-ons';
}

export function buildBilingualServiceShareMessage(
  kind: 'dlt' | 'gateway' | 'whatsapp' | 'website' | 'addon_software' | 'renewal_reminder',
  entry: Partial<OverServiceEntry>,
  isUrdu: boolean
): string {
  const name = entry.clientName || 'Valued Institution';
  const renew = getEarliestRenewalInfo(entry);

  if (kind === 'renewal_reminder') {
    return isUrdu
      ? `السلام علیکم ورحمۃ اللہ، محترم ${name}!\nٹیکنو ایویڈنٹ ایڈ آن سروس تجدید کی یاد دہانی:\n📌 سروس: ${renew.serviceLabel}\n📅 تجدید کی تاریخ: ${renew.earliestDate} (${renew.badgeTextUr})\nبرائے کرم سروس بلا تعطل جاری رکھنے کے لیے تجدید کی تصدیق فرمائیں۔ شکریہ!`
      : `Assalamu Alaikum Dear ${name},\nTechno Evident Service Renewal Reminder:\nService: ${renew.serviceLabel}\nRenewal Date: ${renew.earliestDate} (${renew.badgeTextEn})\nSummary: ${buildActiveAddonsSummary(entry)}\nKindly confirm renewal to keep services active without interruption.`;
  }

  if (kind === 'dlt') {
    const c = entry.dltConfig;
    return isUrdu
      ? `السلام علیکم محترم ${name}!\nDLT SMS انضمام تفصیلات:\n📡 آپریٹر: ${c?.operator || 'Jio/Airtel'} | پلان: ${c?.smsPlanCredits || '25,000 SMS'}\n💳 فیس: ₹${Number(c?.amountPaid || 0).toLocaleString()} | تجدید: ${c?.nextRenewalDate || 'سالانہ'}\nبرائے کرم ادارے کا لیٹر ہیڈ، PAN کارڈ اور 6 حروف کا Sender ID شیئر فرمائیں۔`
      : `Dear ${name}, DLT SMS Integration Details:\nOperator: ${c?.operator || 'Jio/Airtel'} | Plan: ${c?.smsPlanCredits || '25,000 SMS'}\nFee: ₹${Number(c?.amountPaid || 0).toLocaleString()} | Renewal: ${c?.nextRenewalDate || 'Annual'}\nPlease share Trust/School Registration, PAN, and preferred 6-char Sender Header.`;
  }

  if (kind === 'gateway') {
    const c = entry.paymentGatewayConfig;
    return isUrdu
      ? `السلام علیکم محترم ${name}!\nپیمنٹ گیٹ وے (${c?.provider || 'Razorpay'}) تفصیلات:\n💳 چارجز: ₹${Number(c?.setupAnnualCharge || 0).toLocaleString()} | تجدید: ${c?.nextRenewalDate || 'سالانہ'}\nمطلوبہ دستاویزات: ادارے کا بینک اکاؤنٹ، CANCELLED چیک، PAN کارڈ اور رجسٹریشن سرٹیفکیٹ۔`
      : `Dear ${name}, Online Payment Gateway (${c?.provider || 'Razorpay'}) Setup:\nCharge: ₹${Number(c?.setupAnnualCharge || 0).toLocaleString()} | Renewal: ${c?.nextRenewalDate || 'Annual'}\nRequired KYC: Cancelled Cheque, Institution PAN, Bank Details & Trust/Society Certificate.`;
  }

  if (kind === 'whatsapp') {
    const c = entry.whatsappApiConfig;
    return isUrdu
      ? `السلام علیکم محترم ${name}!\nWhatsApp Business API (${c?.provider || 'Interakt'}) تفصیلات:\n📱 نمبر: ${c?.wabaNumber || 'نیا نمبر'} | پلان: ${c?.planTier || 'Monthly'}\n💳 چارجز: ₹${Number(c?.chargeAmount || 0).toLocaleString()} (${c?.billingCycle || 'Monthly'})\nبرائے کرم Meta بزنس تصدیق کے لیے سرکاری نمبر اور ای میل شیئر کریں۔`
      : `Dear ${name}, WhatsApp Business API (${c?.provider || 'Interakt'}) Details:\nPlan: ${c?.planTier || 'Monthly'} | Charge: ₹${Number(c?.chargeAmount || 0).toLocaleString()} (${c?.billingCycle || 'Monthly'})\nPlease confirm dedicated WABA phone number (not active on normal WhatsApp) and Business Manager email.`;
  }

  if (kind === 'website') {
    const c = entry.websiteConfig;
    return isUrdu
      ? `السلام علیکم محترم ${name}!\nویب سائٹ، ڈومین اور ہوسٹنگ تفصیلات:\n🌐 کیٹیگری: ${c?.category} (${c?.pages})\n💰 قیمت: ₹${Number(c?.websitePrice || 0).toLocaleString()} | ڈومین: ${c?.domainName || 'TBD'}\n📅 ڈومین تجدید: ${c?.domainRenewalDate || '-'} | ہوسٹنگ تجدید: ${c?.hostingRenewalDate || '-'}\nبرائے کرم ادارے کا لوگو، تصاویر اور تعارف شیئر فرمائیں۔`
      : `Dear ${name}, Website, Domain & Hosting Package:\nType: ${c?.category} (${c?.pages})\nPrice: ₹${Number(c?.websitePrice || 0).toLocaleString()} | Domain: ${c?.domainName || 'TBD'}\nDomain Renewal: ${c?.domainRenewalDate || '-'} | Hosting Renewal: ${c?.hostingRenewalDate || '-'}\nKindly share institution logo, campus photos, and About Us details.`;
  }

  const enabledModules = (entry.addonSoftwares || []).filter(s => s.enabled).map(s => `${s.name} (₹${s.price.toLocaleString()})`);
  if (entry.customAddonSoftwareName?.trim()) enabledModules.push(entry.customAddonSoftwareName.trim());
  return isUrdu
    ? `السلام علیکم محترم ${name}!\nایڈ آن سافٹ ویئر ماڈیولز (Edsof/TaleemPro/Philsof کے علاوہ):\n📦 منتخب ماڈیولز: ${enabledModules.join('، ') || 'Payroll / Roznamcha Hifz'}\nمزید تفصیل اور ایکٹیویشن کے لیے رابطہ فرمائیں۔`
    : `Dear ${name}, Add-On Software Modules Pricing & Details:\nSelected Modules: ${enabledModules.join(', ') || 'Payroll / Roznamcha Hifz'}\nReply to confirm activation and onboarding.`;
}
