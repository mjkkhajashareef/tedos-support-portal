/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type BillingModel = 'Plan Based' | 'Per Student' | 'Trial';

export type PlanTier = 'Basic' | 'Advance' | 'Premium' | 'Custom';

export type TrainingStage = 'Pending' | 'In Progress' | 'Completed';

export type BillingOperationsStatus =
  | 'Active'
  | 'Trial'
  | 'Hold / Suspended'
  | 'Deactivated'
  | 'Under Migration'
  | 'Suspended'
  | 'On Trial';

export type RecoveryCategory =
  | 'Escalated Recovery (Admin/Manager)'
  | 'Payment Reminding'
  | 'Priority Follow-up'
  | 'Standard Recovery'
  | 'Deactivation Review (Admin)'
  | 'Active / Settled (No Action)';

export type DueCycleState =
  | 'paid'
  | 'due_normal'
  | 'grace_period'
  | 'overdue_suspend';

export interface ClientInteractionEntry {
  id: string;
  clientId: string;
  teId: string;
  clientName: string;
  timestamp: string; // ISO datetime
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  executiveName: string;
  executiveRole: string;
  workType: string;
  outcomeStatus: string;
  nextFollowUpDate?: string;
  detailedSummary: string;
  softwareUsage?: 'Regular User' | 'Not Using' | 'Need Training';
  recoveryAction?: RecoveryCategory | string;
  channel?: 'Call' | 'WhatsApp' | 'Meet' | 'Support Portal' | 'Recovery';
}

export type PaymentTypeOption =
  | 'Setup Fee'
  | 'Monthly Subscription'
  | 'Yearly Subscription'
  | 'Arrears/Recovery';

export type PaymentModeOption =
  | 'Axis Bank Transfer'
  | 'UPI'
  | 'Cash'
  | 'Cheque';

export interface PaymentReceiptRecord {
  id: string;
  receiptNumber: string;
  clientId: string;
  teId: string;
  clientName: string;
  amountPaid: number;
  paymentType: PaymentTypeOption;
  paymentMode: PaymentModeOption;
  transactionRef: string;
  paymentDate: string; // YYYY-MM-DD
  remainingBalanceAfter: number;
  recordedBy: string;
  notes?: string;
  createdAt: string;
}

export type InteraktTemplateKey =
  | 'welcome_new_client'
  | 'payment_receipt'
  | 'payment_reminder_5th_8th'
  | 'service_hold_notice'
  | 'service_restored_notice';

export interface InteraktTemplateMapping {
  key: InteraktTemplateKey;
  labelEn: string;
  labelUr: string;
  templateName: string;
  languageCode: 'en' | 'ur' | 'hi';
  variableMapping: string[];
  descriptionEn: string;
  descriptionUr: string;
}

export type OverServiceWorkflowStage =
  | '1. Requirement Captured (Support)'
  | '2. Docs / KYC Collected'
  | '3. Pending Manager Purchase'
  | '4. Active & Live'
  | '5. Renewal Due / Expired';

export type DltSmsServiceStatus =
  | 'Not Taken'
  | 'Requirement Requested'
  | 'Pending Manager Purchase'
  | 'Active & Live'
  | 'Renewal Due';

export type PaymentGatewayServiceStatus =
  | 'Not Taken'
  | 'KYC Pending'
  | 'Pending Manager Approval'
  | 'Active & Live';

export type WhatsappApiServiceStatus =
  | 'Not Taken'
  | 'Docs Shared'
  | 'Pending Manager Purchase'
  | 'Connected & Live'
  | 'Renewal Due';

export type WebsiteCategoryType =
  | 'None'
  | 'Free Basic Website (Included in Advance/Premium)'
  | 'Paid Custom Website';

export type WebsitePagesOption =
  | 'None'
  | '1-Page Basic'
  | '3-Page'
  | '5-Page'
  | 'Dynamic Portal';

export interface DltSmsServiceConfig {
  enabled: boolean;
  status: DltSmsServiceStatus;
  operator: string;
  entityId: string;
  senderHeader: string;
  smsPlanCredits: string;
  amountPaid: number;
  purchaseDate: string;
  nextRenewalDate: string;
}

export interface PaymentGatewayServiceConfig {
  enabled: boolean;
  status: PaymentGatewayServiceStatus;
  provider: 'Razorpay' | 'Easebuzz' | 'PhonePe' | 'PayU' | 'Other';
  merchantId: string;
  setupAnnualCharge: number;
  activationDate: string;
  nextRenewalDate: string;
}

export interface WhatsappApiServiceConfig {
  enabled: boolean;
  status: WhatsappApiServiceStatus;
  provider: 'Interakt' | 'Meta Cloud Direct' | 'AiSensy' | 'Other';
  wabaNumber: string;
  planTier: string;
  chargeAmount: number;
  billingCycle: 'Monthly' | 'Yearly';
  startDate: string;
  nextRenewalDate: string;
}

export interface WebsiteHostingServiceConfig {
  enabled: boolean;
  category: WebsiteCategoryType;
  pages: WebsitePagesOption;
  websitePrice: number;
  orderDeliveryDate: string;
  domainName: string;
  domainRegistrar: string;
  domainRenewalDate: string;
  hostingPlan: string;
  hostingRenewalDate: string;
  liveWebsiteUrl: string;
}

export interface AddonSoftwareModuleEntry {
  id: string;
  name: string;
  enabled: boolean;
  status: 'Not Taken' | 'Requirement Requested' | 'Pending Manager Purchase' | 'Active & Live' | 'Renewal Due';
  price: number;
  purchaseDate: string;
  nextRenewalDate: string;
  customNotes?: string;
}

export type OverServiceFilterTab =
  | 'ALL'
  | 'PENDING_MANAGER'
  | 'FREE_WEBSITES'
  | 'PAID_WEBSITES'
  | 'DLT_SMS'
  | 'ADDON_SOFTWARE'
  | 'RENEWALS_15_DAYS';
