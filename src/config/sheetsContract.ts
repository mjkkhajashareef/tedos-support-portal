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

export const GOOGLE_SHEET_TABS = {
  PLAN_BASED: "Plan Based Client's",
  PER_STUDENT: "Per Student Client's",
  TRIAL_CLIENTS: 'Trial Clients',
  HOLD_CLIENTS: "Hold Client's",
  REMOVED_CLIENTS: 'Removed Clients',
  SUPPORT_CLIENTS: 'Support Clients',
  DAILY_WORK_LOG: 'Daily Work Log',
  FOLLOW_UP_TRACKER: 'Follow-up Tracker',
} as const;

/**
 * Columns powered by Google Sheets ARRAYFORMULA in Master Billing Script V16.2.
 * Never write literal values to these columns or sheet calculations trigger #REF!
 */
export const FORBIDDEN_FORMULA_COLUMNS: Record<string, readonly string[]> = {
  [GOOGLE_SHEET_TABS.PLAN_BASED]: ['N', 'Q', 'R', 'T', 'V'],
  [GOOGLE_SHEET_TABS.PER_STUDENT]: ['M', 'N', 'P', 'R', 'T'],
};

const FORBIDDEN_FIELD_KEYS_BY_TAB: Record<string, readonly string[]> = {
  [GOOGLE_SHEET_TABS.PLAN_BASED]: [
    'N', 'Q', 'R', 'T', 'V',
    'colN', 'colQ', 'colR', 'colT', 'colV',
    'columnN', 'columnQ', 'columnR', 'columnT', 'columnV',
    'calculatedTotal', 'formulaBalance', 'arrayTotal'
  ],
  [GOOGLE_SHEET_TABS.PER_STUDENT]: [
    'M', 'N', 'P', 'R', 'T',
    'colM', 'colN', 'colP', 'colR', 'colT',
    'columnM', 'columnN', 'columnP', 'columnR', 'columnT',
    'calculatedTotal', 'formulaBalance', 'arrayTotal'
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
  const forbiddenFields = new Set([
    ...(FORBIDDEN_FIELD_KEYS_BY_TAB[tab] || []),
    ...forbiddenLetters,
    ...forbiddenLetters.map(l => `col${l}`),
    ...forbiddenLetters.map(l => `column${l}`),
    ...forbiddenLetters.map(l => `Column ${l}`),
    ...forbiddenLetters.map(l => `Column_${l}`),
  ]);

  const sanitized: Record<string, any> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (forbiddenFields.has(key)) continue;
    if (typeof value === 'string' && value.trim().startsWith('=')) continue;
    sanitized[key] = value;
  }
  sanitized.formulaSafe = true;
  sanitized.skipFormulaColumns = forbiddenLetters;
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
