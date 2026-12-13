/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Automated 5th & 8th Date WhatsApp Billing Scheduler (10:00 AM IST)
 * + Daily Automated Sanitized Cloud/JSON Backup (14-day rolling retention + GAS push).
 */

import express from "express";
import fs from "fs";
import path from "path";
import { syncPayloadToGAS } from "./gasSync.ts";

export interface SchedulerBackupDeps {
  dataDir: string;
  clientBillingFile: string;
  clientUrlsFile: string;
  usersFile: string;
  worklogsFile: string;
  ticketsFile: string;
  readJsonFile: <T>(filePath: string, defaultValue: T) => T;
  writeJsonFile: (filePath: string, data: any) => void;
}

const SENSITIVE_KEYS = new Set([
  "password",
  "passwordHash",
  "softwarePassword",
  "apiKey",
  "secret",
  "secretKey",
  "token",
  "privateKey",
]);

function scrubSecrets<T>(value: T): T {
  if (Array.isArray(value)) return value.map(v => scrubSecrets(v)) as unknown as T;
  if (value && typeof value === "object") {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value as Record<string, any>)) {
      if (SENSITIVE_KEYS.has(k)) continue;
      out[k] = scrubSecrets(v);
    }
    return out as T;
  }
  return value;
}

function getIstClock(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const get = (type: string) => parts.find(p => p.type === type)?.value || "00";
  const year = get("year");
  const month = get("month");
  const day = get("day");
  const hour = Number(get("hour"));
  const minute = Number(get("minute"));
  const second = get("second");

  return {
    dateStr: `${year}-${month}-${day}`,
    dayOfMonth: Number(day),
    hour,
    minute,
    timestampIst: `${year}-${month}-${day} ${get("hour")}:${get("minute")}:${second} IST`,
    fileStamp: `${year}-${month}-${day}_${get("hour")}-${get("minute")}-${second}`,
  };
}

function formatInteraktPhone(rawPhone: string): { countryCode: string; phoneNumber: string; fullNumber: string } {
  let cleaned = String(rawPhone || "").replace(/[^\d+]/g, "");
  if (cleaned.startsWith("+")) cleaned = cleaned.slice(1);
  if (cleaned.startsWith("91") && cleaned.length >= 12) {
    return { countryCode: "+91", phoneNumber: cleaned.slice(2), fullNumber: `+${cleaned}` };
  }
  if (cleaned.startsWith("92") && cleaned.length >= 12) {
    return { countryCode: "+92", phoneNumber: cleaned.slice(2), fullNumber: `+${cleaned}` };
  }
  if (cleaned.startsWith("0") && cleaned.length === 11) cleaned = cleaned.slice(1);
  if (cleaned.length === 10) {
    const cc = cleaned.startsWith("3") ? "+92" : "+91";
    return { countryCode: cc, phoneNumber: cleaned, fullNumber: `${cc}${cleaned}` };
  }
  return { countryCode: "+91", phoneNumber: cleaned, fullNumber: `+91${cleaned}` };
}

function computeDueAmount(rec: any): number {
  if (!rec) return 0;
  if (String(rec.paymentStatus || "").toLowerCase() === "paid") return 0;
  const totalOut = Number(rec.totalOutstanding || 0);
  if (totalOut > 0) return totalOut;
  const setupRem = Number(rec.setupRemaining || 0);
  const subDue = Number(rec.subscriptionDue || rec.amcAmount || rec.monthlySubscription || 0);
  return Math.max(0, setupRem + subDue);
}

function isActiveBillingRecord(rec: any): boolean {
  const op = String(rec?.operationsStatus || "Active").trim().toLowerCase();
  if (op.includes("deact") || op.includes("removed") || op.includes("hold") || op.includes("suspend") || op.includes("trial")) {
    return false;
  }
  return true;
}

export function registerSchedulerAndBackupRoutes(app: express.Application, deps: SchedulerBackupDeps) {
  const backupsDir = path.resolve(deps.dataDir, "backups");
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }

  const backupStatusFile = path.join(deps.dataDir, "backup_status.json");
  const schedulerStateFile = path.join(deps.dataDir, "scheduler_state.json");
  const reminderLogFile = path.join(deps.dataDir, "reminder_dispatch_log.json");
  const interaktSettingsFile = path.join(deps.dataDir, "interakt_settings.json");
  const interaktLogsFile = path.join(deps.dataDir, "interakt_logs.json");

  const getInteraktRuntimeConfig = () => {
    const stored = deps.readJsonFile<Record<string, any>>(interaktSettingsFile, {});
    const effectiveKey = String(process.env.INTERAKT_API_KEY || stored.apiKey || "").trim();
    return {
      enabled: stored.enabled !== undefined ? Boolean(stored.enabled) : true,
      apiKey: effectiveKey,
      senderNumber: stored.senderNumber || process.env.INTERAKT_SENDER_NUMBER || "+91 9063807153",
    };
  };

  const dispatchInteraktBillingTemplate = async (params: {
    phone: string;
    clientName: string;
    amountDue: number;
    mode: "5th" | "8th";
  }) => {
    const cfg = getInteraktRuntimeConfig();
    const phoneInfo = formatInteraktPhone(params.phone);
    const dueWindow =
      params.mode === "8th"
        ? "8th Grace Period Expiry — Final Notice Before Suspension"
        : "5th Monthly Billing Due Reminder";
    const bodyText =
      params.mode === "8th"
        ? `Assalamu Alaikum ${params.clientName}, today is the 8th (Final Grace Period day). Your pending subscription balance is ₹${params.amountDue.toLocaleString("en-IN")}. Please settle today to avoid portal Hold/Suspension.`
        : `Assalamu Alaikum ${params.clientName}, polite reminder for your monthly Techno Evident subscription due on the 5th. Pending amount: ₹${params.amountDue.toLocaleString("en-IN")}.`;

    if (!cfg.enabled || !cfg.apiKey) {
      return {
        sent: true,
        simulated: true,
        channel: "SIMULATED_POLICY_QUEUE",
        message: "Interakt API key not configured; logged in dispatch queue with fallback ready.",
      };
    }

    const authHeader = cfg.apiKey.startsWith("Basic ")
      ? cfg.apiKey
      : `Basic ${Buffer.from(cfg.apiKey + ":").toString("base64")}`;

    const res = await fetch("https://api.interakt.ai/v1/public/message/", {
      method: "POST",
      headers: { Authorization: authHeader, "Content-Type": "application/json" },
      body: JSON.stringify({
        countryCode: phoneInfo.countryCode,
        phoneNumber: phoneInfo.phoneNumber,
        type: "Template",
        template: {
          name: "payment_reminder_5th_8th",
          languageCode: "en",
          bodyValues: [params.clientName, `₹${params.amountDue.toLocaleString("en-IN")}`, dueWindow],
        },
      }),
    });

    const text = await res.text();
    let json: any = null;
    try { json = JSON.parse(text); } catch {}
    const ok = res.ok || json?.result === true;

    const logs = deps.readJsonFile<any[]>(interaktLogsFile, []);
    logs.unshift({
      id: `msg-policy-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      to: phoneInfo.fullNumber,
      clientName: params.clientName,
      templateName: "payment_reminder_5th_8th",
      content: bodyText,
      senderNumber: cfg.senderNumber,
      channel: ok ? "INTERAKT_CENTRAL_WABA" : "FALLBACK_WHATSAPP_WEB",
      status: ok ? "SENT" : "FAILED",
      timestamp: new Date().toISOString(),
    });
    deps.writeJsonFile(interaktLogsFile, logs.slice(0, 500));

    return {
      sent: ok,
      simulated: false,
      channel: ok ? "INTERAKT_CENTRAL_WABA" : "FALLBACK_WHATSAPP_WEB",
      message: ok ? "Sent via Interakt API" : json?.message || `Interakt HTTP ${res.status}`,
    };
  };

  const buildPolicyPreview = (requestedMode: string) => {
    const clock = getIstClock();
    const effectiveMode: "5th" | "8th" =
      requestedMode === "8th"
        ? "8th"
        : requestedMode === "5th"
        ? "5th"
        : clock.dayOfMonth >= 8
        ? "8th"
        : "5th";

    const billingList = deps.readJsonFile<any[]>(deps.clientBillingFile, []);
    const dispatchLog = deps.readJsonFile<any[]>(reminderLogFile, []);
    const sentTodaySet = new Set(
      dispatchLog
        .filter(entry => entry.dateIst === clock.dateStr)
        .map(entry => String(entry.teId || entry.clientName || "").toLowerCase())
    );

    const affectedClients = billingList
      .filter(rec => isActiveBillingRecord(rec) && computeDueAmount(rec) > 0)
      .map(rec => {
        const key = String(rec.teId || rec.clientName || "").toLowerCase();
        const dueAmount = computeDueAmount(rec);
        return {
          id: rec.id,
          teId: rec.teId,
          clientName: rec.clientName,
          phone: rec.clientPhone || rec.operatorPhone || "",
          dueAmount,
          paymentStatus: rec.paymentStatus,
          alreadySentToday: sentTodaySet.has(key),
          willFlagOverdue: effectiveMode === "8th",
        };
      });

    const schedulerState = deps.readJsonFile<Record<string, any>>(schedulerStateFile, {});

    return {
      istDate: clock.dateStr,
      istDay: clock.dayOfMonth,
      istTime: clock.timestampIst,
      effectiveMode,
      policyDescription:
        effectiveMode === "8th"
          ? "8th Grace Period Expiry — Send final notice via Interakt & flag overdue accounts as 🔴 Overdue — Ready to Suspend."
          : "5th Monthly Due Window — Send polite payment_reminder_5th_8th WhatsApp template to Active unpaid institutions.",
      templateName: "payment_reminder_5th_8th",
      totalActiveUnpaid: affectedClients.length,
      alreadySentTodayCount: affectedClients.filter(c => c.alreadySentToday).length,
      readyToSendCount: affectedClients.filter(c => !c.alreadySentToday && Boolean(c.phone)).length,
      missingPhoneCount: affectedClients.filter(c => !c.phone).length,
      affectedClients,
      lastAutoReminderRun: schedulerState.lastReminderRunAt || null,
    };
  };

  const executePolicyReminders = async (params: {
    mode?: string;
    triggeredBy?: string;
    selectedTeIds?: string[];
  }) => {
    const preview = buildPolicyPreview(params.mode || "auto");
    const clock = getIstClock();
    const billingList = deps.readJsonFile<any[]>(deps.clientBillingFile, []);
    const dispatchLog = deps.readJsonFile<any[]>(reminderLogFile, []);
    const allowSet =
      Array.isArray(params.selectedTeIds) && params.selectedTeIds.length > 0
        ? new Set(params.selectedTeIds.map(s => String(s).toLowerCase()))
        : null;

    let sentCount = 0;
    let skippedDuplicateCount = 0;
    let skippedNoPhoneCount = 0;
    let flaggedOverdueCount = 0;
    const results: any[] = [];
    const flaggedTeIds = new Set<string>();

    for (const target of preview.affectedClients) {
      if (allowSet && !allowSet.has(String(target.teId || target.id || "").toLowerCase())) {
        continue;
      }
      if (target.alreadySentToday) {
        skippedDuplicateCount += 1;
        results.push({ teId: target.teId, clientName: target.clientName, status: "SKIPPED_DUPLICATE" });
        continue;
      }
      if (!target.phone) {
        skippedNoPhoneCount += 1;
        results.push({ teId: target.teId, clientName: target.clientName, status: "SKIPPED_NO_PHONE" });
      } else {
        const res = await dispatchInteraktBillingTemplate({
          phone: target.phone,
          clientName: target.clientName,
          amountDue: target.dueAmount,
          mode: preview.effectiveMode,
        });
        sentCount += 1;
        dispatchLog.unshift({
          id: `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          dateIst: clock.dateStr,
          timestampIst: clock.timestampIst,
          teId: target.teId,
          clientName: target.clientName,
          mode: preview.effectiveMode,
          dueAmount: target.dueAmount,
          channel: res.channel,
          triggeredBy: params.triggeredBy || "Manual Trigger",
        });
        results.push({
          teId: target.teId,
          clientName: target.clientName,
          status: res.simulated ? "QUEUED_SIMULATED" : res.sent ? "SENT" : "FAILED",
          channel: res.channel,
        });
      }

      if (preview.effectiveMode === "8th") {
        flaggedTeIds.add(String(target.teId || target.id || "").toLowerCase());
      }
    }

    let updatedBilling = billingList;
    if (preview.effectiveMode === "8th" && flaggedTeIds.size > 0) {
      const nowIso = new Date().toISOString();
      updatedBilling = billingList.map(rec => {
        const key = String(rec.teId || rec.id || "").toLowerCase();
        if (!flaggedTeIds.has(key)) return rec;
        flaggedOverdueCount += 1;
        return {
          ...rec,
          paymentStatus: "Overdue",
          overdueNoticeFlag: "🔴 Overdue — Ready to Suspend",
          recoveryCategory: "Deactivation Review (Admin)",
          updatedAt: nowIso,
        };
      });
      deps.writeJsonFile(deps.clientBillingFile, updatedBilling);
    }

    deps.writeJsonFile(reminderLogFile, dispatchLog.slice(0, 1000));
    const schedState = deps.readJsonFile<Record<string, any>>(schedulerStateFile, {});
    deps.writeJsonFile(schedulerStateFile, {
      ...schedState,
      lastReminderDateIst: clock.dateStr,
      lastReminderRunAt: new Date().toISOString(),
      lastReminderMode: preview.effectiveMode,
    });

    return {
      success: true,
      mode: preview.effectiveMode,
      istTimestamp: clock.timestampIst,
      sentCount,
      skippedDuplicateCount,
      skippedNoPhoneCount,
      flaggedOverdueCount,
      results,
      billing: updatedBilling,
    };
  };

  const runAutomatedSystemBackup = async (triggeredBy = "Daily 10:00 AM IST Scheduler") => {
    const clock = getIstClock();
    const readSafe = <T>(filePath: string, fallback: T): T => deps.readJsonFile<T>(filePath, fallback);

    const rawUsers = readSafe<any[]>(deps.usersFile, []);
    const sanitizedUsers = scrubSecrets(rawUsers);
    const clientUrls = scrubSecrets(readSafe<Record<string, any>>(deps.clientUrlsFile, {}));
    const billing = scrubSecrets(readSafe<any[]>(deps.clientBillingFile, []));
    const receipts = scrubSecrets(readSafe<any[]>(path.join(deps.dataDir, "receipts.json"), []));
    const payments = scrubSecrets(readSafe<any[]>(path.join(deps.dataDir, "payments.json"), []));
    const interactions = scrubSecrets(readSafe<any[]>(path.join(deps.dataDir, "client_interactions.json"), []));
    const worklogs = scrubSecrets(readSafe<any[]>(deps.worklogsFile, []));
    const tickets = scrubSecrets(readSafe<any[]>(deps.ticketsFile, []));
    const addonServices = scrubSecrets(
      readSafe<any[]>(path.join(deps.dataDir, "addon_services.json"),
        readSafe<any[]>(path.join(deps.dataDir, "over_services.json"), []))
    );
    const mission500Projects = scrubSecrets(readSafe<any[]>(path.join(deps.dataDir, "mission500_projects.json"), []));
    const mission500Renewals = scrubSecrets(readSafe<any[]>(path.join(deps.dataDir, "mission500_renewals.json"), []));

    const filename = `tedos-backup-${clock.fileStamp}.json`;
    const targetPath = path.resolve(backupsDir, filename);
    if (!targetPath.startsWith(backupsDir + path.sep)) {
      throw new Error("Invalid backup path confinement");
    }

    const counts = {
      users: sanitizedUsers.length,
      clientUrls: Object.keys(clientUrls || {}).length,
      billingRecords: billing.length,
      receipts: Math.max(receipts.length, payments.length),
      interactions: interactions.length,
      worklogs: worklogs.length,
      tickets: tickets.length,
      addonServices: addonServices.length,
      mission500Projects: mission500Projects.length,
    };

    const snapshot = {
      app: "TEDOS_SUPPORT_SYSTEM",
      backupVersion: "V16.5",
      createdAt: new Date().toISOString(),
      createdAtIst: clock.timestampIst,
      triggeredBy,
      sanitized: true,
      counts,
      stores: {
        users: sanitizedUsers,
        client_urls: clientUrls,
        client_usage_billing: billing,
        receipts: receipts.length > 0 ? receipts : payments,
        client_interactions: interactions,
        worklogs,
        tickets,
        addon_services: addonServices,
        mission500_projects: mission500Projects,
        mission500_renewals: mission500Renewals,
      },
    };

    fs.writeFileSync(targetPath, JSON.stringify(snapshot, null, 2), "utf8");

    // Retain last 14 days of rolling backups safely confined inside backupsDir
    const cutoffMs = Date.now() - 14 * 24 * 60 * 60 * 1000;
    const files = fs.readdirSync(backupsDir).filter(f => f.startsWith("tedos-backup-") && f.endsWith(".json"));
    const keptFiles: Array<{ filename: string; sizeKb: number; modifiedAt: string }> = [];

    for (const f of files) {
      const resolved = path.resolve(backupsDir, f);
      if (!resolved.startsWith(backupsDir + path.sep)) continue;
      const stat = fs.statSync(resolved);
      if (stat.mtimeMs < cutoffMs && files.length > 14) {
        try { fs.unlinkSync(resolved); } catch {}
      } else {
        keptFiles.push({
          filename: f,
          sizeKb: Math.round((stat.size / 1024) * 10) / 10,
          modifiedAt: stat.mtime.toISOString(),
        });
      }
    }
    keptFiles.sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));

    // Push sanitized summary snapshot to Google Apps Script (action: saveSystemBackup)
    const gasRes = await syncPayloadToGAS(
      {
        action: "saveSystemBackup",
        timestampIst: clock.timestampIst,
        filename,
        triggeredBy,
        counts,
        snapshotJson: JSON.stringify({
          createdAtIst: clock.timestampIst,
          counts,
          usersCount: sanitizedUsers.length,
          recentReceipts: (receipts.length > 0 ? receipts : payments).slice(0, 50),
          billingSummary: billing.slice(0, 250).map(b => ({
            teId: b.teId,
            clientName: b.clientName,
            operationsStatus: b.operationsStatus,
            setupPaid: b.setupPaid || 0,
            subscriptionPaid: b.subscriptionPaid || 0,
            totalOutstanding: b.totalOutstanding || 0,
          })),
        }),
      },
      { target: "billing", queryAction: "saveSystemBackup", sheetTab: "System Backups" }
    );

    const status = {
      lastBackupAt: new Date().toISOString(),
      lastBackupIst: clock.timestampIst,
      lastBackupDateIst: clock.dateStr,
      filename,
      triggeredBy,
      cloudSynced: Boolean(gasRes.sheetSynced),
      cloudMessage: gasRes.sheetMessage || (gasRes.sheetSynced ? "Synced to Google Sheets System Backups tab" : "Saved locally (14-day rolling)"),
      counts,
      retainedFilesCount: keptFiles.length,
      recentBackups: keptFiles.slice(0, 14),
    };

    deps.writeJsonFile(backupStatusFile, status);
    const schedState = deps.readJsonFile<Record<string, any>>(schedulerStateFile, {});
    deps.writeJsonFile(schedulerStateFile, {
      ...schedState,
      lastBackupDateIst: clock.dateStr,
      lastBackupRunAt: status.lastBackupAt,
    });

    return status;
  };

  // Routes: Policy Billing Reminders
  app.get("/api/billing/policy-reminders/preview", (req, res) => {
    try {
      const mode = String(req.query.mode || "auto");
      const preview = buildPolicyPreview(mode);
      res.json({ success: true, preview });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.post("/api/billing/policy-reminders/run", async (req, res) => {
    try {
      const { mode, triggeredBy, selectedTeIds } = req.body || {};
      const result = await executePolicyReminders({ mode, triggeredBy, selectedTeIds });
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Routes: Daily Automated Cloud Backup
  app.get("/api/system/backup-status", (_req, res) => {
    try {
      const status = deps.readJsonFile<any>(backupStatusFile, {
        lastBackupAt: null,
        lastBackupIst: null,
        filename: null,
        cloudSynced: false,
        retainedFilesCount: 0,
        recentBackups: [],
      });
      res.json({ success: true, status });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.post("/api/system/backup-now", async (req, res) => {
    try {
      const triggeredBy = String(req.body?.triggeredBy || "Manual Backup Now");
      const status = await runAutomatedSystemBackup(triggeredBy);
      res.json({ success: true, status });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Built-in 10:00 AM IST Daily Scheduler (runs idempotently once per IST date)
  const runDailySchedulerTick = async () => {
    try {
      const clock = getIstClock();
      if (clock.hour < 10) return;

      const state = deps.readJsonFile<Record<string, any>>(schedulerStateFile, {});

      // 1. Daily Cloud Backup at 10:00 AM IST
      if (state.lastBackupDateIst !== clock.dateStr) {
        await runAutomatedSystemBackup("Automated 10:00 AM IST Daily Backup");
      }

      // 2. 5th & 8th Date Automated WhatsApp Billing Policy Reminders at 10:00 AM IST
      if ((clock.dayOfMonth === 5 || clock.dayOfMonth === 8) && state.lastReminderDateIst !== clock.dateStr) {
        await executePolicyReminders({
          mode: clock.dayOfMonth === 8 ? "8th" : "5th",
          triggeredBy: `Automated 10:00 AM IST (${clock.dayOfMonth === 8 ? "8th Grace Expiry" : "5th Due"})`,
        });
      }
    } catch (err) {
      console.warn("[SCHEDULER] Daily IST tick warning:", err);
    }
  };

  setInterval(runDailySchedulerTick, 60 * 1000);
  setTimeout(runDailySchedulerTick, 15 * 1000);
}
