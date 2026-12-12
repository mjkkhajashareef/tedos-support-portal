/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  DAILY_WORK_LOG_V16_4_HEADERS,
  GOOGLE_SHEET_TABS,
  stripFormulaColumns,
} from '../config/sheetsContract';

/**
 * Serializes any work log or interaction payload into exact V16.4 Daily Work Log
 * column header keys while preserving camelCase keys expected by Apps Script.
 */
export function serializeWorkLogToV16_4Headers(payload: Record<string, any>): Record<string, any> {
  if (!payload || typeof payload !== 'object') return {};

  const supportName =
    payload.supportName ||
    payload.executiveName ||
    payload['Support Name'] ||
    payload['Executive Name'] ||
    'Executive';
  const summary = payload.summary || payload.details || payload['Summary'] || '';
  const proofLink = payload.proofLink || payload['Proof Link'] || '';
  const managerRemark = payload.managerRemark || payload['Manager Remark'] || payload.approvalRemark || '';
  const cooRemark = payload.cooRemark || payload['COO Remark'] || '';
  const remarksClient = payload.remarksClient || payload['Remarks Client'] || payload.remarks || '';
  const nextFollowUpDate = payload.nextFollowUpDate || payload['Next Follow-up Date'] || payload.scheduledDate || '';
  const note = payload.note || payload['Note'] || payload.saadNote || payload.internalNote || '';
  const issueCategory = payload.issueCategory || payload.category || payload['Issue Category'] || 'Technical Support';
  const workType = payload.workType || payload['Work Type'] || 'Support';

  const v16HeaderMap: Record<(typeof DAILY_WORK_LOG_V16_4_HEADERS)[number], any> = {
    Date: payload.date || payload['Date'] || '',
    'Support Name': supportName,
    'Issue Category': issueCategory,
    'TE ID (Mapping Key)': payload.teId || payload['TE ID (Mapping Key)'] || '',
    'Client Name': payload.clientName || payload['Client Name'] || '',
    'Work Type': workType,
    Status: payload.status || payload['Status'] || 'Connected',
    Summary: summary,
    'Proof Link': proofLink,
    'Start Time': payload.startTime || payload['Start Time'] || '',
    'End Time': payload.endTime || payload['End Time'] || '',
    Duration: payload.duration || payload['Duration'] || '',
    'Remarks Client': remarksClient,
    'Sync Status': payload.syncStatus || payload['Sync Status'] || 'Synced',
    'Next Follow-up Date': nextFollowUpDate,
    '⚠️ Action Required': payload.actionRequired || payload['⚠️ Action Required'] || '✅ Clear',
    'Manager Remark': managerRemark,
    'COO Remark': cooRemark,
    Note: note,
  };

  return stripFormulaColumns(
    {
      ...payload,
      targetSheet: payload.targetSheet || GOOGLE_SHEET_TABS.DAILY_WORK_LOG,
      supportName,
      executiveName: supportName,
      issueCategory,
      workType,
      summary,
      details: summary,
      proofLink,
      managerRemark,
      cooRemark,
      remarksClient,
      nextFollowUpDate,
      note,
      ...v16HeaderMap,
    },
    payload.targetSheet || GOOGLE_SHEET_TABS.DAILY_WORK_LOG
  );
}

/**
 * Resolves gateway REST route + method to the exact SupportControlV16_5 GAS action.
 */
export function resolveGasActionForRoute(
  method: string,
  path: string,
  payload?: Record<string, any>
): string {
  if (payload?.action) return String(payload.action);
  const cleanPath = String(path || '').toLowerCase();
  if (method.toUpperCase() === 'GET' && cleanPath.includes('/clients')) return 'getClients';
  if (cleanPath.includes('/tickets')) {
    return method.toUpperCase() === 'PUT' ? 'syncTicketResponse1' : 'raiseTicket';
  }
  if (cleanPath.includes('/follow-ups')) return 'syncUltimateFollowUp';
  if (cleanPath.includes('/work-logs') || cleanPath.includes('/worklogs')) {
    return payload?.updateExistingOnly || payload?.proofUpdatedAt ? 'updateWorkLogProof' : 'addWorkLog';
  }
  return 'addWorkLog';
}
