/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GOOGLE_SHEET_TABS } from './sheetsContract';

export interface ColumnMapping {
  field: string;
  columnLetter: string; // e.g. 'A', 'B', 'AN'
  colIndex1Based?: number;
  headerName: string;
  formulaProtected?: boolean;
}

export interface SheetMappingConfig {
  sheetName: string;
  columns: ColumnMapping[];
}

function columnLetterToNumber(letter: string): number {
  let num = 0;
  const clean = letter.toUpperCase().trim();
  for (let i = 0; i < clean.length; i++) {
    num = num * 26 + (clean.charCodeAt(i) - 64);
  }
  return num;
}

/**
 * Global spreadsheet column mapping configuration aligned with Master Script V16.2 + V16.5.
 */
export const SHEETS_MAPPING_CONFIG: Record<string, SheetMappingConfig> = {
  PLAN_BASED_CLIENTS: {
    sheetName: GOOGLE_SHEET_TABS.PLAN_BASED,
    columns: [
      { field: 'teId', columnLetter: 'A', colIndex1Based: 1, headerName: 'TE ID' },
      { field: 'clientName', columnLetter: 'B', colIndex1Based: 2, headerName: 'Institution Name' },
      { field: 'contactName', columnLetter: 'C', colIndex1Based: 3, headerName: 'Client Name' },
      { field: 'clientPhone', columnLetter: 'D', colIndex1Based: 4, headerName: 'Contact Client' },
      { field: 'operatorPhone', columnLetter: 'E', colIndex1Based: 5, headerName: 'Contact Operator' },
      { field: 'studentCount', columnLetter: 'F', colIndex1Based: 6, headerName: 'No Of Student' },
      { field: 'department', columnLetter: 'I', colIndex1Based: 9, headerName: 'Departments' },
      { field: 'plan', columnLetter: 'J', colIndex1Based: 10, headerName: 'Client Type (Plans)' },
      { field: 'setupRemaining', columnLetter: 'N', colIndex1Based: 14, headerName: 'Setup remaining', formulaProtected: true },
      { field: 'monthsDue', columnLetter: 'Q', colIndex1Based: 17, headerName: 'Months Due', formulaProtected: true },
      { field: 'subscriptionDue', columnLetter: 'R', colIndex1Based: 18, headerName: 'Subscription Due', formulaProtected: true },
      { field: 'totalOutstanding', columnLetter: 'T', colIndex1Based: 20, headerName: 'Total Outstanding', formulaProtected: true },
      { field: 'paymentStatus', columnLetter: 'V', colIndex1Based: 22, headerName: 'Payment Status', formulaProtected: true },
      { field: 'relationshipValue', columnLetter: 'W', colIndex1Based: 23, headerName: 'Relationship Value' },
      { field: 'softwareUrl', columnLetter: 'X', colIndex1Based: 24, headerName: 'URL' },
      { field: 'assignedExecutive', columnLetter: 'AD', colIndex1Based: 30, headerName: 'Ref To (Support Assign)' },
      { field: 'specialStatusSummary', columnLetter: 'AE', colIndex1Based: 31, headerName: 'Special Status (Support Team Summary)' },
      { field: 'lastContactDate', columnLetter: 'AF', colIndex1Based: 32, headerName: 'Last Contact Date' },
      { field: 'nextFollowUpDate', columnLetter: 'AG', colIndex1Based: 33, headerName: 'Next Follow-up Date' },
      { field: 'currentStatus', columnLetter: 'AH', colIndex1Based: 34, headerName: 'Current Status' },
      { field: 'softwareUsage', columnLetter: 'AI', colIndex1Based: 35, headerName: 'Software Usage' },
      { field: 'reasonNotUsing', columnLetter: 'AJ', colIndex1Based: 36, headerName: 'Reason (if not using)' },
      { field: 'remarks', columnLetter: 'AK', colIndex1Based: 37, headerName: 'Manager Notes' },
      { field: 'satisfactionStatus', columnLetter: 'AL', colIndex1Based: 38, headerName: 'Satisfaction Status' },
      { field: 'operationsStatus', columnLetter: 'AM', colIndex1Based: 39, headerName: 'Deactivate Request' },
      { field: 'recoveryCategory', columnLetter: 'AN', colIndex1Based: 40, headerName: 'Recovery Action' },
      { field: 'overallSatisfactionKpi', columnLetter: 'AO', colIndex1Based: 41, headerName: 'Overall Satisfaction KPI %', formulaProtected: true },
    ],
  },
  PER_STUDENT_CLIENTS: {
    sheetName: GOOGLE_SHEET_TABS.PER_STUDENT,
    columns: [
      { field: 'teId', columnLetter: 'A', colIndex1Based: 1, headerName: 'TE ID' },
      { field: 'clientName', columnLetter: 'B', colIndex1Based: 2, headerName: 'Institution Name' },
      { field: 'contactName', columnLetter: 'C', colIndex1Based: 3, headerName: 'Client Name' },
      { field: 'clientPhone', columnLetter: 'D', colIndex1Based: 4, headerName: 'Contact Client' },
      { field: 'operatorPhone', columnLetter: 'E', colIndex1Based: 5, headerName: 'Contact Operator' },
      { field: 'studentCount', columnLetter: 'F', colIndex1Based: 6, headerName: 'No Of Student' },
      { field: 'department', columnLetter: 'I', colIndex1Based: 9, headerName: 'Departments' },
      { field: 'budgetMonthly', columnLetter: 'M', colIndex1Based: 13, headerName: 'Budget Monthly', formulaProtected: true },
      { field: 'budgetYearly', columnLetter: 'N', colIndex1Based: 14, headerName: 'Budget Yearly', formulaProtected: true },
      { field: 'monthsDue', columnLetter: 'P', colIndex1Based: 16, headerName: 'Due Months', formulaProtected: true },
      { field: 'totalOutstanding', columnLetter: 'R', colIndex1Based: 18, headerName: 'Total Outstanding', formulaProtected: true },
      { field: 'paymentStatus', columnLetter: 'T', colIndex1Based: 20, headerName: 'Payment Status', formulaProtected: true },
      { field: 'relationshipValue', columnLetter: 'U', colIndex1Based: 21, headerName: 'Relationship Value' },
      { field: 'softwareUrl', columnLetter: 'V', colIndex1Based: 22, headerName: 'URL' },
      { field: 'assignedExecutive', columnLetter: 'AB', colIndex1Based: 28, headerName: 'Ref To (Support Assign)' },
      { field: 'specialStatusSummary', columnLetter: 'AC', colIndex1Based: 29, headerName: 'Special Status (Support Team Summary)' },
      { field: 'lastContactDate', columnLetter: 'AD', colIndex1Based: 30, headerName: 'Last Contact Date' },
      { field: 'nextFollowUpDate', columnLetter: 'AE', colIndex1Based: 31, headerName: 'Next Follow-up Date' },
      { field: 'currentStatus', columnLetter: 'AF', colIndex1Based: 32, headerName: 'Current Status' },
      { field: 'softwareUsage', columnLetter: 'AG', colIndex1Based: 33, headerName: 'Software Usage' },
      { field: 'reasonNotUsing', columnLetter: 'AH', colIndex1Based: 34, headerName: 'Reason (if not using)' },
      { field: 'remarks', columnLetter: 'AI', colIndex1Based: 35, headerName: 'Manager Notes' },
      { field: 'satisfactionStatus', columnLetter: 'AJ', colIndex1Based: 36, headerName: 'Satisfaction Status' },
      { field: 'operationsStatus', columnLetter: 'AK', colIndex1Based: 37, headerName: 'Deactivate Request' },
      { field: 'recoveryCategory', columnLetter: 'AL', colIndex1Based: 38, headerName: 'Recovery Action' },
    ],
  },
  DAILY_WORK_LOGS: {
    sheetName: GOOGLE_SHEET_TABS.DAILY_WORK_LOG,
    columns: [
      { field: 'date', columnLetter: 'A', colIndex1Based: 1, headerName: 'Date' },
      { field: 'executiveName', columnLetter: 'B', colIndex1Based: 2, headerName: 'Support Name' },
      { field: 'category', columnLetter: 'C', colIndex1Based: 3, headerName: 'Issue Category' },
      { field: 'teId', columnLetter: 'D', colIndex1Based: 4, headerName: 'TE ID (Mapping Key)' },
      { field: 'clientName', columnLetter: 'E', colIndex1Based: 5, headerName: 'Client Name' },
      { field: 'workType', columnLetter: 'F', colIndex1Based: 6, headerName: 'Work Type' },
      { field: 'status', columnLetter: 'G', colIndex1Based: 7, headerName: 'Status' },
      { field: 'details', columnLetter: 'H', colIndex1Based: 8, headerName: 'Summary' },
      { field: 'proofLink', columnLetter: 'I', colIndex1Based: 9, headerName: 'Proof Link' },
      { field: 'startTime', columnLetter: 'J', colIndex1Based: 10, headerName: 'Start Time' },
      { field: 'endTime', columnLetter: 'K', colIndex1Based: 11, headerName: 'End Time' },
      { field: 'duration', columnLetter: 'L', colIndex1Based: 12, headerName: 'Duration' },
      { field: 'remarks', columnLetter: 'M', colIndex1Based: 13, headerName: 'Remarks Client' },
      { field: 'syncStatus', columnLetter: 'N', colIndex1Based: 14, headerName: 'Sync Status' },
      { field: 'nextFollowUpDate', columnLetter: 'O', colIndex1Based: 15, headerName: 'Next Follow-up Date' },
      { field: 'actionRequired', columnLetter: 'P', colIndex1Based: 16, headerName: '⚠️ Action Required' },
      { field: 'managerRemark', columnLetter: 'Q', colIndex1Based: 17, headerName: 'Manager Remark' },
      { field: 'cooRemark', columnLetter: 'R', colIndex1Based: 18, headerName: 'COO Remark' },
      { field: 'note', columnLetter: 'S', colIndex1Based: 19, headerName: 'Note' },
    ],
  },
  SUPPORT_CLIENTS: {
    sheetName: GOOGLE_SHEET_TABS.SUPPORT_CLIENTS,
    columns: [
      { field: 'teId', columnLetter: 'A', colIndex1Based: 1, headerName: 'TE ID' },
      { field: 'name', columnLetter: 'B', colIndex1Based: 2, headerName: 'Institution Name' },
      { field: 'clientName', columnLetter: 'C', colIndex1Based: 3, headerName: 'Client Name' },
      { field: 'clientContact', columnLetter: 'D', colIndex1Based: 4, headerName: 'Contact Client' },
      { field: 'operatorContact', columnLetter: 'E', colIndex1Based: 5, headerName: 'Contact Operator' },
      { field: 'assignedSupport', columnLetter: 'F', colIndex1Based: 6, headerName: 'Ref To (Support Assign)' },
      { field: 'department', columnLetter: 'G', colIndex1Based: 7, headerName: 'Departments' },
      { field: 'plan', columnLetter: 'H', colIndex1Based: 8, headerName: 'Client Type (Plans)' },
      { field: 'relationshipValue', columnLetter: 'I', colIndex1Based: 9, headerName: 'Relationship Value' },
      { field: 'studentCount', columnLetter: 'J', colIndex1Based: 10, headerName: 'No Of Student' },
      { field: 'softwareUrl', columnLetter: 'K', colIndex1Based: 11, headerName: 'URL' },
      { field: 'status', columnLetter: 'L', colIndex1Based: 12, headerName: 'Current Status' },
      { field: 'softwareUsage', columnLetter: 'M', colIndex1Based: 13, headerName: 'Software Usage' },
      { field: 'reasonNotUsing', columnLetter: 'N', colIndex1Based: 14, headerName: 'Reason (if not using)' },
      { field: 'lastCallDate', columnLetter: 'O', colIndex1Based: 15, headerName: 'Last Call Date' },
      { field: 'callStatus', columnLetter: 'P', colIndex1Based: 16, headerName: 'Call Status' },
      { field: 'nextFollowUpDate', columnLetter: 'Q', colIndex1Based: 17, headerName: 'Next Follow-up Date' },
      { field: 'previousCallDate', columnLetter: 'R', colIndex1Based: 18, headerName: 'Previous Call Date' },
      { field: 'lastWorkSummary', columnLetter: 'S', colIndex1Based: 19, headerName: 'Last Work Summary' },
      { field: 'kpiPercent', columnLetter: 'T', colIndex1Based: 20, headerName: 'KPI%', formulaProtected: true },
      { field: 'satisfaction', columnLetter: 'U', colIndex1Based: 21, headerName: 'Client Satisfaction' },
      { field: 'monthlyIncentive', columnLetter: 'V', colIndex1Based: 22, headerName: 'Monthly Incentive', formulaProtected: true },
      { field: 'followUpStatusFormula', columnLetter: 'W', colIndex1Based: 23, headerName: 'Next Follow-up Status', formulaProtected: true },
      { field: 'managerNotes', columnLetter: 'X', colIndex1Based: 24, headerName: 'Manager Notes' },
    ],
  },
  FOLLOW_UP_TRACKER: {
    sheetName: GOOGLE_SHEET_TABS.FOLLOW_UP_TRACKER,
    columns: [
      { field: 'teId', columnLetter: 'A', colIndex1Based: 1, headerName: 'TE ID' },
      { field: 'clientName', columnLetter: 'B', colIndex1Based: 2, headerName: 'Institution' },
      { field: 'executiveName', columnLetter: 'C', colIndex1Based: 3, headerName: 'Assigned Support' },
      { field: 'lastContactDate', columnLetter: 'D', colIndex1Based: 4, headerName: 'Last Contact' },
      { field: 'scheduledDate', columnLetter: 'E', colIndex1Based: 5, headerName: 'Next Follow-up' },
      { field: 'daysPending', columnLetter: 'F', colIndex1Based: 6, headerName: 'Days Pending' },
      { field: 'status', columnLetter: 'G', colIndex1Based: 7, headerName: 'Follow-up Status' },
      { field: 'currentStatus', columnLetter: 'H', colIndex1Based: 8, headerName: 'Current Status' },
      { field: 'clientHealth', columnLetter: 'I', colIndex1Based: 9, headerName: 'Client Health' },
      { field: 'nextAction', columnLetter: 'J', colIndex1Based: 10, headerName: 'Next Action' },
      { field: 'remarks', columnLetter: 'K', colIndex1Based: 11, headerName: 'Remarks' },
    ],
  },
  KPI_DASHBOARD: {
    sheetName: GOOGLE_SHEET_TABS.KPI_DASHBOARD,
    columns: [
      { field: 'month', columnLetter: 'A', colIndex1Based: 1, headerName: 'Month' },
      { field: 'executiveName', columnLetter: 'B', colIndex1Based: 2, headerName: 'Executive Name' },
      { field: 'employmentType', columnLetter: 'C', colIndex1Based: 3, headerName: 'Type' },
      { field: 'scoreMetric', columnLetter: 'D', colIndex1Based: 4, headerName: 'Metric' },
      { field: 'kpiScore', columnLetter: 'E', colIndex1Based: 5, headerName: 'KPI %' },
      { field: 'remarks', columnLetter: 'F', colIndex1Based: 6, headerName: 'Remarks' },
    ],
  },
};

/**
 * Converts a record into an array sorted by real column number (A=1..AN=40),
 * leaving formulaProtected columns null/omitted so callers never overwrite ARRAYFORMULAs.
 */
export function mapRecordToRow<T extends Record<string, any>>(configKey: string, data: T): any[] {
  const mapping = SHEETS_MAPPING_CONFIG[configKey];
  if (!mapping) return [];

  const sortedColumns = [...mapping.columns].sort(
    (a, b) =>
      (a.colIndex1Based || columnLetterToNumber(a.columnLetter)) -
      (b.colIndex1Based || columnLetterToNumber(b.columnLetter))
  );

  return sortedColumns.map(col => {
    if (col.formulaProtected) return '';
    const val = data[col.field];
    return val !== undefined ? val : '';
  });
}
