/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";

export interface Mission500RoutesDeps {
  dataDir: string;
  readJsonFile: <T>(filePath: string, defaultValue: T) => T;
  writeJsonFile: (filePath: string, data: any) => void;
}

const ALLOWED_GAS_HOSTS = new Set(["script.google.com", "script.googleusercontent.com"]);

function sanitizeMission500GasUrl(raw?: string): string {
  const trimmed = String(raw || "").trim().replace(/^["']|["']$/g, "");
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return "";
    if (!ALLOWED_GAS_HOSTS.has(parsed.hostname.toLowerCase())) return "";
    return parsed.toString();
  } catch {
    return "";
  }
}

function getMission500GasUrl(): string {
  return sanitizeMission500GasUrl(process.env.VITE_GAS_MISSION500_URL);
}

function addOneYearIso(dateStr?: string): string {
  const raw = String(dateStr || "").trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const base = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date();
  const next = new Date(base.getFullYear() + 1, base.getMonth(), base.getDate());
  const y = next.getFullYear();
  const m = String(next.getMonth() + 1).padStart(2, "0");
  const d = String(next.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isExcludedDealRow(row: any): boolean {
  const refund = String(row.refundStatus || "").toLowerCase();
  const payment = String(row.paymentStatus || "").toLowerCase();
  const mgr = String(row.managerStage || "").toLowerCase();
  const dev = String(row.developerStage || "").toLowerCase();
  return (
    refund.includes("refund") ||
    refund.includes("reject") ||
    refund.includes("cancel") ||
    payment.includes("refund") ||
    mgr.includes("reject") ||
    mgr.includes("cancel") ||
    mgr.includes("refund") ||
    dev.includes("cancel") ||
    dev.includes("reject")
  );
}

function normalizeProjectRow(raw: any, index: number) {
  const projectId = String(raw.projectId || raw.Project_ID || `M500-${index + 1}`).trim();
  const launchDate = String(raw.launchDate || raw.Launch_Date || "").trim();
  const nextHostingRenewalDate =
    String(raw.nextHostingRenewalDate || raw.Next_Hosting_Renewal_Date || "").trim() ||
    (launchDate ? addOneYearIso(launchDate) : "");
  const domainRenewalDate =
    String(raw.domainRenewalDate || raw.Domain_Renewal_Date || "").trim() ||
    (launchDate ? addOneYearIso(launchDate) : "");

  return {
    id: String(raw.id || `m500-${projectId.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`),
    projectId,
    leadId: String(raw.leadId || raw.Lead_ID || "").trim(),
    institutionName: String(raw.institutionName || raw.Institution_Name || "Unnamed Institution").trim(),
    institutionNameUr: String(raw.institutionNameUr || raw.Institution_Name_UR || "").trim(),
    contactPerson: String(raw.contactPerson || raw.Contact_Person || "").trim(),
    authorizedPersonUr: String(raw.authorizedPersonUr || raw.Authorized_Person_UR || "").trim(),
    phone: String(raw.phone || raw.Phone || "").trim(),
    city: String(raw.city || raw.City || "").trim(),
    executive: String(raw.executive || raw.Executive || "").trim(),
    packagePlan: String(raw.packagePlan || raw.Package_Plan || "Mission 500 Website").trim(),
    packageFee: Number(raw.packageFee ?? raw.Package_Fee) || 0,
    advancePaid: Number(raw.advancePaid ?? raw.Advance_Paid) || 0,
    remaining50Paid: Number(raw.remaining50Paid ?? raw.Remaining_50_Paid) || 0,
    developerStage: String(raw.developerStage || raw.Developer_Stage || "").trim(),
    managerStage: String(raw.managerStage || raw.Manager_Stage || "").trim(),
    domainName: String(raw.domainName || raw.Domain_Name || "").trim(),
    updatedAt: String(raw.updatedAt || raw.Updated_At || new Date().toISOString().slice(0, 10)).trim(),
    launchDate,
    domainRenewalDate,
    nextHostingRenewalDate,
    hostingRenewalStatus: String(raw.hostingRenewalStatus || raw.Hosting_Renewal_Status || "").trim(),
    mouReference: String(raw.mouReference || raw.MOU_Reference || "").trim(),
    dealValue: Number(raw.dealValue ?? raw["Deal Value (₹)"]) || 0,
    hostingCost: Number(raw.hostingCost ?? raw["Hosting Cost (₹)"]) || 800,
    paymentStatus: String(raw.paymentStatus || raw["Payment Status"] || "").trim(),
    refundStatus: String(raw.refundStatus || raw["Refund Status"] || "").trim(),
    lastRenewalReceiptNo: String(raw.lastRenewalReceiptNo || "").trim(),
    lastRenewalPaidOn: String(raw.lastRenewalPaidOn || "").trim(),
  };
}

async function fetchLiveMission500Sheet(gasUrl: string): Promise<{ ok: boolean; projects?: any[]; syncedAt?: string; error?: string }> {
  if (!gasUrl) return { ok: false, error: "VITE_GAS_MISSION500_URL is not configured yet." };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    const url = `${gasUrl}${gasUrl.includes("?") ? "&" : "?"}action=getMission500Projects`;
    const res = await fetch(url, { method: "GET", redirect: "follow", signal: controller.signal });
    clearTimeout(timer);
    const text = await res.text();
    if (!res.ok || !text.trim() || text.trim().startsWith("<")) {
      return { ok: false, error: `Mission 500 Web App returned HTTP ${res.status}` };
    }
    const parsed = JSON.parse(text);
    if (!parsed?.success || !Array.isArray(parsed.projects)) {
      return { ok: false, error: parsed?.error || "Unexpected payload from Mission500Bridge.gs" };
    }
    return {
      ok: true,
      projects: parsed.projects.map((row: any, idx: number) => normalizeProjectRow(row, idx)),
      syncedAt: parsed.syncedAt || new Date().toISOString(),
    };
  } catch (err: any) {
    return { ok: false, error: err?.message || "Failed to connect to Mission 500 Google Sheet" };
  }
}

async function pushWebsiteRenewalToSheet(
  gasUrl: string,
  payload: Record<string, any>
): Promise<{ sheetSynced: boolean; sheetMessage: string }> {
  if (!gasUrl) {
    return {
      sheetSynced: false,
      sheetMessage: "Saved locally. Configure VITE_GAS_MISSION500_URL to auto-sync Projects_Pipeline.",
    };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    const res = await fetch(gasUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "updateWebsiteRenewal", ...payload }),
      redirect: "follow",
      signal: controller.signal,
    });
    clearTimeout(timer);
    const text = await res.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text.slice(0, 180) };
    }
    const ok = res.ok && parsed?.success !== false;
    return {
      sheetSynced: ok,
      sheetMessage: parsed?.message || (ok ? "Updated Projects_Pipeline in Mission 500 Sheet" : parsed?.error || `HTTP ${res.status}`),
    };
  } catch (err: any) {
    return {
      sheetSynced: false,
      sheetMessage: err?.message || "Mission 500 Sheet unreachable (saved locally)",
    };
  }
}

export function registerMission500Routes(app: express.Application, deps: Mission500RoutesDeps) {
  const mission500File = path.join(deps.dataDir, "mission500_projects.json");
  const mission500ReceiptsFile = path.join(deps.dataDir, "mission500_renewals.json");
  const paymentsFile = path.join(deps.dataDir, "payments.json");
  const receiptsFile = path.join(deps.dataDir, "receipts.json");

  const mergeLocalRenewalOverlay = (sheetRows: any[], localRows: any[]) => {
    const localById = new Map<string, any>();
    localRows.forEach((r) => {
      if (r?.projectId) localById.set(String(r.projectId).toLowerCase(), r);
    });
    return sheetRows.map((row) => {
      const local = localById.get(String(row.projectId).toLowerCase());
      if (!local) return row;
      return {
        ...row,
        launchDate: row.launchDate || local.launchDate || "",
        domainRenewalDate: row.domainRenewalDate || local.domainRenewalDate || "",
        nextHostingRenewalDate: local.lastRenewalPaidOn && local.nextHostingRenewalDate > (row.nextHostingRenewalDate || "")
          ? local.nextHostingRenewalDate
          : row.nextHostingRenewalDate || local.nextHostingRenewalDate || "",
        hostingRenewalStatus: row.hostingRenewalStatus || local.hostingRenewalStatus || "",
        lastRenewalReceiptNo: local.lastRenewalReceiptNo || "",
        lastRenewalPaidOn: local.lastRenewalPaidOn || "",
      };
    });
  };

  app.get("/api/mission500/projects", async (req, res) => {
    try {
      const gasUrl = getMission500GasUrl();
      const forceSync = String(req.query.refresh || "") === "true";
      const cached = deps.readJsonFile<any[]>(mission500File, []);

      if (gasUrl && (forceSync || cached.length === 0)) {
        const live = await fetchLiveMission500Sheet(gasUrl);
        if (live.ok && live.projects) {
          const merged = mergeLocalRenewalOverlay(live.projects, cached);
          deps.writeJsonFile(mission500File, merged);
          return res.json({
            success: true,
            connectedToSheet: true,
            sheetUrlConfigured: true,
            lastSyncedAt: live.syncedAt,
            count: merged.length,
            excludedCount: merged.filter(isExcludedDealRow).length,
            projects: merged,
          });
        }
      }

      res.json({
        success: true,
        connectedToSheet: false,
        sheetUrlConfigured: Boolean(gasUrl),
        lastSyncedAt: null,
        count: cached.length,
        excludedCount: cached.filter(isExcludedDealRow).length,
        projects: cached,
      });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e?.message || "Failed to load Mission 500 projects" });
    }
  });

  app.post("/api/mission500/sync", async (_req, res) => {
    try {
      const gasUrl = getMission500GasUrl();
      if (!gasUrl) {
        return res.status(400).json({
          success: false,
          sheetUrlConfigured: false,
          error: "VITE_GAS_MISSION500_URL is not set. Deploy Mission500Bridge.gs from System Settings and add its Web App URL to Secrets/Env.",
        });
      }
      const live = await fetchLiveMission500Sheet(gasUrl);
      if (!live.ok || !live.projects) {
        return res.status(502).json({ success: false, sheetUrlConfigured: true, error: live.error || "Sync failed" });
      }
      const cached = deps.readJsonFile<any[]>(mission500File, []);
      const merged = mergeLocalRenewalOverlay(live.projects, cached);
      deps.writeJsonFile(mission500File, merged);
      res.json({
        success: true,
        connectedToSheet: true,
        sheetUrlConfigured: true,
        lastSyncedAt: live.syncedAt,
        count: merged.length,
        excludedCount: merged.filter(isExcludedDealRow).length,
        projects: merged,
      });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e?.message || "Mission 500 sync failed" });
    }
  });

  app.post("/api/mission500/projects", async (req, res) => {
    try {
      const body = req.body || {};
      if (!body.projectId && !body.institutionName) {
        return res.status(400).json({ success: false, error: "projectId or institutionName is required" });
      }
      const list = deps.readJsonFile<any[]>(mission500File, []);
      const normalized = normalizeProjectRow(body, list.length);
      const existsIdx = list.findIndex(
        (p) => String(p.projectId || "").toLowerCase() === normalized.projectId.toLowerCase()
      );
      if (existsIdx >= 0) {
        list[existsIdx] = { ...list[existsIdx], ...normalized, updatedAt: new Date().toISOString().slice(0, 10) };
      } else {
        list.unshift(normalized);
      }
      deps.writeJsonFile(mission500File, list);

      const gasResult = await pushWebsiteRenewalToSheet(getMission500GasUrl(), {
        projectId: normalized.projectId,
        leadId: normalized.leadId,
        domainName: normalized.domainName,
        launchDate: normalized.launchDate,
        domainRenewalDate: normalized.domainRenewalDate,
        nextHostingRenewalDate: normalized.nextHostingRenewalDate,
        hostingRenewalStatus: normalized.hostingRenewalStatus,
      });

      res.json({ success: true, project: normalized, ...gasResult });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e?.message || "Failed to save Mission 500 project" });
    }
  });

  app.post("/api/mission500/renewals", async (req, res) => {
    try {
      const body = req.body || {};
      const projectId = String(body.projectId || "").trim();
      const institutionName = String(body.institutionName || "").trim();
      if (!projectId || !institutionName) {
        return res.status(400).json({ success: false, error: "projectId and institutionName are required" });
      }

      const amountPaid = Math.max(0, Number(body.amountPaid) || 800);
      const paymentDate = String(body.paymentDate || new Date().toISOString().slice(0, 10)).trim();
      const paymentMode = String(body.paymentMode || "Axis Bank Transfer").trim();
      const transactionRef = String(body.transactionRef || "").trim();
      const recordedBy = String(body.recordedBy || "Support Desk").trim();

      const projects = deps.readJsonFile<any[]>(mission500File, []);
      const existing = projects.find((p) => String(p.projectId || "").toLowerCase() === projectId.toLowerCase());
      const currentNextDate =
        String(body.currentNextHostingRenewalDate || existing?.nextHostingRenewalDate || paymentDate).trim();
      const newNextHostingRenewalDate = addOneYearIso(currentNextDate);
      const hostingRenewalStatus = `Renewed (Paid ₹${amountPaid} on ${paymentDate})`;
      const receiptNumber = `TE-M500-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;
      const nowIso = new Date().toISOString();

      const gasResult = await pushWebsiteRenewalToSheet(getMission500GasUrl(), {
        projectId,
        leadId: body.leadId || existing?.leadId || "",
        domainName: body.domainName || existing?.domainName || "",
        launchDate: body.launchDate || existing?.launchDate || "",
        domainRenewalDate: body.domainRenewalDate || existing?.domainRenewalDate || "",
        nextHostingRenewalDate: newNextHostingRenewalDate,
        hostingRenewalStatus,
        receiptNumber,
        amountPaid,
      });

      if (existing) {
        const updatedProjects = projects.map((p) =>
          String(p.projectId || "").toLowerCase() === projectId.toLowerCase()
            ? {
                ...p,
                nextHostingRenewalDate: newNextHostingRenewalDate,
                hostingRenewalStatus,
                lastRenewalReceiptNo: receiptNumber,
                lastRenewalPaidOn: paymentDate,
                updatedAt: paymentDate,
              }
            : p
        );
        deps.writeJsonFile(mission500File, updatedProjects);
      }

      const renewalReceipt = {
        id: `m500-rcpt-${Date.now()}`,
        receiptNumber,
        projectId,
        institutionName,
        domainName: String(body.domainName || existing?.domainName || "").trim(),
        mouReference: String(body.mouReference || existing?.mouReference || "").trim(),
        amountPaid,
        paymentMode,
        transactionRef,
        paymentDate,
        newNextHostingRenewalDate,
        hostingRenewalStatus,
        recordedBy,
        createdAt: nowIso,
        sheetSynced: gasResult.sheetSynced,
        sheetMessage: gasResult.sheetMessage,
      };

      const renewalHistory = deps.readJsonFile<any[]>(mission500ReceiptsFile, []);
      deps.writeJsonFile(mission500ReceiptsFile, [renewalReceipt, ...renewalHistory]);

      // Also record into TEDOS unified payment receipts ledger so Collected (₹) stays accurate
      const ledgerEntry = {
        id: renewalReceipt.id,
        receiptNumber,
        clientId: projectId,
        teId: projectId,
        clientName: institutionName,
        amountPaid,
        paymentType: "Mission 500 Hosting Renewal",
        paymentMode,
        transactionRef,
        paymentDate,
        recordedBy,
        remainingBalanceAfter: 0,
        notes: `Mission 500 Annual Hosting Renewal (${renewalReceipt.domainName || projectId}) -> Next Due: ${newNextHostingRenewalDate}`,
        createdAt: nowIso,
      };
      const payments = deps.readJsonFile<any[]>(paymentsFile, []);
      deps.writeJsonFile(paymentsFile, [ledgerEntry, ...payments]);
      const receipts = deps.readJsonFile<any[]>(receiptsFile, []);
      deps.writeJsonFile(receiptsFile, [ledgerEntry, ...receipts]);

      res.json({ success: true, receipt: renewalReceipt });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e?.message || "Failed to record Mission 500 renewal receipt" });
    }
  });

  app.get("/api/mission500/renewals", (_req, res) => {
    const receipts = deps.readJsonFile<any[]>(mission500ReceiptsFile, []);
    res.json({ success: true, count: receipts.length, receipts });
  });
}
