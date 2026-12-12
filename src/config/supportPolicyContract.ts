/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const DAILY_WORK_LOG_V16_4_HEADERS = [
  'Date',
  'Support Name',
  'Issue Category',
  'TE ID (Mapping Key)',
  'Client Name',
  'Work Type',
  'Status',
  'Summary',
  'Proof Link',
  'Start Time',
  'End Time',
  'Duration',
  'Remarks Client',
  'Sync Status',
  'Next Follow-up Date',
  '⚠️ Action Required',
  'Manager Remark',
  'COO Remark',
  'Note',
] as const;

export const SUPPORT_CLIENTS_V16_4_HEADERS = [
  'TE ID',
  'Institution Name',
  'Client Name',
  'Contact Client',
  'Contact Operator',
  'Ref To (Support Assign)',
  'Departments',
  'Client Type (Plans)',
  'Relationship Value',
  'No Of Student',
  'URL',
  'Current Status',
  'Software Usage',
  'Reason (if not using)',
  'Last Call Date',
  'Call Status',
  'Next Follow-up Date',
  'Previous Call Date',
  'Last Work Summary',
  'KPI%',
  'Client Satisfaction',
  'Monthly Incentive',
  'Next Follow-up Status',
  'Manager Notes',
] as const;

export const V16_4_PROOF_POLICY = {
  maxMinutesWithoutProofLink: 5,
  requireHttpsUrl: true,
  blockDuplicateProofLinks: true,
  overrideFields: ['managerRemark', 'cooRemark'] as const,
} as const;

export interface WorkLogProofPolicyResult {
  requiresProof: boolean;
  isValid: boolean;
  isDuplicate: boolean;
  hasRemarkOverride: boolean;
  syncStatus: string;
  actionRequired: string;
  reason?: string;
}

export function evaluateWorkLogProofPolicy(params: {
  durationMinutes?: number;
  proofLink?: string;
  managerRemark?: string;
  cooRemark?: string;
  approvalStatus?: string;
  currentLogId?: string;
  existingLogs?: Array<{ id?: string; proofLink?: string }>;
  existingProofLinks?: string[];
}): WorkLogProofPolicyResult {
  const managerRem = String(params.managerRemark || '').trim();
  const cooRem = String(params.cooRemark || '').trim();
  const hasRemarkOverride =
    Boolean(managerRem) ||
    (Boolean(cooRem) && !cooRem.toLowerCase().includes('duplicate proof link')) ||
    params.approvalStatus === 'Approved';

  if (hasRemarkOverride) {
    return {
      requiresProof: false,
      isValid: true,
      isDuplicate: false,
      hasRemarkOverride: true,
      syncStatus: 'Synced',
      actionRequired: '✅ Clear',
    };
  }

  const rawProof = String(params.proofLink || '').trim();
  const normalizedProof = rawProof.toLowerCase();
  const isHttpLink = normalizedProof.startsWith('http://') || normalizedProof.startsWith('https://');

  if (isHttpLink && V16_4_PROOF_POLICY.blockDuplicateProofLinks) {
    const duplicateFromLogs = (params.existingLogs || []).some(
      l =>
        l &&
        (!params.currentLogId || l.id !== params.currentLogId) &&
        String(l.proofLink || '').trim().toLowerCase() === normalizedProof
    );
    const duplicateFromList = (params.existingProofLinks || []).some(
      link => String(link || '').trim().toLowerCase() === normalizedProof
    );
    if (duplicateFromLogs || duplicateFromList) {
      return {
        requiresProof: true,
        isValid: false,
        isDuplicate: true,
        hasRemarkOverride: false,
        syncStatus: 'Pending Manager Approval ⏳',
        actionRequired: '⚠️ Duplicate Proof Link',
        reason: 'Duplicate proof link detected in existing work logs.',
      };
    }
  }

  const duration = Number(params.durationMinutes) || 0;
  if (duration <= V16_4_PROOF_POLICY.maxMinutesWithoutProofLink) {
    return {
      requiresProof: false,
      isValid: true,
      isDuplicate: false,
      hasRemarkOverride: false,
      syncStatus: 'Synced',
      actionRequired: '✅ Clear',
    };
  }

  if (!rawProof || normalizedProof === 'pending') {
    return {
      requiresProof: true,
      isValid: false,
      isDuplicate: false,
      hasRemarkOverride: false,
      syncStatus: 'Proof/Reason Missing ❌',
      actionRequired: 'Proof/Reason Missing ❌',
      reason: 'Proof link is required for sessions exceeding 5 minutes.',
    };
  }

  if (!isHttpLink) {
    return {
      requiresProof: true,
      isValid: false,
      isDuplicate: false,
      hasRemarkOverride: false,
      syncStatus: 'Pending Manager Approval (>5m without link) ⏳',
      actionRequired: 'Pending Manager Approval (>5m without link) ⏳',
      reason: 'Sessions exceeding 5 minutes require a valid http:// or https:// Proof Link.',
    };
  }

  return {
    requiresProof: false,
    isValid: true,
    isDuplicate: false,
    hasRemarkOverride: false,
    syncStatus: 'Synced',
    actionRequired: '✅ Clear',
  };
}
