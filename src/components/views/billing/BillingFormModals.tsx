/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  BillingModel,
  ClientUsageBillingEntry,
  OFFICIAL_DEPARTMENTS,
  TrainingStage
} from '../../../types';
import { FileSpreadsheet, Receipt, X } from 'lucide-react';

interface BillingFormModalsProps {
  isUrdu: boolean;
  isModalOpen: boolean;
  editingRecord: ClientUsageBillingEntry | null;
  formData: Omit<ClientUsageBillingEntry, 'id' | 'updatedAt'>;
  setFormData: React.Dispatch<React.SetStateAction<Omit<ClientUsageBillingEntry, 'id' | 'updatedAt'>>>;
  onCloseModal: () => void;
  onSaveForm: (e: React.FormEvent) => void;
  isTsvImportOpen: boolean;
  tsvText: string;
  setTsvText: (val: string) => void;
  onCloseTsv: () => void;
  onImportTsv: () => void;
}

export const BillingFormModals: React.FC<BillingFormModalsProps> = ({
  isUrdu,
  isModalOpen,
  editingRecord,
  formData,
  setFormData,
  onCloseModal,
  onSaveForm,
  isTsvImportOpen,
  tsvText,
  setTsvText,
  onCloseTsv,
  onImportTsv
}) => {
  return (
    <>
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Receipt size={18} className="text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingRecord
                    ? (isUrdu ? `کلائنٹ بلنگ ایڈٹ کریں (${editingRecord.clientName})` : `Edit Billing (${editingRecord.clientName})`)
                    : (isUrdu ? 'نیا بلنگ ریکارڈ شامل کریں' : 'New Billing & Usage Record')}
                </h2>
              </div>
              <button type="button" onClick={onCloseModal} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={onSaveForm} className="p-5 space-y-4 text-xs overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Client Name *</label>
                  <input
                    required
                    value={formData.clientName}
                    onChange={e => setFormData({ ...formData, clientName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">TE ID *</label>
                  <input
                    required
                    value={formData.teId}
                    onChange={e => setFormData({ ...formData, teId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Client WhatsApp Mobile</label>
                  <input
                    value={formData.clientPhone || ''}
                    onChange={e => setFormData({ ...formData, clientPhone: e.target.value })}
                    placeholder="10-digit mobile"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Department</label>
                  <select
                    value={formData.department}
                    onChange={e => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  >
                    {OFFICIAL_DEPARTMENTS.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Billing Model</label>
                  <select
                    value={formData.billingModel || 'Plan Based'}
                    onChange={e => setFormData({ ...formData, billingModel: e.target.value as BillingModel })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  >
                    <option value="Plan Based">Plan Based</option>
                    <option value="Per Student">Per Student</option>
                    <option value="Trial">Trial</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Training Stage</label>
                  <select
                    value={formData.trainingStage || 'Completed'}
                    onChange={e => setFormData({ ...formData, trainingStage: e.target.value as TrainingStage })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Active Students</label>
                  <input
                    type="number"
                    value={formData.studentCount}
                    onChange={e => setFormData({ ...formData, studentCount: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Subscription Amount (₹)</label>
                  <input
                    type="number"
                    required
                    value={formData.amcAmount}
                    onChange={e => setFormData({ ...formData, amcAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Setup Remaining (₹)</label>
                  <input
                    type="number"
                    value={formData.setupRemaining || 0}
                    onChange={e => setFormData({ ...formData, setupRemaining: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Payment Status</label>
                  <select
                    value={formData.paymentStatus}
                    onChange={e => setFormData({ ...formData, paymentStatus: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                    <option value="Grace Period">Grace Period</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Deactivated Students (Retention)</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.deactivatedStudentsCount || 0}
                    onChange={e => setFormData({ ...formData, deactivatedStudentsCount: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Deactivated Retention Start Date</label>
                  <input
                    type="date"
                    value={formData.deactivatedStudentsSinceDate || ''}
                    onChange={e => setFormData({ ...formData, deactivatedStudentsSinceDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Software URL</label>
                <input
                  value={formData.softwareUrl || ''}
                  onChange={e => setFormData({ ...formData, softwareUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Remarks</label>
                <textarea
                  rows={2}
                  value={formData.remarks || ''}
                  onChange={e => setFormData({ ...formData, remarks: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onCloseModal}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                >
                  {editingRecord ? 'Save Changes' : 'Create Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isTsvImportOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet size={18} className="text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Import Sheet TSV (Billing Ledger)</h3>
              </div>
              <button type="button" onClick={onCloseTsv} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <textarea
              rows={7}
              value={tsvText}
              onChange={e => setTsvText(e.target.value)}
              placeholder="TE-1045	Jamia Public School	TaleemPro	Basic	450	10	Monthly	1500	Pending	2026-10-01	2027-01-01"
              className="w-full p-3 font-mono text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onCloseTsv}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onImportTsv}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                Import Rows
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
