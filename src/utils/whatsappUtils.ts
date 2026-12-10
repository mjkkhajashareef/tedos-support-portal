/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { InteraktTemplateKey, InteraktTemplateMapping } from '../types';

export type ClientSoftwareBrand = 'TALEEMPRO' | 'EDSOF' | 'PHILSOF';

export interface InteraktConfig {
  enabled: boolean;
  apiKey: string;
  hasApiKey?: boolean;
  maskedApiKey?: string;
  keySource?: 'env' | 'server' | 'none';
  senderNumber: string;
  companyDisplayName: string;
  defaultLanguageMode: 'auto' | 'ur' | 'en';
  templates?: InteraktTemplateMapping[];
  lastTestedAt?: string | null;
  lastTestStatus?: 'idle' | 'success' | 'failed';
  lastTestMessage?: string;
}

export const DEFAULT_INTERAKT_CONFIG: InteraktConfig = {
  enabled: true,
  apiKey: '',
  hasApiKey: false,
  maskedApiKey: '',
  keySource: 'none',
  senderNumber: '+91 9063807153',
  companyDisplayName: 'Techno Evident / TaleemPro Official',
  defaultLanguageMode: 'auto',
  templates: [],
  lastTestedAt: null,
  lastTestStatus: 'idle',
  lastTestMessage: ''
};

export function detectClientBrand(client?: {
  name?: string;
  company?: string;
  department?: string;
  plan?: string;
  notes?: string;
}): ClientSoftwareBrand {
  if (!client) return 'TALEEMPRO';
  const combined = `${client.department || ''} ${client.plan || ''} ${client.name || ''} ${client.company || ''} ${client.notes || ''}`.toLowerCase();
  if (combined.includes('edsof') || combined.includes('ed-sof') || combined.includes('ed sof')) return 'EDSOF';
  if (combined.includes('philsof') || combined.includes('phil-sof') || combined.includes('phil sof')) return 'PHILSOF';
  return 'TALEEMPRO';
}

export function sanitizePhoneNumber(phone: string): string {
  if (!phone) return '';
  let cleaned = phone.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+')) cleaned = cleaned.substring(1);

  if (cleaned.startsWith('91') || cleaned.startsWith('92') || cleaned.startsWith('966')) {
    return cleaned;
  }
  if (cleaned.startsWith('0') && cleaned.length === 11) {
    const rest = cleaned.substring(1);
    return (rest.startsWith('3') ? '92' : '91') + rest;
  }
  if (cleaned.length === 10) {
    return (cleaned.startsWith('3') ? '92' : '91') + cleaned;
  }
  return cleaned.length > 6 ? `91${cleaned}` : cleaned;
}

export function formatInteraktPhone(rawPhone: string): { countryCode: string; phoneNumber: string; fullNumber: string } {
  const cleaned = sanitizePhoneNumber(rawPhone);
  if (cleaned.startsWith('92')) {
    return { countryCode: '+92', phoneNumber: cleaned.substring(2), fullNumber: `+${cleaned}` };
  }
  if (cleaned.startsWith('966')) {
    return { countryCode: '+966', phoneNumber: cleaned.substring(3), fullNumber: `+${cleaned}` };
  }
  if (cleaned.startsWith('91')) {
    return { countryCode: '+91', phoneNumber: cleaned.substring(2), fullNumber: `+${cleaned}` };
  }
  return { countryCode: '+91', phoneNumber: cleaned, fullNumber: `+91${cleaned}` };
}

export function normalizeIndianPhone(phone?: string): string {
  return sanitizePhoneNumber(phone || '');
}

export function buildWaMeUrl(phone?: string, message?: string): string {
  const cleanPhone = sanitizePhoneNumber(phone || '');
  const encodedText = encodeURIComponent((message || '').trim());
  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
}

export interface BrandedMessageOptions {
  client?: {
    name?: string;
    company?: string;
    department?: string;
    plan?: string;
    phone?: string;
    googleMapLink?: string;
  };
  type:
    | 'review_link_only'
    | 'review_with_feedback'
    | 'support_followup'
    | 'ticket_alert'
    | 'letterpad'
    | 'training_scheduled'
    | 'backup_verified'
    | 'quick_checkin';
  executiveName?: string;
  customNotes?: string;
  pagesUsed?: string;
  ticketInfo?: { id: string; status: string; issue: string };
  mapUrl?: string;
  forceLanguage?: 'ur' | 'en';
}

export function buildBrandedWhatsAppMessage(options: BrandedMessageOptions): string {
  const brand = detectClientBrand(options.client);
  const clientName = options.client?.company || options.client?.name || (brand === 'TALEEMPRO' ? 'محترم کلائنٹ' : 'Valued Client');
  const exec = options.executiveName || (brand === 'TALEEMPRO' ? 'سپورٹ ایگزیکٹو' : 'Support Executive');
  const mapLink = options.mapUrl || options.client?.googleMapLink || 'https://www.google.com/maps/search/?api=1&query=Techno+Evident+Software+Solutions';
  const pagesUr = options.pagesUsed || 'فیس، داخلہ، حاضری و اکاؤنٹس ماڈیولز';
  const pagesEn = options.pagesUsed || 'Fee, Admissions, Attendance & Accounts Modules';

  if (brand === 'TALEEMPRO' && options.forceLanguage !== 'en') {
    switch (options.type) {
      case 'review_link_only':
        return `السلام علیکم ورحمۃ اللہ، محترم ${clientName}!\nتعلیم پرو (TaleemPro) کسٹمر سپورٹ ٹیم سے رابطہ کرنے کا شکریہ۔\nبرائے مہربانی ہمارے گوگل میپ پر اپنا قیمتی ریویو اور فیڈبیک ضرور شیئر فرمائیں:\n🌐 ریویو لنک: ${mapLink}\n— تعلیم پرو کسٹمر سپورٹ ٹیم (${exec})`;
      case 'review_with_feedback':
        return `السلام علیکم ورحمۃ اللہ، محترم ${clientName}!\nآپ نے تعلیم پرو سافٹ ویئر (${pagesUr}) پر کسٹمر سپورٹ حاصل کی۔ برائے مہربانی یہ ریویو گوگل میپ پر پوسٹ فرما دیں:\n⭐⭐⭐⭐⭐\n"تعلیم پرو اسکول مینجمنٹ سافٹ ویئر اور ان کی کسٹمر سپورٹ ٹیم بہت شاندار ہے۔"\n🌐 گوگل میپ ریویو لنک: ${mapLink}\n— تعلیم پرو کسٹمر سپورٹ ٹیم`;
      case 'ticket_alert':
        return `السلام علیکم، محترم ${clientName}!\nتعلیم پرو (TaleemPro) سپورٹ پورٹل پر آپ کا ٹکٹ #${options.ticketInfo?.id || ''} درج کر لیا گیا ہے۔\n📋 مسئلہ: ${options.ticketInfo?.issue || options.customNotes || 'تکنیکی معاونت'}\n📌 اسٹیٹس: ${options.ticketInfo?.status || 'زیرِ کارروائی'}\n— تعلیم پرو کسٹمر کیئر`;
      case 'training_scheduled':
        return `السلام علیکم ورحمۃ اللہ، محترم ${clientName}!\nتعلیم پرو (TaleemPro) کے لیے آپ کا اسٹاف ٹریننگ سیشن آج گوگل میٹ کے ذریعے شیڈول ہے۔\nموضوع: ${options.customNotes || 'نئے فیچرز اور فیس و داخلہ ٹریننگ'}\n— تعلیم پرو ٹریننگ ڈیپارٹمنٹ (${exec})`;
      case 'backup_verified':
        return `السلام علیکم ورحمۃ اللہ، محترم ${clientName}!\nتعلیم پرو سپورٹ ٹیم کی جانب سے اطلاع دی جاتی ہے کہ آپ کے سافٹ ویئر کا یومیہ کلاؤڈ بیک اپ کامیابی سے تصدیق کر لیا گیا ہے۔\n— تعلیم پرو ٹیکنیکل آپریشنز`;
      case 'letterpad':
        return `بخدمت جناب ایڈمنسٹریٹر، ${clientName}\nعنوان: تعلیم پرو تکنیکی معائنہ و سروس رپورٹ\nخلاصہ: ${options.customNotes || 'سسٹم معمول کے مطابق مکمل فعال اور محفوظ ہے۔'}\n— تعلیم پرو کسٹمر سروس ڈیپارٹمنٹ`;
      case 'quick_checkin':
      case 'support_followup':
      default:
        return `السلام علیکم ورحمۃ اللہ، محترم ${clientName}!\nتعلیم پرو سپورٹ ٹیم کی جانب سے یہ فالو اپ رابطہ ہے۔ کیا سافٹ ویئر میں تمام امور درست چل رہے ہیں؟\n— تعلیم پرو کسٹمر سپورٹ ٹیم (${exec})`;
    }
  }

  if (brand === 'EDSOF' || options.forceLanguage === 'en') {
    switch (options.type) {
      case 'review_link_only':
        return `Hello ${clientName}!\nThank you for connecting with your Edsof Support Team. Share your feedback on Google Maps:\n🌐 Review Link: ${mapLink}\n— Your Edsof Customer Support Team (${exec})`;
      case 'review_with_feedback':
        return `Hello ${clientName}!\nThank you for using Edsof (${pagesEn}). Here is a quick draft you can share on Google:\n⭐⭐⭐⭐⭐\n"Edsof software solutions and support team provide outstanding assistance."\n🌐 Link: ${mapLink}\n— Your Edsof Support Team`;
      case 'ticket_alert':
        return `Dear ${clientName},\nSupport ticket #${options.ticketInfo?.id || ''} is registered.\nSubject: ${options.ticketInfo?.issue || options.customNotes || 'Technical Assistance'}\nStatus: ${options.ticketInfo?.status || 'In Progress'}\n— Your Edsof Customer Care`;
      case 'training_scheduled':
        return `Hello ${clientName}!\nYour Edsof staff training session is scheduled for today via Google Meet.\nTopic: ${options.customNotes || 'Core Modules Training'}\n— Your Edsof Training Team (${exec})`;
      case 'backup_verified':
        return `Hello ${clientName}!\nWe have verified your daily cloud backup and system database health status.\n— Your Edsof Technical Operations`;
      case 'letterpad':
        return `OFFICIAL SERVICE REPORT — EDSOF SOLUTIONS\nTo: ${clientName}\nSummary: ${options.customNotes || 'All operational modules verified and functioning properly.'}\n— Your Edsof Customer Success Team`;
      case 'quick_checkin':
      case 'support_followup':
      default:
        return `Hello ${clientName}!\nFollow-up check-in from your Edsof Support Team. Let us know if you need any assistance or training.\n— Your Edsof Support Team (${exec})`;
    }
  }

  switch (options.type) {
    case 'review_link_only':
      return `Hello ${clientName}!\nThank you for using Philsof Enterprise Software.\n🌐 Google Map Link: ${mapLink}\n— Philsof Technical Support (${exec})`;
    case 'review_with_feedback':
      return `Hello ${clientName}!\nReview draft for Philsof (${pagesEn}):\n"Philsof software and support are highly dependable."\n🌐 Link: ${mapLink}\n— Philsof Software Support`;
    case 'ticket_alert':
      return `Dear ${clientName},\nPhilsof Ticket #${options.ticketInfo?.id || ''} is ${options.ticketInfo?.status || 'In Progress'}.\nIssue: ${options.ticketInfo?.issue || options.customNotes || 'System Support'}\n— Philsof Client Desk`;
    case 'training_scheduled':
      return `Hello ${clientName}!\nPhilsof Enterprise Software staff training is scheduled today via Google Meet.\n— Philsof Training Team`;
    case 'backup_verified':
      return `Hello ${clientName}!\nPhilsof Operations verified your daily cloud backup and database health.\n— Philsof Technical Operations`;
    case 'letterpad':
      return `OFFICIAL MEMORANDUM — PHILSOF SOFTWARE\nTo: ${clientName}\nSummary: ${options.customNotes || 'All modules inspected and functioning properly.'}\n— Philsof Technical Department`;
    case 'quick_checkin':
    case 'support_followup':
    default:
      return `Hello ${clientName}!\nRoutine follow-up from Philsof Support Team. Let us know if you need any assistance.\n— Philsof Support Desk (${exec})`;
  }
}

export function triggerNonBlockingWhatsAppLink(phone?: string, message?: string): string {
  const url = buildWaMeUrl(phone, message);
  if (typeof document !== 'undefined') {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
  return url;
}

export function openWhatsAppChat(options: { phone?: string; message?: string }): string {
  return triggerNonBlockingWhatsAppLink(options?.phone, options?.message);
}

export async function fetchInteraktConfig(): Promise<InteraktConfig> {
  try {
    const res = await fetch('/api/interakt/config');
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.config) {
        localStorage.setItem('TEDOS_INTERAKT_CONFIG', JSON.stringify(data.config));
        return data.config;
      }
    }
  } catch (err) {
    console.warn('Failed to fetch Interakt config:', err);
  }
  try {
    const cached = localStorage.getItem('TEDOS_INTERAKT_CONFIG');
    if (cached) return JSON.parse(cached);
  } catch {}
  return DEFAULT_INTERAKT_CONFIG;
}

export async function saveInteraktConfig(incoming: Partial<InteraktConfig>): Promise<InteraktConfig> {
  try {
    const res = await fetch('/api/interakt/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(incoming)
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.config) {
        localStorage.setItem('TEDOS_INTERAKT_CONFIG', JSON.stringify(data.config));
        return data.config;
      }
    }
  } catch (err) {
    console.warn('Failed to save Interakt config:', err);
  }
  const merged = { ...DEFAULT_INTERAKT_CONFIG, ...incoming, apiKey: '' };
  localStorage.setItem('TEDOS_INTERAKT_CONFIG', JSON.stringify(merged));
  return merged;
}

export async function testInteraktConnection(
  apiKey: string,
  testPhone?: string
): Promise<{ success: boolean; message: string; status?: number; data?: any }> {
  try {
    const res = await fetch('/api/interakt/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey, testPhone })
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err?.message || 'Network error testing Interakt API.' };
  }
}

export interface InteraktSendParams {
  phoneNumber: string;
  message: string;
  clientName?: string;
  clientBrand?: ClientSoftwareBrand;
  templateKey?: InteraktTemplateKey;
  templateName?: string;
  templateValues?: string[];
  languageCode?: string;
}

export interface InteraktSendResult {
  success: boolean;
  simulated?: boolean;
  messageId?: string;
  senderNumber?: string;
  channel?: 'INTERAKT_CENTRAL_WABA' | 'FALLBACK_WHATSAPP_WEB';
  fallbackUrl?: string;
  message?: string;
  error?: string;
}

export async function sendInteraktMessage(params: InteraktSendParams): Promise<InteraktSendResult> {
  const fallbackUrl = buildWaMeUrl(params.phoneNumber, params.message);
  try {
    const res = await fetch('/api/whatsapp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    const data = await res.json();
    return { ...data, fallbackUrl: data.fallbackUrl || fallbackUrl };
  } catch (err: any) {
    return {
      success: false,
      channel: 'FALLBACK_WHATSAPP_WEB',
      error: err?.message || 'Failed to dispatch via Interakt API',
      fallbackUrl
    };
  }
}
