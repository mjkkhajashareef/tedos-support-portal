/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Deterministic multi-tab lifecycle aggregation & collected revenue calculation.
 * Guarantees: active + trial + hold + deactivated === totalSynced (zero unaccounted rows).
 */

import {
  ClientLifecycleStatus,
  ClientUsageBillingEntry,
  PaymentReceiptRecord,
  SupportClient
} from '../types';

export type LifecycleBucket = 'active' | 'trial' | 'hold' | 'deactivated';

export interface MergedInstitutionSummary {
  key: string;
  teId: string;
  name: string;
  bucket: LifecycleBucket;
  client?: SupportClient;
  billing?: ClientUsageBillingEntry;
}

export interface InstitutionLifecycleSummary {
  totalSynced: number;
  active: number;
  trial: number;
  hold: number;
  deactivated: number;
  activeHealthy: number;
  activeWarning: number;
  activeCritical: number;
  mergedInstitutions: MergedInstitutionSummary[];
}

export interface CollectedRevenueBreakdown {
  totalCollected: number;
  sheetHistoricalCollected: number;
  tedosReceiptsCollected: number;
  receiptCount: number;
}

function normKey(value?: string | null): string {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function normTeId(value?: string | null): string {
  return String(value || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

function isDemoInstitution(name?: string): boolean {
  return /zigma|apollo/i.test(String(name || ''));
}

/**
 * Classifies a merged institution deterministically into exactly one of 4 buckets:
 * 'deactivated' | 'hold' | 'trial' | 'active'.
 * Inspects multi-tab Google Sheets sourceTab, operationsStatus, billingModel,
 * lifecycleStatus, status, and plan so NO synced client is ever left unaccounted.
 */
export function classifyInstitutionLifecycle(
  client?: SupportClient,
  billing?: ClientUsageBillingEntry
): LifecycleBucket {
  const sourceTab = normKey(billing?.sourceTab || (client as any)?.sourceTab);
  const opStatus = normKey(billing?.operationsStatus || client?.operationsStatus);
  const billingModel = normKey(billing?.billingModel || client?.billingModel);
  const plan = normKey(billing?.plan || client?.plan);
  const clientStatus = normKey(client?.status);
  const lifecycle = client?.lifecycleStatus;

  // 1. Deactivated / Removed Clients tab
  if (
    sourceTab.includes('removed') ||
    sourceTab.includes('deact') ||
    opStatus.includes('deact') ||
    opStatus.includes('removed') ||
    opStatus === 'inactive' ||
    lifecycle === ClientLifecycleStatus.CHURNED ||
    clientStatus === 'inactive' ||
    clientStatus === 'deactivated' ||
    clientStatus === 'removed'
  ) {
    return 'deactivated';
  }

  // 2. Hold / Suspended Clients tab
  if (
    sourceTab.includes('hold') ||
    sourceTab.includes('suspend') ||
    opStatus.includes('hold') ||
    opStatus.includes('suspend') ||
    lifecycle === ClientLifecycleStatus.SUSPENDED ||
    clientStatus.includes('hold') ||
    clientStatus.includes('suspend')
  ) {
    return 'hold';
  }

  // 3. Trial Clients tab
  if (
    sourceTab.includes('trial') ||
    opStatus.includes('trial') ||
    billingModel === 'trial' ||
    clientStatus.includes('trial') ||
    plan === 'trial' ||
    plan.includes('free trial')
  ) {
    return 'trial';
  }

  // 4. Active operational accounts (Active, Connected, Warning, Critical, Plan Based, Per Student, Under Migration)
  return 'active';
}

/**
 * Merges synced clients & multi-tab billing records by TE ID / Institution Name
 * and partitions 100% of rows into Active, Trial, Hold, and Deactivated.
 */
export function summarizeInstitutionLifecycle(
  clients: SupportClient[] = [],
  billingRecords: ClientUsageBillingEntry[] = []
): InstitutionLifecycleSummary {
  const byTeId = new Map<string, MergedInstitutionSummary>();
  const byName = new Map<string, MergedInstitutionSummary>();
  const allEntries: MergedInstitutionSummary[] = [];

  const registerRecord = (client?: SupportClient, billing?: ClientUsageBillingEntry) => {
    const rawName = billing?.clientName || client?.name || client?.company || '';
    const rawTeId = billing?.teId || client?.teId || client?.id || '';
    if (!rawName && !rawTeId) return;
    if (isDemoInstitution(rawName)) return;

    const teKey = normTeId(rawTeId);
    const nameKey = normKey(rawName);

    let existing =
      (teKey ? byTeId.get(teKey) : undefined) ||
      (nameKey ? byName.get(nameKey) : undefined);

    if (!existing) {
      existing = {
        key: teKey || nameKey || `inst-${allEntries.length}`,
        teId: rawTeId,
        name: rawName || rawTeId,
        bucket: 'active',
        client,
        billing
      };
      allEntries.push(existing);
    } else {
      if (client && !existing.client) existing.client = client;
      if (billing && !existing.billing) existing.billing = billing;
      if (!existing.teId && rawTeId) existing.teId = rawTeId;
      if (!existing.name && rawName) existing.name = rawName;
    }

    if (teKey) byTeId.set(teKey, existing);
    if (nameKey) byName.set(nameKey, existing);
  };

  // Merge billing records first (authoritative multi-tab source), then support clients
  billingRecords.forEach(b => registerRecord(undefined, b));
  clients.forEach(c => registerRecord(c, undefined));

  let active = 0;
  let trial = 0;
  let hold = 0;
  let deactivated = 0;
  let activeHealthy = 0;
  let activeWarning = 0;
  let activeCritical = 0;

  allEntries.forEach(entry => {
    entry.bucket = classifyInstitutionLifecycle(entry.client, entry.billing);
    if (entry.bucket === 'deactivated') {
      deactivated += 1;
    } else if (entry.bucket === 'hold') {
      hold += 1;
    } else if (entry.bucket === 'trial') {
      trial += 1;
    } else {
      active += 1;
      const st = normKey(entry.client?.status);
      if (st === 'critical') activeCritical += 1;
      else if (st === 'warning') activeWarning += 1;
      else activeHealthy += 1;
    }
  });

  return {
    totalSynced: allEntries.length,
    active,
    trial,
    hold,
    deactivated,
    activeHealthy,
    activeWarning,
    activeCritical,
    mergedInstitutions: allEntries
  };
}

/**
 * Computes accurate Collected (₹) total by summing BOTH:
 * 1) Historical paid columns synced from Google Sheets (setupPaid + subscriptionPaid)
 * 2) Receipts recorded inside TEDOS (data/receipts.json & data/payments.json)
 * Avoids double-counting Setup Fee receipts already added into local billingRecord.setupPaid.
 */
export function computeTotalCollectedRevenue(
  billingRecords: ClientUsageBillingEntry[] = [],
  payments: PaymentReceiptRecord[] = []
): CollectedRevenueBreakdown {
  const setupPaidByKey = new Map<string, number>();
  let sheetHistoricalCollected = 0;

  billingRecords.forEach(b => {
    const setupPaid = Math.max(0, Number(b.setupPaid || 0));
    const subPaid = Math.max(0, Number(b.subscriptionPaid || 0));
    sheetHistoricalCollected += setupPaid + subPaid;
    const teKey = normTeId(b.teId);
    const nameKey = normKey(b.clientName);
    if (teKey) setupPaidByKey.set(teKey, (setupPaidByKey.get(teKey) || 0) + setupPaid);
    if (nameKey) setupPaidByKey.set(nameKey, (setupPaidByKey.get(nameKey) || 0) + setupPaid);
  });

  // Deduplicate receipts by id / receiptNumber
  const uniqueReceipts = new Map<string, PaymentReceiptRecord>();
  payments.forEach((p, idx) => {
    const key = p.id || p.receiptNumber || `pay-${idx}`;
    if (!uniqueReceipts.has(key)) uniqueReceipts.set(key, p);
  });

  const setupReceiptsByKey = new Map<string, number>();
  let nonSetupReceipts = 0;
  let allReceiptsRaw = 0;

  uniqueReceipts.forEach(p => {
    const amt = Math.max(0, Number(p.amountPaid || 0));
    allReceiptsRaw += amt;
    if (p.paymentType === 'Setup Fee') {
      const k = normTeId(p.teId) || normKey(p.clientName) || p.id;
      setupReceiptsByKey.set(k, (setupReceiptsByKey.get(k) || 0) + amt);
    } else {
      nonSetupReceipts += amt;
    }
  });

  // For Setup Fee receipts, only add the excess over billingRecord.setupPaid (which already absorbs TEDOS Setup Fee payments)
  let extraSetupReceipts = 0;
  setupReceiptsByKey.forEach((receiptSum, key) => {
    const recordedSetup = setupPaidByKey.get(key) || 0;
    if (receiptSum > recordedSetup) {
      extraSetupReceipts += receiptSum - recordedSetup;
    }
  });

  const totalCollected = Math.round(sheetHistoricalCollected + nonSetupReceipts + extraSetupReceipts);

  return {
    totalCollected,
    sheetHistoricalCollected: Math.round(sheetHistoricalCollected),
    tedosReceiptsCollected: Math.round(allReceiptsRaw),
    receiptCount: uniqueReceipts.size
  };
}
