/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  BillingOperationsStatus,
  ClientInteractionEntry,
  ClientLifecycleStatus,
  ClientUsageBillingEntry,
  PaymentReceiptRecord,
  SupportClient,
  User
} from '../../types';
import { emitSystemToast } from '../../components/common/SystemToastStack';
import { detectClientBrand, sendInteraktMessage } from '../../utils/whatsappUtils';
import { formatInvoiceCurrency } from '../../utils/billingPolicy';

export interface OnboardClientPayload {
  teId: string;
  clientName: string;
  contactName: string;
  clientPhone: string;
  operatorPhone: string;
  department: string;
  institutionTags: string[];
  billingModel: 'Plan Based' | 'Per Student' | 'Trial';
  plan: string;
  perStudentRate: number;
  studentCount: number;
  setupAmount: number;
  setupPaid: number;
  amcAmount: number;
  billingFrequency: 'Monthly' | 'Yearly';
  billingStartDate: string;
  softwareUrl: string;
  assignedExecutive: string;
  trainingStage: 'Pending' | 'In Progress' | 'Completed';
  remarks: string;
  sendWelcomeWhatsApp?: boolean;
}

interface UseBillingLifecycleParams {
  currentUser: User | null;
  language: 'en' | 'ur';
  setClients: React.Dispatch<React.SetStateAction<SupportClient[]>>;
  refreshClients: () => Promise<void>;
}

export function useBillingLifecycleOperations({
  currentUser,
  language,
  setClients,
  refreshClients
}: UseBillingLifecycleParams) {
  const [billingRecords, setBillingRecords] = useState<ClientUsageBillingEntry[]>([]);
  const [clientInteractions, setClientInteractions] = useState<ClientInteractionEntry[]>([]);
  const [payments, setPayments] = useState<PaymentReceiptRecord[]>([]);
  const [isTwoWaySyncing, setIsTwoWaySyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const refreshBillingLifecycle = useCallback(async () => {
    try {
      const [bilRes, intRes, payRes] = await Promise.all([
        fetch('/api/client-billing').then(r => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/client-interactions').then(r => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/payments').then(r => (r.ok ? r.json() : null)).catch(() => null)
      ]);
      if (bilRes?.success && Array.isArray(bilRes.billing)) {
        setBillingRecords(bilRes.billing);
      }
      if (intRes?.success && Array.isArray(intRes.interactions)) {
        setClientInteractions(intRes.interactions);
      }
      if (payRes?.success && Array.isArray(payRes.payments)) {
        setPayments(payRes.payments);
      }
    } catch (err) {
      console.warn('Failed loading billing/lifecycle stores:', err);
    }
  }, []);

  useEffect(() => {
    refreshBillingLifecycle();
  }, [refreshBillingLifecycle]);

  const onboardNewClient = async (payload: OnboardClientPayload) => {
    const res = await fetch('/api/client-billing/onboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to register new institution');
    }

    const savedBilling: ClientUsageBillingEntry = data.billingRecord;
    setBillingRecords(prev => [savedBilling, ...prev.filter(x => x.teId !== savedBilling.teId)]);

    const newSupportClient: SupportClient = {
      id: savedBilling.teId,
      teId: savedBilling.teId,
      name: savedBilling.clientName,
      company: savedBilling.contactName || savedBilling.clientName,
      phone: savedBilling.clientPhone || '',
      clientContact: savedBilling.clientPhone || '',
      operatorContact: savedBilling.operatorPhone || '',
      email: '',
      status: savedBilling.operationsStatus === 'Deactivated' ? 'Inactive' : 'Active',
      lifecycleStatus:
        savedBilling.operationsStatus === 'Hold / Suspended'
          ? ClientLifecycleStatus.SUSPENDED
          : ClientLifecycleStatus.ACTIVE,
      subscriptions: [],
      products: [],
      assignments: [],
      enterpriseHooks: [],
      assignedExecutive: savedBilling.assignedExecutive || 'Sumayya',
      assignedSupport: savedBilling.assignedExecutive || 'Sumayya',
      department: savedBilling.department,
      institutionTags: savedBilling.institutionTags,
      plan: savedBilling.plan,
      billingModel: savedBilling.billingModel,
      trainingStage: savedBilling.trainingStage,
      operationsStatus: savedBilling.operationsStatus,
      url: savedBilling.softwareUrl,
      softwareUrl: savedBilling.softwareUrl,
      deploymentUrl: savedBilling.softwareUrl,
      specialManagerRemark: savedBilling.remarks,
      noteSaad: savedBilling.remarks,
      softwareDetails: {
        version: 'v4.8 Live',
        licenseType: savedBilling.plan,
        expiryDate: savedBilling.nextRenewalDate || '2027-01-01',
        lastBackupDate: new Date().toISOString().slice(0, 10)
      },
      healthStatus: 95,
      recentActivityTimestamp: new Date().toISOString()
    };

    setClients(prev => [newSupportClient, ...prev.filter(c => c.teId !== newSupportClient.teId && c.id !== newSupportClient.id)]);

    let whatsappResult: Awaited<ReturnType<typeof sendInteraktMessage>> | undefined;
    if (payload.sendWelcomeWhatsApp && payload.clientPhone) {
      const msg =
        language === 'ur'
          ? `السلام علیکم ${payload.clientName}! ٹیکنو ایویڈنٹ (${payload.department}) میں خوش آمدید۔ آپ کا کوڈ ${payload.teId} ہے اور پورٹل لنک ${payload.softwareUrl || 'جلد فعال'} ہے۔ سپورٹ ایگزیکٹو: ${payload.assignedExecutive}`
          : `Assalamu Alaikum ${payload.clientName}! Welcome to Techno Evident (${payload.department}). Your TE ID is ${payload.teId}. Portal: ${payload.softwareUrl || 'Provisioning'}. Assigned Support: ${payload.assignedExecutive}.`;
      whatsappResult = await sendInteraktMessage({
        phoneNumber: payload.clientPhone,
        message: msg,
        clientName: payload.clientName,
        clientBrand: detectClientBrand({ name: payload.clientName, department: payload.department }),
        templateKey: 'welcome_new_client',
        templateValues: [payload.clientName, payload.teId, payload.softwareUrl || 'Active', payload.assignedExecutive]
      });
    }

    emitSystemToast({
      title: language === 'ur' ? 'نیا کلائنٹ رجسٹر ہو گیا' : 'Institution Onboarded & Synced',
      message: `${savedBilling.clientName} (${savedBilling.teId}) → ${data.targetTab}`,
      type: 'success'
    });

    return { success: true, billingRecord: savedBilling, client: newSupportClient, whatsappResult };
  };

  const addClientInteraction = async (
    input: Omit<ClientInteractionEntry, 'id' | 'timestamp' | 'date' | 'time'> & {
      id?: string;
      timestamp?: string;
      date?: string;
      time?: string;
    }
  ) => {
    const res = await fetch('/api/client-interactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...input,
        executiveName: input.executiveName || currentUser?.name || 'Support Executive',
        executiveRole: input.executiveRole || currentUser?.role || 'Support Executive'
      })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to append interaction');
    }

    const saved: ClientInteractionEntry = data.interaction;
    setClientInteractions(prev => [saved, ...prev.filter(i => i.id !== saved.id)]);

    // Update live snapshot fields on client & billing record without touching history
    setClients(prev =>
      prev.map(c => {
        const match =
          (saved.teId && c.teId?.toLowerCase() === saved.teId.toLowerCase()) ||
          (saved.clientId && c.id.toLowerCase() === saved.clientId.toLowerCase()) ||
          c.name.toLowerCase() === saved.clientName.toLowerCase();
        if (!match) return c;
        return {
          ...c,
          lastContactDate: saved.date,
          nextFollowUpDate: saved.nextFollowUpDate || c.nextFollowUpDate,
          lastWorkSummary: saved.detailedSummary,
          specialManagerRemark: saved.detailedSummary,
          noteSaad: saved.detailedSummary,
          softwareUsageSnapshot: saved.softwareUsage || c.softwareUsageSnapshot,
          recoveryAction: saved.recoveryAction || c.recoveryAction,
          recentActivityTimestamp: saved.timestamp
        };
      })
    );

    setBillingRecords(prev =>
      prev.map(b => {
        const match =
          (saved.teId && b.teId.toLowerCase() === saved.teId.toLowerCase()) ||
          b.clientName.toLowerCase() === saved.clientName.toLowerCase();
        if (!match) return b;
        return {
          ...b,
          lastContactDate: saved.date,
          nextFollowUpDate: saved.nextFollowUpDate || b.nextFollowUpDate,
          remarks: saved.detailedSummary,
          recoveryCategory: (saved.recoveryAction as any) || b.recoveryCategory,
          updatedAt: saved.timestamp
        };
      })
    );

    emitSystemToast({
      title: language === 'ur' ? 'رابطہ ٹائم لائن میں محفوظ' : 'Interaction Appended & Snapshot Synced',
      message: `${saved.clientName} · ${saved.workType}`,
      type: 'success'
    });
    return saved;
  };

  const recordClientPayment = async (
    payload: Omit<PaymentReceiptRecord, 'id' | 'receiptNumber' | 'remainingBalanceAfter' | 'createdAt'>
  ) => {
    const res = await fetch('/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        recordedBy: payload.recordedBy || currentUser?.name || 'Accounts Team'
      })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to record payment');
    }

    const receipt: PaymentReceiptRecord = data.receipt;
    setPayments(prev => [receipt, ...prev]);
    if (data.updatedBillingRecord) {
      setBillingRecords(prev =>
        prev.map(b => (b.teId === data.updatedBillingRecord.teId || b.id === data.updatedBillingRecord.id ? data.updatedBillingRecord : b))
      );
    }

    emitSystemToast({
      title: language === 'ur' ? 'ادائیگی رسید جاری' : 'Payment Receipt Generated',
      message: `${receipt.receiptNumber} · ${formatInvoiceCurrency(receipt.amountPaid)} (${receipt.clientName})`,
      type: 'success'
    });
    return receipt;
  };

  const updateClientLifecycle = async (params: {
    teId?: string;
    clientId?: string;
    clientName?: string;
    operationsStatus: BillingOperationsStatus;
    reason?: string;
    phone?: string;
    softwareUrl?: string;
    pendingBalance?: number;
    notifyWhatsApp?: boolean;
  }) => {
    const res = await fetch('/api/client-lifecycle', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tedos-user-role': currentUser?.role || ''
      },
      body: JSON.stringify({
        ...params,
        performedBy: currentUser?.name || 'Leadership',
        performedByRole: currentUser?.role || ''
      })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Lifecycle switch failed');
    }

    if (data.updatedBillingRecord) {
      setBillingRecords(prev =>
        prev.map(b =>
          b.teId === data.updatedBillingRecord.teId || b.id === data.updatedBillingRecord.id
            ? data.updatedBillingRecord
            : b
        )
      );
    }

    setClients(prev =>
      prev.map(c => {
        const match =
          (params.teId && c.teId?.toLowerCase() === params.teId.toLowerCase()) ||
          (params.clientId && c.id.toLowerCase() === params.clientId.toLowerCase()) ||
          (params.clientName && c.name.toLowerCase() === params.clientName.toLowerCase());
        if (!match) return c;
        const mappedStatus =
          params.operationsStatus === 'Deactivated'
            ? 'Inactive'
            : params.operationsStatus === 'Hold / Suspended'
            ? 'Critical'
            : 'Active';
        return {
          ...c,
          status: mappedStatus,
          operationsStatus: params.operationsStatus,
          recentActivityTimestamp: new Date().toISOString()
        };
      })
    );

    if (params.notifyWhatsApp && params.phone && (params.operationsStatus === 'Hold / Suspended' || params.operationsStatus === 'Active')) {
      const isHold = params.operationsStatus === 'Hold / Suspended';
      await sendInteraktMessage({
        phoneNumber: params.phone,
        clientName: params.clientName || 'Institution',
        templateKey: isHold ? 'service_hold_notice' : 'service_restored_notice',
        message: isHold
          ? `Service Notice: ${params.clientName || 'Your portal'} (${params.teId || ''}) has been placed on Hold due to pending balance ${formatInvoiceCurrency(params.pendingBalance || 0)}.`
          : `Good News: ${params.clientName || 'Your portal'} (${params.teId || ''}) has been restored to Active status. Portal: ${params.softwareUrl || 'Live'}`,
        templateValues: isHold
          ? [params.clientName || 'Institution', params.teId || '', formatInvoiceCurrency(params.pendingBalance || 0)]
          : [params.clientName || 'Institution', params.teId || '', params.softwareUrl || 'Active']
      });
    }

    emitSystemToast({
      title: language === 'ur' ? 'لائف سائیکل اپڈیٹ' : 'Lifecycle Switched & Synced',
      message: `${params.clientName || params.teId} → ${params.operationsStatus} (${data.targetTab})`,
      type: 'success'
    });
    return data;
  };

  const saveBillingRecord = async (record: ClientUsageBillingEntry) => {
    const res = await fetch('/api/client-billing', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tedos-user-role': currentUser?.role || ''
      },
      body: JSON.stringify({
        ...record,
        editorRole: currentUser?.role || ''
      })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      emitSystemToast({
        title: language === 'ur' ? 'ترمیم کی اجازت نہیں' : 'Edit Blocked (Read-Only)',
        message: data.error || 'Post-training client records are locked for Support Executives.',
        type: 'warning'
      });
      return data;
    }
    const savedItem = Array.isArray(data.billing) ? record : (data.billing || record);
    setBillingRecords(prev => [savedItem, ...prev.filter(b => b.id !== savedItem.id && b.teId !== savedItem.teId)]);
    return data;
  };

  const forceTwoWaySync = async () => {
    setIsTwoWaySyncing(true);
    try {
      const res = await fetch('/api/sync/force-two-way', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.success) {
        if (Array.isArray(data.billing)) setBillingRecords(data.billing);
        setLastSyncedAt(data.syncedAt || new Date().toISOString());
      }
      await Promise.all([refreshClients(), refreshBillingLifecycle()]);
      emitSystemToast({
        title: language === 'ur' ? 'دو طرفہ شیٹ سنک مکمل' : '2-Way Sheets Sync Completed',
        message: data.success
          ? `Pushed ${data.pushedCount || 0} rows & pulled ${data.mainClientsPulled || 0} live clients.`
          : 'Local registry refreshed.',
        type: 'success'
      });
      return data;
    } catch (e: any) {
      emitSystemToast({
        title: language === 'ur' ? 'سنک خرابی' : '2-Way Sync Notice',
        message: e?.message || 'Completed local sync; remote sheet unreachable.',
        type: 'warning'
      });
      return { success: false };
    } finally {
      setIsTwoWaySyncing(false);
    }
  };

  return {
    billingRecords,
    setBillingRecords,
    clientInteractions,
    payments,
    isTwoWaySyncing,
    lastSyncedAt,
    refreshBillingLifecycle,
    onboardNewClient,
    addClientInteraction,
    recordClientPayment,
    updateClientLifecycle,
    saveBillingRecord,
    forceTwoWaySync
  };
}
