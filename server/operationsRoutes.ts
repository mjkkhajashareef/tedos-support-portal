/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { syncPayloadToGAS, fetchFromGAS, stripFormulaColumns } from "./gasSync.ts";
import { registerOverServiceRoutes } from "./overServiceRoutes.ts";
import {
  applyPaymentToBillingRecord,
  buildOnboardedBillingRecord,
  matchesBillingIdentity,
  resolveTabByBillingModel,
  resolveTabByLifecycle
} from "./operationsHelpers.ts";

export interface OperationsRoutesDeps {
  dataDir: string;
  clientBillingFile: string;
  clientUrlsFile: string;
  readJsonFile: <T>(filePath: string, defaultValue: T) => T;
  writeJsonFile: (filePath: string, data: any) => void;
}

export function registerOperationsRoutes(app: express.Application, deps: OperationsRoutesDeps) {
  registerOverServiceRoutes(app, deps);
  const interactionsFile = path.join(deps.dataDir, "client_interactions.json");
  const paymentsFile = path.join(deps.dataDir, "payments.json");
  const receiptsFile = path.join(deps.dataDir, "receipts.json");

  const readUnifiedReceipts = () => {
    const payList = deps.readJsonFile<any[]>(paymentsFile, []);
    const rcptList = deps.readJsonFile<any[]>(receiptsFile, []);
    const map = new Map<string, any>();
    [...rcptList, ...payList].forEach((item, idx) => {
      if (!item) return;
      const key = String(item.id || item.receiptNumber || `rcpt-${idx}`);
      if (!map.has(key)) map.set(key, item);
    });
    return Array.from(map.values()).sort((a, b) =>
      String(b.createdAt || b.paymentDate || "").localeCompare(String(a.createdAt || a.paymentDate || ""))
    );
  };

  app.get("/api/client-interactions", (req, res) => {
    const all = deps.readJsonFile<any[]>(interactionsFile, []);
    const teId = String(req.query.teId || "").trim().toLowerCase();
    const clientId = String(req.query.clientId || "").trim().toLowerCase();
    const filtered = teId || clientId
      ? all.filter(i =>
          (teId && String(i.teId || "").toLowerCase() === teId) ||
          (clientId && String(i.clientId || "").toLowerCase() === clientId)
        )
      : all;
    res.json({ success: true, count: filtered.length, interactions: filtered });
  });

  app.post("/api/client-interactions", async (req, res) => {
    try {
      const body = req.body || {};
      if (!body.clientName || !body.detailedSummary) {
        return res.status(400).json({ success: false, error: "clientName and detailedSummary are required" });
      }
      const now = new Date();
      const entry = {
        id: body.id || `int-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        clientId: String(body.clientId || body.teId || "").trim(),
        teId: String(body.teId || body.clientId || "").trim(),
        clientName: String(body.clientName).trim(),
        timestamp: body.timestamp || now.toISOString(),
        date: body.date || now.toLocaleDateString("en-CA"),
        time: body.time || now.toTimeString().slice(0, 5),
        executiveName: String(body.executiveName || "Support Team").trim(),
        executiveRole: String(body.executiveRole || "Support Executive").trim(),
        workType: String(body.workType || "Follow Up").trim(),
        outcomeStatus: String(body.outcomeStatus || "Connected").trim(),
        nextFollowUpDate: String(body.nextFollowUpDate || "").trim(),
        detailedSummary: String(body.detailedSummary).trim(),
        softwareUsage: body.softwareUsage || undefined,
        recoveryAction: body.recoveryAction || undefined,
        channel: body.channel || "Support Portal",
      };

      const existingList = deps.readJsonFile<any[]>(interactionsFile, []);
      const updatedList = [entry, ...existingList.filter(i => i && i.id !== entry.id)];
      deps.writeJsonFile(interactionsFile, updatedList);

      const billingList = deps.readJsonFile<any[]>(deps.clientBillingFile, []);
      let billingChanged = false;
      const updatedBilling = billingList.map(b => {
        if (!matchesBillingIdentity(b, entry.teId, entry.clientId, entry.clientName)) return b;
        billingChanged = true;
        return {
          ...b,
          lastContactDate: entry.date,
          nextFollowUpDate: entry.nextFollowUpDate || b.nextFollowUpDate,
          remarks: entry.detailedSummary,
          recoveryCategory: entry.recoveryAction || b.recoveryCategory,
          updatedAt: now.toISOString(),
        };
      });
      if (billingChanged) deps.writeJsonFile(deps.clientBillingFile, updatedBilling);

      const gasRes = await syncPayloadToGAS(
        {
          action: "addInteraction",
          id: entry.id,
          teId: entry.teId,
          clientName: entry.clientName,
          date: entry.date,
          startTime: entry.time,
          supportName: entry.executiveName,
          executiveName: entry.executiveName,
          workType: entry.workType,
          status: entry.outcomeStatus,
          nextFollowUpDate: entry.nextFollowUpDate,
          summary: entry.detailedSummary,
          softwareUsage: entry.softwareUsage || "",
          recoveryAction: entry.recoveryAction || "",
        },
        { target: "main", queryAction: "addInteraction", sheetTab: "Daily Work Log" }
      );
      res.json({ success: true, interaction: entry, count: updatedList.length, ...gasRes });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.post("/api/client-billing/onboard", async (req, res) => {
    try {
      const b = req.body || {};
      if (!b.clientName || !b.teId) {
        return res.status(400).json({ success: false, error: "teId and clientName are required" });
      }
      const now = new Date().toISOString();
      const newBillingRecord = buildOnboardedBillingRecord(b, now);

      const billingList = deps.readJsonFile<any[]>(deps.clientBillingFile, []);
      const filtered = billingList.filter(
        x => String(x.teId || "").toLowerCase() !== newBillingRecord.teId.toLowerCase()
      );
      deps.writeJsonFile(deps.clientBillingFile, [newBillingRecord, ...filtered]);

      const clientUrls = deps.readJsonFile<Record<string, any>>(deps.clientUrlsFile, {});
      const urlRec = {
        teId: newBillingRecord.teId,
        clientName: newBillingRecord.clientName,
        phone: newBillingRecord.clientPhone,
        operatorPhone: newBillingRecord.operatorPhone,
        assignedSupport: newBillingRecord.assignedExecutive,
        department: newBillingRecord.department,
        plan: newBillingRecord.plan,
        status: newBillingRecord.operationsStatus,
        url: newBillingRecord.softwareUrl,
        softwareUrl: newBillingRecord.softwareUrl,
        remarks: newBillingRecord.remarks,
        updatedAt: now,
      };
      clientUrls[newBillingRecord.teId] = urlRec;
      clientUrls[newBillingRecord.clientName] = urlRec;
      deps.writeJsonFile(deps.clientUrlsFile, clientUrls);

      const targetTab = resolveTabByBillingModel(newBillingRecord.billingModel);
      const safeSheetPayload = stripFormulaColumns(
        {
          action: "addNewClient",
          targetSheet: targetTab,
          teId: newBillingRecord.teId,
          clientName: newBillingRecord.clientName,
          contactName: newBillingRecord.contactName,
          clientContact: newBillingRecord.clientPhone,
          operatorContact: newBillingRecord.operatorPhone,
          institutionTags: newBillingRecord.institutionTags.join(", "),
          billingModel: newBillingRecord.billingModel,
          plan: newBillingRecord.plan,
          perStudentRate: newBillingRecord.perStudentRate,
          studentCount: newBillingRecord.studentCount,
          setupFee: newBillingRecord.setupAmount,
          setupPaid: newBillingRecord.setupPaid,
          subscriptionAmount: newBillingRecord.amcAmount,
          billingFrequency: newBillingRecord.billingFrequency,
          billingStartDate: newBillingRecord.billingStartDate,
          softwareUrl: newBillingRecord.softwareUrl,
          assignedSupport: newBillingRecord.assignedExecutive,
          trainingStage: newBillingRecord.trainingStage,
          remarks: newBillingRecord.remarks,
        },
        targetTab
      );

      const [billingSync, supportSync] = await Promise.all([
        syncPayloadToGAS(safeSheetPayload, { target: "billing", queryAction: "addNewClient", sheetTab: targetTab }),
        syncPayloadToGAS(
          stripFormulaColumns(
            { ...safeSheetPayload, action: "onboardClient", targetSheet: "Support Clients" },
            "Support Clients"
          ),
          { target: "main", queryAction: "onboardClient", sheetTab: "Support Clients" }
        ),
      ]);

      res.json({
        success: true,
        billingRecord: newBillingRecord,
        targetTab,
        sheetSynced: billingSync.sheetSynced || supportSync.sheetSynced,
        sheetMessage: billingSync.sheetSynced ? billingSync.sheetMessage : supportSync.sheetMessage,
      });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.get("/api/payments", (req, res) => {
    const payments = readUnifiedReceipts();
    const teId = String(req.query.teId || "").trim().toLowerCase();
    const filtered = teId ? payments.filter(p => String(p.teId || "").toLowerCase() === teId) : payments;
    res.json({ success: true, count: filtered.length, payments: filtered });
  });

  app.post("/api/payments", async (req, res) => {
    try {
      const p = req.body || {};
      const amountPaid = Math.max(0, Number(p.amountPaid) || 0);
      if (!p.clientName || amountPaid <= 0) {
        return res.status(400).json({ success: false, error: "clientName and positive amountPaid are required" });
      }
      const now = new Date();
      const paymentDate = p.paymentDate || now.toLocaleDateString("en-CA");
      const billingList = deps.readJsonFile<any[]>(deps.clientBillingFile, []);
      let remainingBalanceAfter = 0;
      let targetBillingRecord: any = null;

      const updatedBilling = billingList.map(rec => {
        if (!matchesBillingIdentity(rec, p.teId, p.clientId, p.clientName)) return rec;
        const applied = applyPaymentToBillingRecord(rec, amountPaid, p.paymentType, paymentDate, now.toISOString());
        remainingBalanceAfter = applied.nextOutstanding;
        targetBillingRecord = applied.updatedRecord;
        return targetBillingRecord;
      });
      if (targetBillingRecord) deps.writeJsonFile(deps.clientBillingFile, updatedBilling);

      const receipt = {
        id: p.id || `pay-${Date.now()}`,
        receiptNumber: p.receiptNumber || `RCPT-${paymentDate.replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`,
        clientId: p.clientId || targetBillingRecord?.id || "",
        teId: p.teId || targetBillingRecord?.teId || "",
        clientName: p.clientName,
        amountPaid,
        paymentType: p.paymentType || "Monthly Subscription",
        paymentMode: p.paymentMode || "Axis Bank Transfer",
        transactionRef: String(p.transactionRef || "").trim(),
        paymentDate,
        remainingBalanceAfter,
        recordedBy: p.recordedBy || "Accounts Team",
        notes: p.notes || "",
        createdAt: now.toISOString(),
      };

      const payments = readUnifiedReceipts();
      const updatedPayments = [receipt, ...payments.filter(x => x.id !== receipt.id)];
      deps.writeJsonFile(paymentsFile, updatedPayments);
      deps.writeJsonFile(receiptsFile, updatedPayments);

      const targetTab = resolveTabByBillingModel(targetBillingRecord?.billingModel);
      const gasRes = await syncPayloadToGAS(
        stripFormulaColumns(
          {
            action: "recordPayment",
            targetSheet: targetTab,
            teId: receipt.teId,
            clientName: receipt.clientName,
            receiptNumber: receipt.receiptNumber,
            amountPaid: receipt.amountPaid,
            paymentType: receipt.paymentType,
            paymentMode: receipt.paymentMode,
            transactionRef: receipt.transactionRef,
            paymentDate: receipt.paymentDate,
            remainingBalanceAfter: receipt.remainingBalanceAfter,
          },
          targetTab
        ),
        { target: "billing", queryAction: "recordPayment", sheetTab: targetTab }
      );

      res.json({
        success: true,
        receipt,
        updatedBillingRecord: targetBillingRecord,
        ...gasRes,
      });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // 4. 1-Click Lifecycle Action Bar (Active | Trial | Hold / Suspended | Deactivated)
  app.post("/api/client-lifecycle", async (req, res) => {
    try {
      const { teId, clientId, clientName, operationsStatus, performedBy, performedByRole, reason } = req.body || {};
      if (!operationsStatus || (!teId && !clientId && !clientName)) {
        return res.status(400).json({ success: false, error: "client identifier and operationsStatus are required" });
      }

      const callerRole = String(req.headers["x-tedos-user-role"] || performedByRole || "").trim().toLowerCase();
      const billingList = deps.readJsonFile<any[]>(deps.clientBillingFile, []);
      const existingRec = billingList.find(rec =>
        (teId && String(rec.teId || "").toLowerCase() === String(teId).toLowerCase()) ||
        (clientId && String(rec.id || "").toLowerCase() === String(clientId).toLowerCase()) ||
        (clientName && String(rec.clientName || "").toLowerCase() === String(clientName).toLowerCase())
      );

      if (callerRole === "support executive") {
        const stage = String(existingRec?.trainingStage || req.body?.trainingStage || "").trim().toLowerCase();
        const usage = String(existingRec?.softwareUsage || existingRec?.operationsStatus || "").trim().toLowerCase();
        const isEditableTrainingStage = stage === "pending" || stage === "in progress";
        if (!existingRec || !isEditableTrainingStage || usage.includes("regular")) {
          return res.status(403).json({
            success: false,
            error: "Post-training accounts are read-only for Support Executives. Contact Manager/COO to change lifecycle status."
          });
        }
      }

      const now = new Date().toISOString();
      let updatedRecord: any = null;

      const updatedBilling = billingList.map(rec => {
        const match =
          (teId && String(rec.teId || "").toLowerCase() === String(teId).toLowerCase()) ||
          (clientId && String(rec.id || "").toLowerCase() === String(clientId).toLowerCase()) ||
          (clientName && String(rec.clientName || "").toLowerCase() === String(clientName).toLowerCase());
        if (!match) return rec;
        updatedRecord = {
          ...rec,
          operationsStatus,
          remarks: reason ? `[Lifecycle -> ${operationsStatus}] ${reason}` : rec.remarks,
          updatedAt: now,
        };
        return updatedRecord;
      });

      if (updatedRecord) deps.writeJsonFile(deps.clientBillingFile, updatedBilling);

      // Append immutable interaction note for audit trail
      const interactions = deps.readJsonFile<any[]>(interactionsFile, []);
      interactions.unshift({
        id: `int-life-${Date.now()}`,
        clientId: clientId || updatedRecord?.id || teId || "",
        teId: teId || updatedRecord?.teId || "",
        clientName: clientName || updatedRecord?.clientName || "Client",
        timestamp: now,
        date: now.slice(0, 10),
        time: new Date().toTimeString().slice(0, 5),
        executiveName: performedBy || "Leadership",
        executiveRole: "Management",
        workType: "Lifecycle Update",
        outcomeStatus: operationsStatus,
        detailedSummary: `Lifecycle switched to ${operationsStatus}${reason ? `: ${reason}` : "."}`,
        channel: "Support Portal",
      });
      deps.writeJsonFile(interactionsFile, interactions);

      const targetTab = resolveTabByLifecycle(operationsStatus, updatedRecord?.billingModel);
      const [billingGas, mainGas] = await Promise.all([
        syncPayloadToGAS(
          stripFormulaColumns(
            {
              action: "updateLifecycleStatus",
              targetSheet: targetTab,
              teId: teId || updatedRecord?.teId || "",
              clientName: clientName || updatedRecord?.clientName || "",
              operationsStatus,
              performedBy: performedBy || "Leadership",
              reason: reason || "",
            },
            targetTab
          ),
          { target: "billing", queryAction: "updateLifecycleStatus", sheetTab: targetTab }
        ),
        syncPayloadToGAS(
          {
            action: "updateLifecycle",
            targetSheet: "Support Clients",
            teId: teId || updatedRecord?.teId || "",
            clientName: clientName || updatedRecord?.clientName || "",
            operationsStatus,
            removeFromSupportClients: operationsStatus === "Hold / Suspended" || operationsStatus === "Deactivated",
            restoreToSupportClients: operationsStatus === "Active",
          },
          { target: "main", queryAction: "updateLifecycle", sheetTab: "Support Clients" }
        ),
      ]);

      res.json({
        success: true,
        operationsStatus,
        targetTab,
        updatedBillingRecord: updatedRecord,
        sheetSynced: billingGas.sheetSynced || mainGas.sheetSynced,
        sheetMessage: `${billingGas.sheetMessage} | ${mainGas.sheetMessage}`,
      });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // 5. Force 2-Way Sync Now (Push formula-safe local updates & Pull recalculated balances)
  app.post("/api/sync/force-two-way", async (_req, res) => {
    try {
      const localBilling = deps.readJsonFile<any[]>(deps.clientBillingFile, []);
      const recentRecords = localBilling.slice(0, 30).map(rec =>
        stripFormulaColumns(rec, resolveTabByBillingModel(rec.billingModel))
      );

      const [pushBilling, pullMain, pullBilling] = await Promise.all([
        syncPayloadToGAS(
          { action: "batchSyncBilling", records: recentRecords },
          { target: "billing", queryAction: "batchSyncBilling" }
        ),
        fetchFromGAS("getClients", "main"),
        fetchFromGAS("getAllBillingData", "billing"),
      ]);

      if (pullBilling.success && Array.isArray(pullBilling.data?.billing) && pullBilling.data.billing.length > 0) {
        const merged = new Map<string, any>();
        localBilling.forEach(item => { if (item?.teId || item?.id) merged.set(item.teId || item.id, item); });
        pullBilling.data.billing.forEach((remote: any) => {
          const key = remote?.teId || remote?.id;
          if (!key) return;
          const prev = merged.get(key) || {};
          merged.set(key, { ...prev, ...remote, updatedAt: new Date().toISOString() });
        });
        deps.writeJsonFile(deps.clientBillingFile, Array.from(merged.values()));
      }

      const finalBilling = deps.readJsonFile<any[]>(deps.clientBillingFile, []);
      res.json({
        success: true,
        syncedAt: new Date().toISOString(),
        pushedCount: recentRecords.length,
        billingCount: finalBilling.length,
        mainClientsPulled: Array.isArray(pullMain.data?.clients) ? pullMain.data.clients.length : 0,
        billingSynced: pushBilling.sheetSynced || pullBilling.success,
        mainSynced: pullMain.success,
        billing: finalBilling,
      });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });
}
