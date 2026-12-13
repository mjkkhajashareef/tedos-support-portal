/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import fs from "fs";
import path from "path";
import { syncPayloadToGAS, stripFormulaColumns } from "./gasSync.ts";
import { matchesBillingIdentity, resolveTabByBillingModel } from "./operationsHelpers.ts";

export interface OverServiceRoutesDeps {
  dataDir: string;
  clientBillingFile: string;
  clientUrlsFile: string;
  readJsonFile: <T>(filePath: string, defaultValue: T) => T;
  writeJsonFile: (filePath: string, data: any) => void;
}

const ADDON_SHEET_TAB = "Add-on & Web Services";

function buildServerSummaryBadge(entry: any): string {
  if (entry.activeSummaryBadge && String(entry.activeSummaryBadge).trim()) {
    return String(entry.activeSummaryBadge).trim();
  }
  const parts: string[] = [];
  if (entry.dltConfig?.enabled) {
    const cr = String(entry.dltConfig.smsPlanCredits || "DLT").replace(",000 SMS", "k").replace(" SMS", "");
    parts.push(`DLT SMS (${cr})`);
  }
  if (entry.websiteConfig?.enabled && entry.websiteConfig.category && entry.websiteConfig.category !== "None") {
    const isFree = String(entry.websiteConfig.category).includes("Free");
    parts.push(`${isFree ? "Free" : "Paid"} ${entry.websiteConfig.pages || ""} Web`.trim());
  }
  if (entry.whatsappApiConfig?.enabled) {
    parts.push(`WhatsApp API (${entry.whatsappApiConfig.provider || "WABA"})`);
  }
  if (entry.paymentGatewayConfig?.enabled) {
    parts.push(`PG (${entry.paymentGatewayConfig.provider || "Live"})`);
  }
  if (Array.isArray(entry.addonSoftwares)) {
    entry.addonSoftwares.filter((s: any) => s?.enabled).forEach((s: any) => parts.push(s.name));
  }
  if (entry.customAddonSoftwareName) parts.push(String(entry.customAddonSoftwareName).trim());
  return parts.length > 0 ? parts.join(" | ") : "No Active Add-ons";
}

async function syncOverServiceRecordToSheets(record: any, billingList: any[]) {
  const matchedBilling = billingList.find(b =>
    matchesBillingIdentity(b, record.teId, record.clientId, record.clientName)
  );
  const mainClientTab = resolveTabByBillingModel(record.billingModel || matchedBilling?.billingModel);
  const summaryBadge = buildServerSummaryBadge(record);

  const dltPlanStatus = record.dltConfig?.enabled
    ? `${record.dltConfig.smsPlanCredits || "DLT"} | ${record.dltConfig.status || "Active"} (${record.dltConfig.senderHeader || record.dltEntityId || "-"})`
    : record.dltSms || "Not Taken";
  const pgSummary = record.paymentGatewayConfig?.enabled
    ? `${record.paymentGatewayConfig.provider} (${record.paymentGatewayConfig.status}) | ${record.paymentGatewayConfig.merchantId || record.paymentMerchantId || "-"}`
    : record.paymentGateway || "Not Taken";
  const waSummary = record.whatsappApiConfig?.enabled
    ? `${record.whatsappApiConfig.provider} ${record.whatsappApiConfig.planTier || ""} | ${record.whatsappApiConfig.wabaNumber || record.whatsappWabaNumber || "-"}`
    : record.whatsappApi || "Not Taken";
  const addonModulesStr = [
    ...(Array.isArray(record.addonSoftwares) ? record.addonSoftwares.filter((s: any) => s?.enabled).map((s: any) => s.name) : []),
    ...(record.customAddonSoftwareName ? [record.customAddonSoftwareName] : []),
  ].join(", ") || "None";

  const domainHostingRenewal = [
    record.websiteConfig?.domainRenewalDate ? `Domain: ${record.websiteConfig.domainRenewalDate}` : "",
    record.websiteConfig?.hostingRenewalDate ? `Host: ${record.websiteConfig.hostingRenewalDate}` : "",
  ].filter(Boolean).join(" / ") || "";

  const addonSheetPayload = {
    action: "syncOverService",
    targetSheet: ADDON_SHEET_TAB,
    mainClientTab,
    teId: record.teId || matchedBilling?.teId || record.clientId || "",
    clientName: record.clientName,
    assignedSupport: record.executiveName || "Support Team",
    workflowStage: record.workflowStage || "1. Requirement Captured (Support)",
    dltSmsPlanStatus: dltPlanStatus,
    dltRenewalDate: record.dltConfig?.nextRenewalDate || "",
    paymentGatewayMid: pgSummary,
    whatsappApiPlanNumber: waSummary,
    whatsappRenewalDate: record.whatsappApiConfig?.nextRenewalDate || "",
    websiteType: record.websiteConfig?.category || "None",
    websitePages: record.websiteConfig?.pages || "None",
    websitePrice: Number(record.websiteConfig?.websitePrice) || 0,
    websitePurchaseDate: record.websiteConfig?.orderDeliveryDate || record.date || "",
    domainName: record.websiteConfig?.domainName || "",
    websiteUrl: record.websiteConfig?.liveWebsiteUrl || "",
    domainHostingRenewalDate: domainHostingRenewal,
    addonSoftwareModules: addonModulesStr,
    activeAddonSummary: summaryBadge,
    managerRemarks: record.remarks || "",
  };

  const mainSummaryPayload = stripFormulaColumns(
    {
      action: "updateAddonSummaryColumn",
      targetSheet: mainClientTab,
      teId: addonSheetPayload.teId,
      clientName: record.clientName,
      activeAddonServices: summaryBadge,
    },
    mainClientTab
  );

  const [addonRes, mainBillingRes, supportClientRes] = await Promise.all([
    syncPayloadToGAS({ ...addonSheetPayload, action: "saveAddOnService" }, {
      target: "billing",
      queryAction: "saveAddOnService",
      sheetTab: ADDON_SHEET_TAB,
    }),
    syncPayloadToGAS({ ...mainSummaryPayload, action: "updateAddonSummaryColumn" }, {
      target: "billing",
      queryAction: "updateAddonSummaryColumn",
      sheetTab: mainClientTab,
    }),
    syncPayloadToGAS(
      { ...mainSummaryPayload, targetSheet: "Support Clients" },
      { target: "main", queryAction: "updateAddonSummaryColumn", sheetTab: "Support Clients" }
    ),
  ]);

  return {
    sheetSynced: addonRes.sheetSynced || mainBillingRes.sheetSynced || supportClientRes.sheetSynced,
    sheetMessage: addonRes.sheetSynced
      ? `Synced to '${ADDON_SHEET_TAB}' & '${mainClientTab}'`
      : addonRes.sheetMessage,
    summaryBadge,
    mainClientTab,
  };
}

export function registerOverServiceRoutes(app: express.Application, deps: OverServiceRoutesDeps) {
  const overServicesFile = path.join(deps.dataDir, "over_services.json");

  app.get("/api/over-services", (req, res) => {
    const all = deps.readJsonFile<any[]>(overServicesFile, []);
    const teId = String(req.query.teId || "").trim().toLowerCase();
    const filtered = teId
      ? all.filter(item => String(item.teId || item.clientId || "").toLowerCase() === teId)
      : all;
    res.json({ success: true, count: filtered.length, overServices: filtered });
  });

  app.post("/api/over-services", async (req, res) => {
    try {
      const body = req.body || {};
      if (!body.clientName) {
        return res.status(400).json({ success: false, error: "clientName is required" });
      }
      const nowIso = new Date().toISOString();
      const summaryBadge = buildServerSummaryBadge(body);
      const record = {
        ...body,
        id: body.id || `OVS-${Date.now().toString().slice(-6)}`,
        date: body.date || nowIso.slice(0, 10),
        activeSummaryBadge: summaryBadge,
        updatedAt: nowIso,
      };

      const existing = deps.readJsonFile<any[]>(overServicesFile, []);
      const filtered = existing.filter(item =>
        item && item.id !== record.id &&
        !(record.teId && String(item.teId || "").toLowerCase() === String(record.teId).toLowerCase())
      );
      const nextList = [record, ...filtered];
      deps.writeJsonFile(overServicesFile, nextList);

      const billingList = deps.readJsonFile<any[]>(deps.clientBillingFile, []);
      let billingUpdated = false;
      const nextBilling = billingList.map(b => {
        if (!matchesBillingIdentity(b, record.teId, record.clientId, record.clientName)) return b;
        billingUpdated = true;
        return {
          ...b,
          activeAddonServices: summaryBadge,
          softwareUrl: record.websiteConfig?.liveWebsiteUrl || b.softwareUrl,
          updatedAt: nowIso,
        };
      });
      if (billingUpdated) deps.writeJsonFile(deps.clientBillingFile, nextBilling);

      const gasResult = await syncOverServiceRecordToSheets(record, billingList);
      res.json({
        success: true,
        overService: { ...record, sheetSynced: gasResult.sheetSynced },
        count: nextList.length,
        ...gasResult,
      });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.put("/api/over-services/:id", async (req, res) => {
    try {
      const id = String(req.params.id || "").trim();
      const updates = req.body || {};
      const existing = deps.readJsonFile<any[]>(overServicesFile, []);
      const current = existing.find(item => item && item.id === id);
      if (!current) {
        return res.status(404).json({ success: false, error: "Over service entry not found" });
      }

      const nowIso = new Date().toISOString();
      const merged = { ...current, ...updates, updatedAt: nowIso };
      merged.activeSummaryBadge = buildServerSummaryBadge(merged);
      const nextList = existing.map(item => (item.id === id ? merged : item));
      deps.writeJsonFile(overServicesFile, nextList);

      const billingList = deps.readJsonFile<any[]>(deps.clientBillingFile, []);
      const gasResult = await syncOverServiceRecordToSheets(merged, billingList);
      res.json({ success: true, overService: merged, ...gasResult });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.get("/api/over-services/gas-script", (req, res) => {
    try {
      const target = String(req.query.target || "billing").toLowerCase();
      const gasDir = path.join(process.cwd(), "google-apps-script");
      if (target === "support") {
        const supportV165 = path.join(gasDir, "SupportControlV16_5.gs");
        const mainCode = fs.existsSync(supportV165)
          ? fs.readFileSync(supportV165, "utf8")
          : (fs.existsSync(path.join(gasDir, "Code.gs")) ? fs.readFileSync(path.join(gasDir, "Code.gs"), "utf8") : "");
        return res.json({
          success: true,
          target: "support",
          filename: "SupportControlV16_5.gs",
          updatedAt: new Date().toISOString().slice(0, 10),
          lineCount: mainCode.split("\n").length,
          code: mainCode,
        });
      }

      if (target === "mission500") {
        const m500ScriptPath = path.join(gasDir, "Mission500Bridge.gs");
        const m500Code = fs.existsSync(m500ScriptPath) ? fs.readFileSync(m500ScriptPath, "utf8") : "";
        return res.json({
          success: true,
          target: "mission500",
          filename: "Mission500Bridge.gs",
          updatedAt: new Date().toISOString().slice(0, 10),
          lineCount: m500Code.split("\n").length,
          code: m500Code,
        });
      }

      const billingV165 = path.join(gasDir, "BillingMasterV16_5.gs");
      const billingCode = fs.existsSync(billingV165) ? fs.readFileSync(billingV165, "utf8") : "";
      return res.json({
        success: true,
        target: "billing",
        filename: "BillingMasterV16_5.gs",
        updatedAt: new Date().toISOString().slice(0, 10),
        lineCount: billingCode.split("\n").length,
        code: billingCode,
      });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });
}
