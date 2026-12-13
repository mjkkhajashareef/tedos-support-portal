/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Mission500RenewalSeverity = 'free_year1' | 'active_paid' | 'due_soon' | 'overdue' | 'excluded';

export interface Mission500Project {
  id: string;
  projectId: string;
  leadId: string;
  institutionName: string;
  institutionNameUr?: string;
  contactPerson: string;
  authorizedPersonUr?: string;
  phone: string;
  city: string;
  executive: string;
  packagePlan: string;
  packageFee: number;
  advancePaid: number;
  remaining50Paid: number;
  developerStage: string;
  managerStage: string;
  domainName: string;
  updatedAt: string;
  // 4 appended post-delivery columns on Projects_Pipeline
  launchDate: string;
  domainRenewalDate: string;
  nextHostingRenewalDate: string;
  hostingRenewalStatus: string;
  // Enriched from Closed_Deals_Ledger & MOUs_Registry
  mouReference?: string;
  dealValue?: number;
  hostingCost?: number;
  paymentStatus?: string;
  refundStatus?: string;
  // Local receipt metadata
  lastRenewalReceiptNo?: string;
  lastRenewalPaidOn?: string;
}

export interface Mission500RenewalEvaluation {
  isExcluded: boolean;
  exclusionReason: string | null;
  monthsSinceLaunch: number;
  isYearOneFree: boolean;
  annualRenewalFee: number;
  computedNextHostingRenewalDate: string;
  computedDomainRenewalDate: string;
  hostingDaysRemaining: number | null;
  domainDaysRemaining: number | null;
  earliestDaysRemaining: number | null;
  severity: Mission500RenewalSeverity;
  badgeEn: string;
  badgeUr: string;
  badgeClass: string;
  alertLabelEn: string | null;
  alertLabelUr: string | null;
}

export interface Mission500RenewalReceiptPayload {
  projectId: string;
  leadId?: string;
  institutionName: string;
  domainName?: string;
  mouReference?: string;
  phone?: string;
  amountPaid: number;
  paymentMode: string;
  transactionRef?: string;
  paymentDate: string;
  recordedBy: string;
  notes?: string;
  currentNextHostingRenewalDate?: string;
  launchDate?: string;
  domainRenewalDate?: string;
}

export interface Mission500RenewalReceipt {
  id: string;
  receiptNumber: string;
  projectId: string;
  institutionName: string;
  domainName: string;
  mouReference: string;
  amountPaid: number;
  paymentMode: string;
  transactionRef: string;
  paymentDate: string;
  newNextHostingRenewalDate: string;
  hostingRenewalStatus: string;
  recordedBy: string;
  createdAt: string;
  sheetSynced: boolean;
  sheetMessage: string;
}
