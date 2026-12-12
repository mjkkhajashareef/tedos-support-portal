/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BillingModel, BillingOperationsStatus, RecoveryCategory } from '../types/operations';

export type RecordState = 'Active' | 'Pending' | 'Synced' | 'Conflict' | 'Archived';
export type SyncMode = 'Push' | 'Pull' | 'TwoWay' | 'Delta';
export type ConflictResolutionStrategy = 'ClientWins' | 'ServerWins' | 'ManualMerge' | 'FormulaProtected';

export interface FieldMapping {
  entityField: string;
  sheetHeader: string;
  columnLetter?: string;
  formulaOwned?: boolean;
}

export const MASTER_CLIENT_SHEET_ID = '1wAMf2iHhJTed1mQgcgx-ZjmVmqV2WyW5qZwg7KYbd4g';
export const SUPPORT_CONTROL_SHEET_ID = '1Tou-ZJPqBShjrAx1jFhyfKlu7FXElbhkZo_9TrTNH94';

export const GOOGLE_SHEET_TABS = {
  PLAN_BASED: "Plan Based Client's",
  PER_STUDENT: "Per Student Client's",
  HOLD_CLIENTS: "Hold Client's",
  REMOVED_CLIENTS: 'Removed Clients',
  TRIAL_CLIENTS: 'Trial Clients',
  TRIAL_LEGACY: 'Trial',
  FOLLOW_UP_TRACKER: 'Follow-up Tracker',
  KPI_DASHBOARD: 'KPI Dashboard',
  SALARY_PERMANENT: 'Salary_Permanent',
  SALARY_FREELANCER: 'Salary_Freelancer',
  SUPPORT_CLIENTS: 'Support Clients',
  DAILY_WORK_LOG: 'Daily Work Log',
  ADDON_WEB_SERVICES: 'Add-on & Web Services',
} as const;

export const MAIN_SHEET_ADDON_SUMMARY_COLUMN = 'Active Add-on Services';

export const ADDON_WEB_SERVICES_HEADERS = [
  'TE ID',
  'Institution Name',
  'Assigned Support',
  'Workflow Stage',
  'DLT SMS Plan & Status',
  'DLT Renewal Date',
  'Payment Gateway & MID',
  'WhatsApp API Plan & Number',
  'WhatsApp Renewal Date',
  'Website Type (Free/Paid)',
  'Pages',
  'Website Price',
  'Purchase Date',
  'Domain Name',
  'Website URL',
  'Domain/Hosting Renewal Date',
  'Add-On Software Modules',
  'Active Add-on Services',
  'Manager Remarks',
] as const;

export const ADDON_SOFTWARE_CATALOG = [
  { id: 'payroll', name: 'Payroll Management', nameUr: 'پے رول مینجمنٹ', defaultPrice: 3000 },
  { id: 'roznamcha_hifz', name: 'Roznamcha Hifz', nameUr: 'روزنامچہ حفظ', defaultPrice: 2500 },
  { id: 'payroll_hifz_combo', name: 'Payroll + Roznamcha Hifz (Both)', nameUr: 'پے رول + روزنامچہ حفظ (دونوں)', defaultPrice: 4800 },
  { id: 'biometric_rfid', name: 'Biometric / RFID Attendance', nameUr: 'بایومیٹرک / آر ایف آئی ڈی حاضری', defaultPrice: 3500 },
  { id: 'library_hostel_erp', name: 'Library / Hostel / Kitchen ERP', nameUr: 'لائبریری / ہاسٹل / کچن ماڈیول', defaultPrice: 3000 },
  { id: 'custom_addon', name: 'Custom Add-On Software', nameUr: 'کسٹم ایڈ آن سافٹ ویئر', defaultPrice: 5000 },
] as const;

/**
 * Exact 1-based column indices from Master Billing Script V16.2.
 */
export const V16_2_COLUMN_INDICES = {
  PLAN_BASED: {
    teId: 1,
    institutionName: 2,
    clientName: 3,
    contactClient: 4,
    contactOperator: 5,
    studentCount: 6,
    departments: 9,
    planType: 10,
    formulaSetupRemaining: 14,   // Col N (ARRAYFORMULA)
    formulaMonthsDue: 17,        // Col Q (ARRAYFORMULA)
    formulaSubscriptionDue: 18,  // Col R (ARRAYFORMULA)
    formulaTotalOutstanding: 20, // Col T (ARRAYFORMULA)
    formulaPaymentStatus: 22,    // Col V (ARRAYFORMULA)
    relationshipValue: 23,       // Col W
    softwareUrl: 24,             // Col X
    assignedSupport: 30,         // Col AD
    supportSummary: 31,          // Col AE
    lastContactDate: 32,         // Col AF
    nextFollowUpDate: 33,        // Col AG
    currentStatus: 34,           // Col AH
    softwareUsage: 35,           // Col AI
    reasonNotUsing: 36,          // Col AJ
    managerNotes: 37,            // Col AK
    satisfactionStatus: 38,      // Col AL
    lifecycleRequest: 39,        // Col AM (Active / Hold / Deactivate)
    recoveryAction: 40,          // Col AN
    overallSatisfactionKpi: 41,  // Col AO
  },
  PER_STUDENT: {
    teId: 1,
    institutionName: 2,
    clientName: 3,
    contactClient: 4,
    contactOperator: 5,
    studentCount: 6,
    departments: 9,
    formulaBudgetMonthly: 13,    // Col M (ARRAYFORMULA)
    formulaBudgetYearly: 14,     // Col N (ARRAYFORMULA)
    formulaDueMonths: 16,        // Col P (ARRAYFORMULA)
    formulaTotalOutstanding: 18, // Col R (ARRAYFORMULA)
    formulaPaymentStatus: 20,    // Col T (ARRAYFORMULA)
    relationshipValue: 21,       // Col U
    softwareUrl: 22,             // Col V
    assignedSupport: 28,         // Col AB
    supportSummary: 29,          // Col AC
    lastContactDate: 30,         // Col AD
    nextFollowUpDate: 31,        // Col AE
    currentStatus: 32,           // Col AF
    softwareUsage: 33,           // Col AG
    reasonNotUsing: 34,          // Col AH
    managerNotes: 35,            // Col AI
    satisfactionStatus: 36,      // Col AJ
    lifecycleRequest: 37,        // Col AK (Active / Hold / Deactivate)
    recoveryAction: 38,          // Col AL
  },
  SUPPORT_CLIENTS: {
    teId: 1,
    institutionName: 2,
    clientName: 3,
    contactClient: 4,
    contactOperator: 5,
    assignedSupport: 6,
    departments: 7,
    planType: 8,
    relationshipValue: 9,
    studentCount: 10,
    softwareUrl: 11,
    currentStatus: 12,
    softwareUsage: 13,
    reasonNotUsing: 14,
    lastCallDate: 15,
    callStatus: 16,
    nextFollowUpDate: 17,
    previousCallDate: 18,
    lastWorkSummary: 19,
    formulaKpiPercent: 20,
    satisfactionStatus: 21,
    formulaMonthlyIncentive: 22,
    formulaFollowUpStatus: 23,   // Col W (Formula)
    managerNotes: 24,
  },
  DAILY_WORK_LOG: {
    date: 1,
    supportName: 2,
    issueCategory: 3,
    teId: 4,
    clientName: 5,
    workType: 6,
    status: 7,
    summary: 8,
    proofLink: 9,
    startTime: 10,
    endTime: 11,
    duration: 12,
    remarksClient: 13,
    syncStatus: 14,
    nextFollowUpDate: 15,
    actionRequired: 16,
    managerRemark: 17,
    cooRemark: 18,
    note: 19,
  },
} as const;

export {
  DAILY_WORK_LOG_V16_4_HEADERS,
  SUPPORT_CLIENTS_V16_4_HEADERS,
  V16_4_PROOF_POLICY,
  evaluateWorkLogProofPolicy,
} from './supportPolicyContract';
export type { WorkLogProofPolicyResult } from './supportPolicyContract';

/**
 * Columns powered by Google Sheets ARRAYFORMULA in Master Billing Script V16.2 & Support V16.4.
 * Never write literal values to these columns or sheet calculations trigger #REF!
 */
export const FORBIDDEN_FORMULA_COLUMNS: Record<string, readonly string[]> = {
  [GOOGLE_SHEET_TABS.PLAN_BASED]: ['N', 'Q', 'R', 'T', 'V'],
  [GOOGLE_SHEET_TABS.PER_STUDENT]: ['M', 'N', 'P', 'R', 'T'],
  [GOOGLE_SHEET_TABS.HOLD_CLIENTS]: ['N', 'Q', 'R', 'T', 'V'],
  [GOOGLE_SHEET_TABS.TRIAL_CLIENTS]: ['M', 'N', 'P', 'R', 'T'],
  [GOOGLE_SHEET_TABS.TRIAL_LEGACY]: ['M', 'N', 'P', 'R', 'T'],
  [GOOGLE_SHEET_TABS.SUPPORT_CLIENTS]: ['T', 'V', 'W'],
  [GOOGLE_SHEET_TABS.DAILY_WORK_LOG]: [],
  'Ticket Rase': [],
  'Form responses 1': [],
};

export const FORBIDDEN_FORMULA_COLUMN_NUMBERS: Record<string, readonly number[]> = {
  [GOOGLE_SHEET_TABS.PLAN_BASED]: [14, 17, 18, 20, 22],
  [GOOGLE_SHEET_TABS.PER_STUDENT]: [13, 14, 16, 18, 20],
  [GOOGLE_SHEET_TABS.HOLD_CLIENTS]: [14, 17, 18, 20, 22],
  [GOOGLE_SHEET_TABS.TRIAL_CLIENTS]: [13, 14, 16, 18, 20],
  [GOOGLE_SHEET_TABS.TRIAL_LEGACY]: [13, 14, 16, 18, 20],
  [GOOGLE_SHEET_TABS.SUPPORT_CLIENTS]: [20, 22, 23],
  [GOOGLE_SHEET_TABS.DAILY_WORK_LOG]: [],
  'Ticket Rase': [],
  'Form responses 1': [],
};

const FORBIDDEN_FIELD_KEYS_BY_TAB: Record<string, readonly string[]> = {
  [GOOGLE_SHEET_TABS.PLAN_BASED]: [
    'N', 'Q', 'R', 'T', 'V',
    'colN', 'colQ', 'colR', 'colT', 'colV',
    'columnN', 'columnQ', 'columnR', 'columnT', 'columnV',
    'col14', 'col17', 'col18', 'col20', 'col22',
    'calculatedTotal', 'formulaBalance', 'arrayTotal',
  ],
  [GOOGLE_SHEET_TABS.PER_STUDENT]: [
    'M', 'N', 'P', 'R', 'T',
    'colM', 'colN', 'colP', 'colR', 'colT',
    'columnM', 'columnN', 'columnP', 'columnR', 'columnT',
    'col13', 'col14', 'col16', 'col18', 'col20',
    'calculatedTotal', 'formulaBalance', 'arrayTotal',
  ],
};

export function resolveSheetTabForBillingModel(model?: BillingModel): string {
  if (model === 'Per Student') return GOOGLE_SHEET_TABS.PER_STUDENT;
  if (model === 'Trial') return GOOGLE_SHEET_TABS.TRIAL_CLIENTS;
  return GOOGLE_SHEET_TABS.PLAN_BASED;
}

export function resolveSheetTabForLifecycle(
  lifecycle: BillingOperationsStatus | string,
  billingModel?: BillingModel
): string {
  const norm = (lifecycle || '').toLowerCase();
  if (norm.includes('hold') || norm.includes('suspend')) return GOOGLE_SHEET_TABS.HOLD_CLIENTS;
  if (norm.includes('deactivat') || norm.includes('remov')) return GOOGLE_SHEET_TABS.REMOVED_CLIENTS;
  if (norm.includes('trial')) return GOOGLE_SHEET_TABS.TRIAL_CLIENTS;
  return resolveSheetTabForBillingModel(billingModel);
}

/**
 * Strips any column letters or formula-owned aliases before dispatching payloads to GAS.
 */
export function stripFormulaColumns<T extends Record<string, any>>(
  payload: T,
  sheetTab?: string
): Record<string, any> {
  if (!payload || typeof payload !== 'object') return {};
  const tab = sheetTab || payload.targetSheet || payload.sheetName || payload.tab || '';
  const forbiddenLetters = FORBIDDEN_FORMULA_COLUMNS[tab] || ['M', 'N', 'P', 'Q', 'R', 'T', 'V'];
  const forbiddenNums = FORBIDDEN_FORMULA_COLUMN_NUMBERS[tab] || [13, 14, 16, 17, 18, 20, 22];
  const baseKeys = FORBIDDEN_FIELD_KEYS_BY_TAB[tab] || [];
  const forbiddenFields = new Set([
    ...baseKeys,
    ...forbiddenLetters,
    ...forbiddenLetters.map(l => `col${l}`),
    ...forbiddenLetters.map(l => `column${l}`),
    ...forbiddenLetters.map(l => `Column ${l}`),
    ...forbiddenLetters.map(l => `Column_${l}`),
    ...forbiddenNums.map(n => `col${n}`),
  ]);

  const sanitized: Record<string, any> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (forbiddenFields.has(key)) continue;
    if (typeof value === 'string' && value.trim().startsWith('=')) continue;
    sanitized[key] = value;
  }
  sanitized.formulaSafe = true;
  sanitized.skipFormulaColumns = forbiddenLetters;
  sanitized.skipFormulaColumnIndices = forbiddenNums;
  return sanitized;
}

export const RECOVERY_CATEGORIES: readonly RecoveryCategory[] = [
  'Escalated Recovery (Admin/Manager)',
  'Payment Reminding',
  'Priority Follow-up',
  'Standard Recovery',
  'Deactivation Review (Admin)',
  'Active / Settled (No Action)',
] as const;

/**
 * Exact V16.2 Sheet Dropdown Labels written into Recovery Action column (AN / AL).
 */
export const V16_2_RECOVERY_DROPDOWN_LABELS = {
  DEACTIVATION_REVIEW: '🛑 Deactivation Review (Admin)',
  ESCALATED_RECOVERY: '🚨 Escalated Recovery (Admin/Manager)',
  PAYMENT_REMINDING: '🟡 Payment Reminding',
  PRIORITY_FOLLOW_UP: '🔴 Priority Follow-up',
  STANDARD_RECOVERY: '🟠 Standard Recovery',
  SETTLED: '🟢 Settled (No Action)',
  ACTIVE: '🟢 Active (No Action)',
} as const;

export function resolveV16_2RecoveryDropdown(
  satStatus?: string,
  lifeStatus?: string,
  billStatus?: string,
  tabName?: string
): string {
  const sat = String(satStatus || '').toLowerCase();
  const life = String(lifeStatus || '').toLowerCase();
  const bill = String(billStatus || '').toLowerCase();
  const tab = String(tabName || '').toLowerCase();

  if (life.includes('deactivate') || sat.includes('deactivate')) {
    return V16_2_RECOVERY_DROPDOWN_LABELS.DEACTIVATION_REVIEW;
  }
  if (sat.includes('techno') || sat.includes('technical') || sat.includes('escalat') || sat.includes('unhappy') || sat.includes('company')) {
    return V16_2_RECOVERY_DROPDOWN_LABELS.ESCALATED_RECOVERY;
  }
  if (bill.includes('unpaid') || bill.includes('pending') || bill.includes('due') || bill.includes('overdue') || bill.includes('remind') || sat.includes('payment')) {
    return V16_2_RECOVERY_DROPDOWN_LABELS.PAYMENT_REMINDING;
  }
  if (life.includes('hold') || tab.includes('hold') || sat.includes('training') || sat.includes('operator') || sat.includes('priority')) {
    return V16_2_RECOVERY_DROPDOWN_LABELS.PRIORITY_FOLLOW_UP;
  }
  if (sat.includes('not answering') || sat.includes('not working') || tab.includes('trial')) {
    return V16_2_RECOVERY_DROPDOWN_LABELS.STANDARD_RECOVERY;
  }
  if (bill.includes('settled') || bill.includes('paid') || sat.includes('settled')) {
    return V16_2_RECOVERY_DROPDOWN_LABELS.SETTLED;
  }
  if (sat.includes('happy') || sat.includes('working') || life.includes('active')) {
    return V16_2_RECOVERY_DROPDOWN_LABELS.ACTIVE;
  }
  return V16_2_RECOVERY_DROPDOWN_LABELS.ACTIVE;
}

export const SUPPORT_EXECUTIVE_ROSTER = [
  'Sumayya',
  'Haneef',
  'Farman',
  'Umar Farooq',
  'Nishat Fatima',
  'Sumayya Medak',
  'MMFI',
] as const;

export const INSTITUTION_DEPARTMENT_TAGS = [
  'Hifz',
  'Aalimiyat',
  'School',
  'Hostel',
  'NGO',
] as const;
