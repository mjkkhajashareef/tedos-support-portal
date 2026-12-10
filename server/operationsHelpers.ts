/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export function resolveTabByBillingModel(model?: string): string {
  if (model === "Per Student") return "Per Student Client's";
  if (model === "Trial") return "Trial Clients";
  return "Plan Based Client's";
}

export function resolveTabByLifecycle(lifecycle: string, billingModel?: string): string {
  const norm = (lifecycle || "").toLowerCase();
  if (norm.includes("hold") || norm.includes("suspend")) return "Hold Client's";
  if (norm.includes("deactivat") || norm.includes("remov")) return "Removed Clients";
  if (norm.includes("trial")) return "Trial Clients";
  return resolveTabByBillingModel(billingModel);
}

export function matchesBillingIdentity(rec: any, teId?: string, clientId?: string, clientName?: string): boolean {
  const t = String(teId || "").trim().toLowerCase();
  const c = String(clientId || "").trim().toLowerCase();
  const n = String(clientName || "").trim().toLowerCase();
  return Boolean(
    (t && String(rec?.teId || "").toLowerCase() === t) ||
    (c && String(rec?.id || "").toLowerCase() === c) ||
    (n && String(rec?.clientName || "").toLowerCase() === n)
  );
}

export function buildOnboardedBillingRecord(b: any, now: string) {
  const setupAmount = Math.max(0, Number(b.setupAmount) || 0);
  const setupPaid = Math.max(0, Number(b.setupPaid) || 0);
  const setupRemaining = Math.max(0, setupAmount - setupPaid);
  const subAmount = Math.max(0, Number(b.amcAmount) || 0);
  const billingModel = b.billingModel || "Plan Based";
  const operationsStatus = billingModel === "Trial" ? "Trial" : (b.operationsStatus || "Active");
  const totalOutstanding = setupRemaining + (b.paymentStatus === "Paid" ? 0 : subAmount);

  return {
    id: b.id || `bil-${b.teId}`,
    teId: String(b.teId).trim(),
    clientName: String(b.clientName).trim(),
    contactName: String(b.contactName || "").trim(),
    clientPhone: String(b.clientPhone || "").trim(),
    operatorPhone: String(b.operatorPhone || "").trim(),
    department: String(b.department || "TaleemPro").trim(),
    institutionTags: Array.isArray(b.institutionTags) ? b.institutionTags : [],
    softwareUrl: String(b.softwareUrl || "").trim(),
    plan: String(b.plan || "Basic").trim(),
    billingModel,
    perStudentRate: Number(b.perStudentRate) || 0,
    studentCount: Number(b.studentCount) || 0,
    storageUsageGb: Number(b.storageUsageGb) || 1.0,
    billingFrequency: b.billingFrequency || "Monthly",
    billingStartDate: b.billingStartDate || now.slice(0, 10),
    amcAmount: subAmount,
    monthlySubscription: b.billingFrequency === "Yearly" ? Math.round(subAmount / 12) : subAmount,
    setupAmount,
    setupPaid,
    setupRemaining,
    monthsDue: b.paymentStatus === "Paid" ? 0 : 1,
    subscriptionDue: b.paymentStatus === "Paid" ? 0 : subAmount,
    totalOutstanding,
    paymentStatus: b.paymentStatus || (totalOutstanding > 0 ? "Pending" : "Paid"),
    lastPaymentDate: setupPaid > 0 ? now.slice(0, 10) : "",
    nextRenewalDate: b.nextRenewalDate || now.slice(0, 10),
    operationsStatus,
    trainingStage: b.trainingStage || "Pending",
    assignedExecutive: String(b.assignedExecutive || "Sumayya").trim(),
    activeModules: Array.isArray(b.activeModules) ? b.activeModules : ["Attendance", "Fees", "Exams"],
    remarks: String(b.remarks || "").trim(),
    updatedAt: now,
  };
}

export function applyPaymentToBillingRecord(rec: any, amountPaid: number, paymentType: string, paymentDate: string, nowIso: string) {
  let setupPaid = Number(rec.setupPaid) || 0;
  let setupRemaining = Number(rec.setupRemaining) || 0;
  let subscriptionDue = Number(rec.subscriptionDue) || 0;
  const currentTotal =
    typeof rec.totalOutstanding === "number"
      ? rec.totalOutstanding
      : setupRemaining + subscriptionDue;

  if (paymentType === "Setup Fee") {
    setupPaid += amountPaid;
    setupRemaining = Math.max(0, setupRemaining - amountPaid);
  } else {
    subscriptionDue = Math.max(0, subscriptionDue - amountPaid);
  }

  const nextOutstanding = Math.max(0, currentTotal - amountPaid);
  return {
    nextOutstanding,
    updatedRecord: {
      ...rec,
      setupPaid,
      setupRemaining,
      subscriptionDue,
      totalOutstanding: nextOutstanding,
      lastPaymentDate: paymentDate,
      paymentStatus: nextOutstanding <= 0 ? "Paid" : "Pending",
      monthsDue: nextOutstanding <= 0 ? 0 : rec.monthsDue,
      updatedAt: nowIso,
    },
  };
}
