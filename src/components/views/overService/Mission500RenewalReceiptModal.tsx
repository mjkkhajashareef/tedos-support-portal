/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CheckCircle2, Copy, ExternalLink, Printer, Receipt, Send, X } from 'lucide-react';
import { Mission500Project, Mission500RenewalEvaluation, Mission500RenewalReceipt } from '../../../types';
import { BANK_RECEIPT_DETAILS } from '../../../utils/billingPolicy';
import { addYearsIso, MISSION500_ANNUAL_HOSTING_FEE } from '../../../utils/mission500RenewalEngine';
import { buildWaMeUrl, sendInteraktMessage } from '../../../utils/whatsappUtils';
import { emitSystemToast } from '../../common/SystemToastStack';

interface Mission500RenewalReceiptModalProps {
  project: Mission500Project | null;
  evaluation: Mission500RenewalEvaluation | null;
  isUrdu: boolean;
  recordedBy: string;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

const escapeHtml = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const Mission500RenewalReceiptModal: React.FC<Mission500RenewalReceiptModalProps> = ({
  project,
  evaluation,
  isUrdu,
  recordedBy,
  onClose,
  onSuccess,
}) => {
  const defaultFee =
    evaluation && evaluation.annualRenewalFee > 0 ? evaluation.annualRenewalFee : MISSION500_ANNUAL_HOSTING_FEE;
  const currentDueDate =
    evaluation?.computedNextHostingRenewalDate || project?.nextHostingRenewalDate || new Date().toISOString().slice(0, 10);
  const projectedNextDate = addYearsIso(currentDueDate, 1);

  const [amountPaid, setAmountPaid] = useState(String(defaultFee));
  const [paymentMode, setPaymentMode] = useState('Axis Bank Transfer');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<Mission500RenewalReceipt | null>(null);
  const [sendingWa, setSendingWa] = useState(false);

  if (!project || !evaluation) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Math.max(0, Number(amountPaid) || MISSION500_ANNUAL_HOSTING_FEE);
    setSubmitting(true);
    try {
      const res = await fetch('/api/mission500/renewals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: project.projectId,
          leadId: project.leadId,
          institutionName: project.institutionName,
          domainName: project.domainName,
          mouReference: project.mouReference,
          phone: project.phone,
          amountPaid: numericAmount,
          paymentMode,
          transactionRef: transactionRef.trim(),
          paymentDate,
          recordedBy,
          notes: notes.trim(),
          currentNextHostingRenewalDate: currentDueDate,
          launchDate: project.launchDate,
          domainRenewalDate: evaluation.computedDomainRenewalDate || project.domainRenewalDate,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data.receipt) {
        throw new Error(data?.error || 'Could not save renewal receipt');
      }
      setReceipt(data.receipt);
      emitSystemToast({
        title: isUrdu ? '₹800 تجدید رسید محفوظ ہو گئی' : 'Mission 500 Renewal Receipt Recorded',
        message: `${data.receipt.receiptNumber} · Next Hosting Due: ${data.receipt.newNextHostingRenewalDate}`,
        type: 'success',
      });
      await onSuccess();
    } catch (err: any) {
      emitSystemToast({
        title: isUrdu ? 'رسید محفوظ نہ ہو سکی' : 'Renewal Receipt Error',
        message: err?.message || 'Unable to save receipt.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const buildReceiptText = (r: Mission500RenewalReceipt) =>
    isUrdu
      ? `السلام علیکم *${project.institutionNameUr || r.institutionName}*،\n*${BANK_RECEIPT_DETAILS.companyName}* کی جانب سے ویب سائٹ ہوسٹنگ تجدید رسید:\n• رسید نمبر: *${r.receiptNumber}*\n• ڈومین: *${r.domainName || r.projectId}*\n• وصول شدہ رقم: *₹${r.amountPaid}*\n• اگلی تجدید کی تاریخ: *${r.newNextHostingRenewalDate}*\n• بینک: ${BANK_RECEIPT_DETAILS.bankName} (A/C ${BANK_RECEIPT_DETAILS.accountNumber})\nجزاکم اللہ خیراً!`
      : `Assalamu Alaikum *${r.institutionName}*,\nOfficial Mission 500 Annual Hosting Renewal Receipt from *${BANK_RECEIPT_DETAILS.companyName}*:\n• Receipt No: *${r.receiptNumber}*\n• Domain: *${r.domainName || r.projectId}*\n${r.mouReference ? `• MOU Ref: ${r.mouReference}\n` : ''}• Amount Paid: *₹${r.amountPaid}* (${r.paymentMode})\n• New Next Hosting Renewal Date: *${r.newNextHostingRenewalDate}*\n• Bank: ${BANK_RECEIPT_DETAILS.bankName} | A/C ${BANK_RECEIPT_DETAILS.accountNumber} | IFSC ${BANK_RECEIPT_DETAILS.ifscCode}\nThank you!`;

  const handleSendWhatsAppReceipt = async (r: Mission500RenewalReceipt) => {
    const msg = buildReceiptText(r);
    try { await navigator.clipboard.writeText(msg); } catch {}
    if (!project.phone) {
      emitSystemToast({ title: 'Receipt Copied (No Phone)', message: 'WhatsApp receipt copied to clipboard.', type: 'info' });
      return;
    }
    setSendingWa(true);
    try {
      const res = await sendInteraktMessage({
        phoneNumber: project.phone,
        message: msg,
        clientName: r.institutionName,
      });
      emitSystemToast({
        title: res.success && !res.simulated ? 'Receipt Sent via Interakt' : 'Receipt Copied & Ready',
        message: res.success && !res.simulated ? `Dispatched to ${r.institutionName}` : 'Use the WhatsApp link button below.',
        type: res.success && !res.simulated ? 'success' : 'info',
      });
    } finally {
      setSendingWa(false);
    }
  };

  const handlePrintReceipt = (r: Mission500RenewalReceipt) => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }
    doc.open();
    doc.write(`<!DOCTYPE html><html><head><title>${escapeHtml(r.receiptNumber)}</title>
      <style>body{font-family:Inter,Arial,sans-serif;padding:28px;color:#0f172a;max-width:680px;margin:auto}
      .box{border:1px solid #cbd5e1;border-radius:12px;padding:22px}.row{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed #e2e8f0;font-size:13px}
      .hdr{border-bottom:2px solid #0f172a;padding-bottom:12px;margin-bottom:14px}.bank{margin-top:14px;background:#f8fafc;padding:12px;border-radius:8px;font-size:12px}</style></head>
      <body><div class="box"><div class="hdr"><h2 style="margin:0">${escapeHtml(BANK_RECEIPT_DETAILS.companyName)}</h2>
      <div style="font-size:12px;color:#475569">Mission 500 Annual Website Hosting Renewal Receipt</div></div>
      <div class="row"><span>Receipt No</span><strong>${escapeHtml(r.receiptNumber)}</strong></div>
      <div class="row"><span>Project / MOU Ref</span><strong>${escapeHtml(r.projectId)}${r.mouReference ? ' · ' + escapeHtml(r.mouReference) : ''}</strong></div>
      <div class="row"><span>Institution</span><strong>${escapeHtml(r.institutionName)}</strong></div>
      <div class="row"><span>Domain</span><strong>${escapeHtml(r.domainName || '-')}</strong></div>
      <div class="row"><span>Amount Paid</span><strong>₹${escapeHtml(r.amountPaid)}</strong></div>
      <div class="row"><span>Payment Mode / Ref</span><strong>${escapeHtml(r.paymentMode)}${r.transactionRef ? ' (' + escapeHtml(r.transactionRef) + ')' : ''}</strong></div>
      <div class="row"><span>Payment Date</span><strong>${escapeHtml(r.paymentDate)}</strong></div>
      <div class="row"><span>Next Hosting Renewal Date</span><strong>${escapeHtml(r.newNextHostingRenewalDate)}</strong></div>
      <div class="bank"><strong>Bank Account Details:</strong> ${escapeHtml(BANK_RECEIPT_DETAILS.companyName)} · ${escapeHtml(BANK_RECEIPT_DETAILS.bankName)}<br/>
      A/C No: ${escapeHtml(BANK_RECEIPT_DETAILS.accountNumber)} · IFSC: ${escapeHtml(BANK_RECEIPT_DETAILS.ifscCode)}<br/>
      Authorized Signatory: ${escapeHtml(BANK_RECEIPT_DETAILS.signatory)}</div></div></body></html>`);
    doc.close();
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-xs my-auto" dir={isUrdu ? 'rtl' : 'ltr'}>
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-600 text-white"><Receipt size={17} /></div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isUrdu ? '₹800 سالانہ ہوسٹنگ تجدید رسید ریکارڈ کریں' : 'Record ₹800 Annual Hosting Renewal Receipt'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {project.institutionName} · {project.projectId}{project.mouReference ? ` · ${project.mouReference}` : ''}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer">
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Official Techno Evident Pvt. Ltd. & Axis Bank Details */}
          <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/60 dark:bg-indigo-950/25 p-3.5 space-y-1">
            <div className="font-bold text-indigo-900 dark:text-indigo-200">{BANK_RECEIPT_DETAILS.companyName} — Official Bank Account</div>
            <div className="text-[11px] text-slate-700 dark:text-slate-300 font-mono">
              {BANK_RECEIPT_DETAILS.bankName} · A/C: <strong>{BANK_RECEIPT_DETAILS.accountNumber}</strong> · IFSC: <strong>{BANK_RECEIPT_DETAILS.ifscCode}</strong>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Authorized Signatory: {BANK_RECEIPT_DETAILS.signatory}
            </div>
          </div>

          {!receipt ? (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-[10px] uppercase text-slate-500 block">Domain / Website</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{project.domainName || 'Not Assigned'}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-500 block">Hosting Renewal Shift (+1 Year)</span>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    {currentDueDate} → {projectedNextDate}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Renewal Amount (₹) *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Payment Date *</label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Payment Mode</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="Axis Bank Transfer">Axis Bank Transfer</option>
                    <option value="UPI / QR (Axis Bank)">UPI / QR (Axis Bank)</option>
                    <option value="NEFT / IMPS">NEFT / IMPS</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">UTR / Transaction Reference</label>
                  <input
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    placeholder="UPI / UTR / Ref No."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Remarks</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional renewal confirmation notes..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Receipt size={14} />
                  <span>{submitting ? 'Saving & Updating Sheet...' : 'Confirm ₹800 Renewal & Sync Projects_Pipeline'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 space-y-2">
                <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-300 text-sm">
                  <CheckCircle2 size={17} />
                  <span>Receipt Generated: {receipt.receiptNumber}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>Amount Paid: <strong className="font-mono">₹{receipt.amountPaid}</strong></div>
                  <div>New Renewal Date: <strong className="font-mono text-emerald-700 dark:text-emerald-300">{receipt.newNextHostingRenewalDate}</strong></div>
                  <div className="col-span-2 text-slate-600 dark:text-slate-400">Sheet Sync: {receipt.sheetMessage}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={sendingWa}
                    onClick={() => handleSendWhatsAppReceipt(receipt)}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send size={13} />
                    <span>{sendingWa ? 'Sending...' : 'Send Receipt (Interakt WhatsApp)'}</span>
                  </button>
                  <a
                    href={buildWaMeUrl(project.phone, buildReceiptText(receipt))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-lg border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-semibold inline-flex items-center gap-1"
                  >
                    <ExternalLink size={13} />
                    <span>WhatsApp Web</span>
                  </a>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(buildReceiptText(receipt));
                      emitSystemToast({ title: 'Copied', message: 'Renewal receipt copied.', type: 'info' });
                    }}
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy size={13} />
                    <span>Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintReceipt(receipt)}
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Printer size={13} />
                    <span>Print</span>
                  </button>
                </div>
                <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold cursor-pointer">
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
