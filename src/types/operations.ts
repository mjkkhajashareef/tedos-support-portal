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
