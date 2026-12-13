/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  BillingOperationsStatus,
  ClientUsageBillingEntry,
  OFFICIAL_DEPARTMENTS
} from '../../types';
import { useApp } from '../../context/AppContext';
import { getLocalDateOffsetString, getLocalDateString } from '../../utils/helpers';
import { computeOutstandingBalance } from '../../utils/billingPolicy';
import { computeTotalCollectedRevenue, summarizeInstitutionLifecycle } from '../../utils/dashboardMetrics';
import { canEditClientConfiguration } from '../../utils/rbac';
import { emitSystemToast } from '../common/SystemToastStack';
import { BillingRegistryTable } from './billing/BillingRegistryTable';
import { RecoveryCommandCenter } from './billing/RecoveryCommandCenter';
import { PaymentReceiptModal } from './billing/PaymentReceiptModal';
import { BillingFormModals } from './billing/BillingFormModals';
import { PolicyRemindersPreviewModal } from './billing/PolicyRemindersPreviewModal';
import { BellRing, Building2, Calendar, CreditCard, DollarSign, FileSpreadsheet, Plus, Receipt, RefreshCw, Search } from 'lucide-react';

export const ClientUsageBillingView: React.FC<{ id?: string }> = ({ id }) => {
  const {
    language,
    currentUser,
    clients,
    billingRecords,
    setBillingRecords,
    payments,
    recordClientPayment,
    updateClientLifecycle,
    saveBillingRecord,
    refreshBillingLifecycle,
    forceTwoWaySync,
    isTwoWaySyncing
  } = useApp();

  const isUrdu = language === 'ur';
  const [activeTab, setActiveTab] = useState<'ledger' | 'recovery'>('ledger');
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTsvImportOpen, setIsTsvImportOpen] = useState(false);
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [tsvText, setTsvText] = useState('');
  const [editingRecord, setEditingRecord] = useState<ClientUsageBillingEntry | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<ClientUsageBillingEntry | null>(null);

  const createDefaultForm = (): Omit<ClientUsageBillingEntry, 'id' | 'updatedAt'> => ({
    teId: '', clientName: '', clientPhone: '', department: 'TaleemPro', softwareUrl: '',
    plan: 'Basic', billingModel: 'Plan Based', trainingStage: 'Completed', studentCount: 400,
    storageUsageGb: 8, billingFrequency: 'Monthly', amcAmount: 1500, setupRemaining: 0,
    deactivatedStudentsCount: 0, deactivatedStudentsSinceDate: '', paymentStatus: 'Pending',
    lastPaymentDate: getLocalDateString(), nextRenewalDate: getLocalDateOffsetString(30),
    operationsStatus: 'Active', activeModules: ['Fees', 'Attendance', 'Exams'], remarks: ''
  });

  const [formData, setFormData] = useState<Omit<ClientUsageBillingEntry, 'id' | 'updatedAt'>>(createDefaultForm);

  const filteredRecords = useMemo(
    () =>
      billingRecords.filter(r => {
        const q = searchTerm.toLowerCase().trim();
        const matchesSearch =
          !q ||
          r.clientName.toLowerCase().includes(q) ||
          r.teId.toLowerCase().includes(q) ||
          (r.department && r.department.toLowerCase().includes(q)) ||
          (r.plan && r.plan.toLowerCase().includes(q));
        const matchesDept = departmentFilter === 'ALL' || r.department === departmentFilter;
        const matchesStatus = statusFilter === 'ALL' || r.paymentStatus === statusFilter;
        return matchesSearch && matchesDept && matchesStatus;
      }),
    [billingRecords, searchTerm, departmentFilter, statusFilter]
  );

  const metrics = useMemo(() => {
    const lifecycle = summarizeInstitutionLifecycle(clients, billingRecords);
    const totalClients = lifecycle.totalSynced;
    const totalContractValue = billingRecords.reduce((s, r) => s + (Number(r.amcAmount) || 0), 0);
    const totalPending = billingRecords.reduce((s, r) => s + computeOutstandingBalance(r), 0);
    const totalCollected = computeTotalCollectedRevenue(billingRecords, payments).totalCollected;
    return { totalClients, totalContractValue, totalPending, totalCollected };
  }, [clients, billingRecords, payments]);

  const handleOpenAddModal = () => {
    setEditingRecord(null);
    setFormData(createDefaultForm());
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: ClientUsageBillingEntry) => {
    if (!canEditClientConfiguration(currentUser?.role, item.trainingStage, item.softwareUsage || item.operationsStatus)) {
      emitSystemToast({
        title: 'Read-Only Lock',
        message: 'Post-training client configuration is locked for Support Executives.',
        type: 'warning'
      });
      return;
    }
    setEditingRecord(item);
    setFormData({
      teId: item.teId, clientName: item.clientName, clientPhone: item.clientPhone || '',
      department: item.department, softwareUrl: item.softwareUrl || '', plan: item.plan,
      billingModel: item.billingModel || 'Plan Based', trainingStage: item.trainingStage || 'Completed',
      studentCount: item.studentCount, storageUsageGb: item.storageUsageGb,
      billingFrequency: item.billingFrequency, amcAmount: item.amcAmount,
      setupRemaining: item.setupRemaining || 0, deactivatedStudentsCount: item.deactivatedStudentsCount || 0,
      deactivatedStudentsSinceDate: item.deactivatedStudentsSinceDate || '', paymentStatus: item.paymentStatus,
      lastPaymentDate: item.lastPaymentDate, nextRenewalDate: item.nextRenewalDate,
      operationsStatus: item.operationsStatus, activeModules: item.activeModules || [], remarks: item.remarks || ''
    });
    setIsModalOpen(true);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.clientName.trim()) return;
    const saved: ClientUsageBillingEntry = {
      ...formData,
      id: editingRecord ? editingRecord.id : `bil-${Date.now()}`,
      totalOutstanding: (Number(formData.setupRemaining) || 0) + (formData.paymentStatus === 'Paid' ? 0 : Number(formData.amcAmount) || 0),
      updatedAt: new Date().toISOString()
    };
    await saveBillingRecord(saved);
    emitSystemToast({
      title: editingRecord ? 'Billing Updated' : 'Billing Record Added',
      message: `${saved.clientName} (${saved.teId})`,
      type: 'success'
    });
    setIsModalOpen(false);
  };

  const handleDelete = async (recordId: string) => {
    const target = billingRecords.find(r => r.id === recordId);
    if (target && !canEditClientConfiguration(currentUser?.role, target.trainingStage, target.softwareUsage || target.operationsStatus)) {
      emitSystemToast({ title: 'Read-Only Lock', message: 'Cannot delete post-training institution.', type: 'warning' });
      return;
    }
    const next = billingRecords.filter(r => r.id !== recordId);
    setBillingRecords(next);
    await fetch('/api/client-billing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-tedos-user-role': currentUser?.role || '' },
      body: JSON.stringify(next)
    }).catch(() => {});
    emitSystemToast({ title: 'Record Removed', message: 'Billing entry deleted from registry.', type: 'info' });
  };

  const handleTsvImport = async () => {
    if (!tsvText.trim()) return;
    const lines = tsvText.split(/\r?\n/).filter(l => l.trim().length > 0);
    const items: ClientUsageBillingEntry[] = [];
    lines.forEach((line, idx) => {
      const p = line.split('\t').map(c => c.trim());
      if (p.length < 2) return;
      items.push({
        id: `bil-imp-${Date.now()}-${idx}`,
        teId: p[0] || `TE-${idx + 100}`,
        clientName: p[1] || `Client ${idx + 1}`,
        department: p[2] || 'TaleemPro',
        plan: p[3] || 'Basic',
        studentCount: Number(p[4]) || 400,
        storageUsageGb: Number(p[5]) || 8,
        billingFrequency: (p[6] as any) || 'Monthly',
        amcAmount: Number(p[7]) || 1500,
        paymentStatus: (p[8] as any) || 'Pending',
        lastPaymentDate: p[9] || getLocalDateString(),
        nextRenewalDate: p[10] || getLocalDateOffsetString(30),
        operationsStatus: 'Active',
        activeModules: ['Core ERP'],
        softwareUrl: p[11] || '',
        remarks: p[12] || 'Imported from sheet',
        updatedAt: new Date().toISOString()
      });
    });
    if (items.length > 0) {
      const next = [...items, ...billingRecords];
      setBillingRecords(next);
      await fetch('/api/client-billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next)
      }).catch(() => {});
      emitSystemToast({ title: 'TSV Imported', message: `Imported ${items.length} billing rows.`, type: 'success' });
      setTsvText('');
      setIsTsvImportOpen(false);
    }
  };

  const handleLifecycleSwitch = async (rec: ClientUsageBillingEntry, status: BillingOperationsStatus) => {
    await updateClientLifecycle({
      teId: rec.teId,
      clientId: rec.id,
      clientName: rec.clientName,
      operationsStatus: status,
      phone: rec.clientPhone || rec.operatorPhone,
      softwareUrl: rec.softwareUrl,
      pendingBalance: computeOutstandingBalance(rec),
      notifyWhatsApp: status === 'Hold / Suspended' || status === 'Active'
    });
  };

  return (
    <div id={id || 'client-usage-billing-view'} className="space-y-5 pb-10" dir={isUrdu ? 'rtl' : 'ltr'}>
      {/* Top Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-start gap-3.5">
          <div className="p-3 rounded-xl bg-emerald-600 text-white">
            <Receipt size={22} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              {isUrdu ? 'بلنگ، رسیدیں، ریکوری اور لائف سائیکل کمانڈ' : 'Billing, Receipts, Recovery & Lifecycle Portal'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              5th Due · 8th Grace Period · Jan 1, 2027 Policy · 3-Yr Free Deactivated Student Data Retention
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPolicyModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-500/20 cursor-pointer"
          >
            <BellRing size={14} />
            <span>{isUrdu ? 'آج کی پالیسی یاددہانی چلائیں' : "Run Today's Policy Reminders Now"}</span>
          </button>
          <button
            type="button"
            disabled={isTwoWaySyncing}
            onClick={() => forceTwoWaySync()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-500/20 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw size={14} className={isTwoWaySyncing ? 'animate-spin' : ''} />
            <span>{isTwoWaySyncing ? 'Syncing...' : isUrdu ? 'دو طرفہ سنک' : 'Force 2-Way Sync Now'}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsTsvImportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FileSpreadsheet size={14} />
            <span>Import TSV</span>
          </button>
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus size={14} />
            <span>Add Client Billing</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isUrdu ? 'کل ادارے' : 'Total Institutions'}</span>
            <Building2 size={15} className="text-indigo-500" />
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">{metrics.totalClients}</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isUrdu ? 'کل ریکارڈ شدہ وصولی' : 'Collected Receipts'}</span>
            <DollarSign size={15} className="text-emerald-500" />
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            ₹{metrics.totalCollected.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isUrdu ? 'واجب الادا ریکوری' : 'Total Pending Recovery'}</span>
            <CreditCard size={15} className="text-rose-500" />
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1">
            ₹{metrics.totalPending.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isUrdu ? 'پالیسی تاریخ' : 'Subscription Policy'}</span>
            <Calendar size={15} className="text-amber-500" />
          </div>
          <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">Jan 1, 2027 Active</div>
        </div>
      </div>

      {/* Tab Navigation & Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('ledger')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              activeTab === 'ledger'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {isUrdu ? 'بلنگ اور لائف سائیکل' : `Billing & Lifecycle (${filteredRecords.length})`}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('recovery')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              activeTab === 'recovery'
                ? 'bg-rose-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {isUrdu ? 'ریکوری کمانڈ سینٹر (6 زمرے)' : 'Recovery Command Center'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search Institution / TE ID..."
              className="pl-8 pr-3 py-1.5 rounded-lg text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>
          <select
            value={departmentFilter}
            onChange={e => setDepartmentFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Departments</option>
            {OFFICIAL_DEPARTMENTS.map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Grace Period">Grace Period</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>
      </div>

      {activeTab === 'ledger' ? (
        <BillingRegistryTable
          records={filteredRecords}
          isUrdu={isUrdu}
          userRole={currentUser?.role}
          onOpenPayment={setPaymentTarget}
          onEdit={handleOpenEditModal}
          onDelete={handleDelete}
          onLifecycleSwitch={handleLifecycleSwitch}
        />
      ) : (
        <RecoveryCommandCenter
          records={filteredRecords}
          isUrdu={isUrdu}
          onOpenPaymentModal={setPaymentTarget}
          onLifecycleSwitch={handleLifecycleSwitch}
        />
      )}

      <PaymentReceiptModal
        record={paymentTarget}
        clientPayments={payments}
        isUrdu={isUrdu}
        onClose={() => setPaymentTarget(null)}
        onRecordPayment={recordClientPayment}
      />

      <PolicyRemindersPreviewModal
        isOpen={isPolicyModalOpen}
        isUrdu={isUrdu}
        triggeredBy={currentUser?.name || 'Operations'}
        onClose={() => setIsPolicyModalOpen(false)}
        onCompleted={refreshBillingLifecycle}
      />

      <BillingFormModals
        isUrdu={isUrdu}
        isModalOpen={isModalOpen}
        editingRecord={editingRecord}
        formData={formData}
        setFormData={setFormData}
        onCloseModal={() => setIsModalOpen(false)}
        onSaveForm={handleSaveForm}
        isTsvImportOpen={isTsvImportOpen}
        tsvText={tsvText}
        setTsvText={setTsvText}
        onCloseTsv={() => setIsTsvImportOpen(false)}
        onImportTsv={handleTsvImport}
      />
    </div>
  );
};
