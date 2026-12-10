/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ClientUsageBillingEntry,
  PaymentModeOption,
  PaymentReceiptRecord,
  PaymentTypeOption
} from '../../../types';
import {
  BANK_RECEIPT_DETAILS,
  buildBilingualReceiptMessage,
  computeOutstandingBalance
} from '../../../utils/billingPolicy';
import { buildWaMeUrl, detectClientBrand, sendInteraktMessage } from '../../../utils/whatsappUtils';
import { emitSystemToast } from '../../common/SystemToastStack';
import { CheckCircle2, Copy, ExternalLink, Printer, Receipt, Send, X } from 'lucide-react';

interface PaymentReceiptModalProps {
  record: ClientUsageBillingEntry | null;
  clientPayments: PaymentReceiptRecord[];
  isUrdu: boolean;
  onClose: () => void;
  onRecordPayment: (
    payload: Omit<PaymentReceiptRecord, 'id' | 'receiptNumber' | 'remainingBalanceAfter' | 'createdAt'>
  ) => Promise<PaymentReceiptRecord>;
}

export const PaymentReceiptModal: React.FC<PaymentReceiptModalProps> = ({
  record,
  clientPayments,
  isUrdu,
  onClose,
  onRecordPayment
}) => {
  const defaultAmount = record ? Math.max(0, computeOutstandingBalance(record) || Number(record.amcAmount) || 0) : 0;
  const [amountPaid, setAmountPaid] = useState(String(defaultAmount));
  const [paymentType, setPaymentType] = useState<PaymentTypeOption>('Monthly Subscription');
  const [paymentMode, setPaymentMode] = useState<PaymentModeOption>('Axis Bank Transfer');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [generatedReceipt, setGeneratedReceipt] = useState<PaymentReceiptRecord | null>(null);
  const [sendingWa, setSendingWa] = useState(false);

  const history = useMemo(
    () =>
      record
        ? clientPayments.filter(
            p =>
              (record.teId && p.teId.toLowerCase() === record.teId.toLowerCase()) ||
              p.clientName.toLowerCase() === record.clientName.toLowerCase()
          )
        : [],
    [clientPayments, record]
  );

  if (!record) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Math.max(0, Number(amountPaid) || 0);
    if (numericAmount <= 0) return;

    setSubmitting(true);
    try {
      const receipt = await onRecordPayment({
        clientId: record.id,
        teId: record.teId,
        clientName: record.clientName,
        amountPaid: numericAmount,
        paymentType,
        paymentMode,
        transactionRef: transactionRef.trim(),
        paymentDate,
        recordedBy: 'Accounts Desk',
        notes: notes.trim()
      });
      setGeneratedReceipt(receipt);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendWhatsAppReceipt = async (receipt: PaymentReceiptRecord) => {
    const phone = record.clientPhone || record.operatorPhone || '';
    const msg = buildBilingualReceiptMessage(
      receipt.clientName,
      receipt.receiptNumber,
      receipt.amountPaid,
      receipt.remainingBalanceAfter,
      receipt.paymentMode,
      isUrdu
    );

    if (!phone) {
      await navigator.clipboard.writeText(msg);
      emitSystemToast({ title: 'Receipt Message Copied', message: 'No client phone saved; copied message.', type: 'info' });
      return;
    }

    setSendingWa(true);
    try {
      const res = await sendInteraktMessage({
        phoneNumber: phone,
        message: msg,
        clientName: receipt.clientName,
        clientBrand: detectClientBrand({ name: receipt.clientName, department: record.department }),
        templateKey: 'payment_receipt',
        templateValues: [
          receipt.clientName,
          receipt.receiptNumber,
          `₹${receipt.amountPaid.toLocaleString()}`,
          `₹${receipt.remainingBalanceAfter.toLocaleString()}`
        ]
      });
      emitSystemToast({
        title: res.channel === 'INTERAKT_CENTRAL_WABA' ? 'Receipt Sent via Interakt' : 'WhatsApp Web Ready',
        message: res.message || `Receipt ${receipt.receiptNumber} prepared.`,
        type: 'success'
      });
    } finally {
      setSendingWa(false);
    }
  };

  const activeReceipt = generatedReceipt || history[0] || null;
  const waFallback = activeReceipt
    ? buildWaMeUrl(
        record.clientPhone || record.operatorPhone || '',
        buildBilingualReceiptMessage(
          activeReceipt.clientName,
          activeReceipt.receiptNumber,
          activeReceipt.amountPaid,
          activeReceipt.remainingBalanceAfter,
          activeReceipt.paymentMode,
          isUrdu
        )
      )
    : '';

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-5 print:border-none print:shadow-none">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 print:hidden">
          <div className="flex items-center gap-2.5">
            <Receipt className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isUrdu ? 'ادائیگی وصولی اور رسید جنریٹر' : 'Receive Payment & Branded Receipt'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                {record.clientName} ({record.teId})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {!generatedReceipt && (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs print:hidden">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Amount Paid (₹) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={amountPaid}
                  onChange={e => setAmountPaid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono tabular-nums font-semibold"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Payment Type</label>
                <select
                  value={paymentType}
                  onChange={e => setPaymentType(e.target.value as PaymentTypeOption)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="Setup Fee">Setup Fee</option>
                  <option value="Monthly Subscription">Monthly Subscription</option>
                  <option value="Yearly Subscription">Yearly Subscription</option>
                  <option value="Arrears/Recovery">Arrears/Recovery</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Payment Mode</label>
                <select
                  value={paymentMode}
                  onChange={e => setPaymentMode(e.target.value as PaymentModeOption)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="Axis Bank Transfer">Axis Bank Transfer</option>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Transaction Ref / UTR</label>
                <input
                  type="text"
                  value={transactionRef}
                  onChange={e => setTransactionRef(e.target.value)}
                  placeholder="UTR / UPI Ref / Cheque #"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Payment Date</label>
                <input
                  type="date"
                  value={paymentDate}
                  onChange={e => setPaymentDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Optional remark"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 size={14} />
                {submitting ? 'Generating Receipt...' : 'Save Payment & Generate Receipt'}
              </button>
            </div>
          </form>
        )}

        {/* Branded Printable Techno Evident Pvt. Ltd. Payment Receipt */}
        {activeReceipt && (
          <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {BANK_RECEIPT_DETAILS.companyName}
                </h3>
                <p className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                  {BANK_RECEIPT_DETAILS.bankName} · A/c: {BANK_RECEIPT_DETAILS.accountNumber} · IFSC: {BANK_RECEIPT_DETAILS.ifscCode}
                </p>
              </div>
              <div className="text-left sm:text-right font-mono text-xs">
                <div className="font-bold text-emerald-700 dark:text-emerald-400">{activeReceipt.receiptNumber}</div>
                <div className="text-slate-500 dark:text-slate-400">{activeReceipt.paymentDate}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Institution</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{activeReceipt.clientName} ({activeReceipt.teId})</span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Payment Category & Mode</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{activeReceipt.paymentType} · {activeReceipt.paymentMode}</span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Paid Amount</span>
                <span className="text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  ₹{activeReceipt.amountPaid.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Remaining Balance</span>
                <span className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  ₹{activeReceipt.remainingBalanceAfter.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="border-t border-slate-200 dark:border-slate-800 pt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
              <span>Ref: <strong className="font-mono">{activeReceipt.transactionRef || 'Confirmed'}</strong></span>
              <span>Authorized Signatory: <strong className="text-slate-900 dark:text-slate-100">{BANK_RECEIPT_DETAILS.signatory}</strong></span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                <Printer size={13} />
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={async () => {
                  const text = buildBilingualReceiptMessage(
                    activeReceipt.clientName,
                    activeReceipt.receiptNumber,
                    activeReceipt.amountPaid,
                    activeReceipt.remainingBalanceAfter,
                    activeReceipt.paymentMode,
                    isUrdu
                  );
                  await navigator.clipboard.writeText(text);
                  emitSystemToast({ title: 'Receipt Text Copied', message: activeReceipt.receiptNumber, type: 'info' });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              >
                <Copy size={13} />
                Copy Text
              </button>
              <button
                type="button"
                disabled={sendingWa}
                onClick={() => handleSendWhatsAppReceipt(activeReceipt)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                <Send size={13} />
                {sendingWa ? 'Sending...' : 'Send via Interakt'}
              </button>
              <a
                href={waFallback}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-500/40 text-emerald-700 dark:text-emerald-400 text-xs font-medium hover:bg-emerald-500/10"
              >
                <ExternalLink size={12} />
                WhatsApp Link
              </a>
            </div>
          </div>
        )}

        {history.length > 0 && (
          <div className="space-y-2 print:hidden">
            <h4 className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">
              Recent Receipts ({history.length})
            </h4>
            <div className="space-y-1.5 max-h-36 overflow-y-auto text-xs">
              {history.slice(0, 6).map(h => (
                <div key={h.id} className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800">
                  <span className="font-mono">{h.receiptNumber} · {h.paymentDate}</span>
                  <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                    ₹{h.amountPaid.toLocaleString()} ({h.paymentMode})
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
