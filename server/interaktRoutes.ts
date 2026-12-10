/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";

export interface InteraktRoutesDeps {
  dataDir: string;
  readJsonFile: <T>(filePath: string, defaultValue: T) => T;
  writeJsonFile: (filePath: string, data: any) => void;
}

export const DEFAULT_TEMPLATE_MAPPINGS = [
  {
    key: "welcome_new_client",
    labelEn: "Welcome New Client",
    labelUr: "نیا کلائنٹ خوش آمدید",
    templateName: "welcome_new_client",
    languageCode: "en",
    variableMapping: ["{{1}} Institution Name", "{{2}} TE ID", "{{3}} Portal URL", "{{4}} Support Executive"],
    descriptionEn: "Dispatched upon Single-Page Client Onboarding completion.",
    descriptionUr: "نئے کلائنٹ کی رجسٹریشن مکمل ہونے پر بھیجا جاتا ہے۔",
  },
  {
    key: "payment_receipt",
    labelEn: "Payment Receipt Confirmation",
    labelUr: "ادائیگی رسید پیغام",
    templateName: "payment_receipt",
    languageCode: "en",
    variableMapping: ["{{1}} Institution Name", "{{2}} Receipt #", "{{3}} Amount Paid", "{{4}} Remaining Balance"],
    descriptionEn: "Sent automatically after generating a payment receipt.",
    descriptionUr: "ادائیگی کی رسید بننے کے بعد فوراً بھیجا جاتا ہے۔",
  },
  {
    key: "payment_reminder_5th_8th",
    labelEn: "5th Due / 8th Grace Reminder",
    labelUr: "5 اور 8 تاریخ بلنگ یاد دہانی",
    templateName: "payment_reminder_5th_8th",
    languageCode: "en",
    variableMapping: ["{{1}} Institution Name", "{{2}} Outstanding ₹", "{{3}} Due Window"],
    descriptionEn: "Dispatched during 1st-5th Due window and 6th-8th Grace Period.",
    descriptionUr: "یکم تا 5 تاریخ اور 6 تا 8 تاریخ مہلتِ ادائیگی میں بھیجا جاتا ہے۔",
  },
  {
    key: "service_hold_notice",
    labelEn: "Service Hold / Suspension Notice",
    labelUr: "سروس معطلی (Hold) نوٹس",
    templateName: "service_hold_notice",
    languageCode: "en",
    variableMapping: ["{{1}} Institution Name", "{{2}} TE ID", "{{3}} Pending Balance ₹"],
    descriptionEn: "Triggered when client lifecycle switches to Hold / Suspended.",
    descriptionUr: "کلائنٹ کو ہولڈ / معطل کرنے پر بھیجا جاتا ہے۔",
  },
  {
    key: "service_restored_notice",
    labelEn: "Service Restored / Reactivated",
    labelUr: "سروس بحالی پیغام",
    templateName: "service_restored_notice",
    languageCode: "en",
    variableMapping: ["{{1}} Institution Name", "{{2}} TE ID", "{{3}} Portal URL"],
    descriptionEn: "Sent when a Hold or Deactivated institution is restored to Active.",
    descriptionUr: "کلائنٹ کو دوبارہ فعال (Active) کرنے پر بھیجا جاتا ہے۔",
  },
];

function formatInteraktPhoneServer(rawPhone: string): { countryCode: string; phoneNumber: string; fullNumber: string } {
  let cleaned = (rawPhone || "").replace(/[^\d+]/g, "");
  if (cleaned.startsWith("+")) cleaned = cleaned.substring(1);

  if (cleaned.startsWith("91")) {
    return { countryCode: "+91", phoneNumber: cleaned.substring(2), fullNumber: `+${cleaned}` };
  }
  if (cleaned.startsWith("92")) {
    return { countryCode: "+92", phoneNumber: cleaned.substring(2), fullNumber: `+${cleaned}` };
  }
  if (cleaned.startsWith("966")) {
    return { countryCode: "+966", phoneNumber: cleaned.substring(3), fullNumber: `+${cleaned}` };
  }
  if (cleaned.startsWith("0") && cleaned.length === 11) {
    cleaned = cleaned.substring(1);
  }
  if (cleaned.length === 10) {
    const cc = cleaned.startsWith("3") ? "+92" : "+91";
    return { countryCode: cc, phoneNumber: cleaned, fullNumber: `${cc}${cleaned}` };
  }
  return { countryCode: "+91", phoneNumber: cleaned, fullNumber: `+91${cleaned}` };
}

function maskKey(key: string): string {
  const clean = (key || "").trim();
  if (!clean) return "";
  if (clean.length <= 6) return "••••••";
  return `••••••${clean.slice(-4)}`;
}

export function registerInteraktRoutes(app: express.Application, deps: InteraktRoutesDeps) {
  const settingsFile = path.join(deps.dataDir, "interakt_settings.json");
  const logsFile = path.join(deps.dataDir, "interakt_logs.json");

  const getStoredConfig = () => {
    const stored = deps.readJsonFile<Record<string, any>>(settingsFile, {});
    const envKey = (process.env.INTERAKT_API_KEY || "").trim();
    const storedKey = (stored.apiKey || "").trim();
    const effectiveKey = envKey || storedKey;
    return {
      enabled: stored.enabled !== undefined ? Boolean(stored.enabled) : true,
      apiKey: effectiveKey,
      senderNumber: stored.senderNumber || process.env.INTERAKT_SENDER_NUMBER || "+91 9063807153",
      companyDisplayName: stored.companyDisplayName || "Techno Evident / TaleemPro Official",
      defaultLanguageMode: stored.defaultLanguageMode || "auto",
      templates: Array.isArray(stored.templates) && stored.templates.length > 0
        ? stored.templates
        : DEFAULT_TEMPLATE_MAPPINGS,
      lastTestedAt: stored.lastTestedAt || null,
      lastTestStatus: stored.lastTestStatus || "idle",
      lastTestMessage: stored.lastTestMessage || "",
    };
  };

  app.get("/api/interakt/config", (_req, res) => {
    const cfg = getStoredConfig();
    res.json({
      success: true,
      config: {
        enabled: cfg.enabled,
        apiKey: "",
        hasApiKey: Boolean(cfg.apiKey),
        maskedApiKey: maskKey(cfg.apiKey),
        keySource: process.env.INTERAKT_API_KEY ? "env" : cfg.apiKey ? "server" : "none",
        senderNumber: cfg.senderNumber,
        companyDisplayName: cfg.companyDisplayName,
        defaultLanguageMode: cfg.defaultLanguageMode,
        templates: cfg.templates,
        lastTestedAt: cfg.lastTestedAt,
        lastTestStatus: cfg.lastTestStatus,
        lastTestMessage: cfg.lastTestMessage,
      },
    });
  });

  app.post("/api/interakt/config", (req, res) => {
    try {
      const incoming = req.body || {};
      const current = deps.readJsonFile<Record<string, any>>(settingsFile, {});
      const incomingKey = typeof incoming.apiKey === "string" ? incoming.apiKey.trim() : "";
      const nextApiKey =
        incomingKey && !incomingKey.startsWith("••••")
          ? incomingKey
          : current.apiKey || "";

      const updated = {
        ...current,
        enabled: incoming.enabled !== undefined ? Boolean(incoming.enabled) : (current.enabled ?? true),
        apiKey: nextApiKey,
        senderNumber: typeof incoming.senderNumber === "string" ? incoming.senderNumber.trim() : (current.senderNumber || "+91 9063807153"),
        companyDisplayName: typeof incoming.companyDisplayName === "string" ? incoming.companyDisplayName.trim() : (current.companyDisplayName || "Techno Evident / TaleemPro Official"),
        defaultLanguageMode: incoming.defaultLanguageMode || current.defaultLanguageMode || "auto",
        templates: Array.isArray(incoming.templates) ? incoming.templates : (current.templates || DEFAULT_TEMPLATE_MAPPINGS),
        updatedAt: new Date().toISOString(),
      };
      deps.writeJsonFile(settingsFile, updated);

      const effectiveKey = (process.env.INTERAKT_API_KEY || updated.apiKey || "").trim();
      res.json({
        success: true,
        config: {
          enabled: updated.enabled,
          apiKey: "",
          hasApiKey: Boolean(effectiveKey),
          maskedApiKey: maskKey(effectiveKey),
          keySource: process.env.INTERAKT_API_KEY ? "env" : effectiveKey ? "server" : "none",
          senderNumber: updated.senderNumber,
          companyDisplayName: updated.companyDisplayName,
          defaultLanguageMode: updated.defaultLanguageMode,
          templates: updated.templates,
        },
      });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.post("/api/interakt/test", async (req, res) => {
    try {
      const { apiKey, testPhone } = req.body || {};
      const cfg = getStoredConfig();
      const inputKey = typeof apiKey === "string" && !apiKey.startsWith("••••") ? apiKey.trim() : "";
      const effectiveApiKey = inputKey || cfg.apiKey;

      if (!effectiveApiKey) {
        return res.status(400).json({
          success: false,
          error: "Interakt Secret API Key is not configured on the server (.env INTERAKT_API_KEY or Settings).",
        });
      }

      const authHeader = effectiveApiKey.startsWith("Basic ")
        ? effectiveApiKey
        : `Basic ${Buffer.from(effectiveApiKey + ":").toString("base64")}`;
      const phoneInfo = formatInteraktPhoneServer(testPhone || "9063807153");

      const testRes = await fetch("https://api.interakt.ai/v1/public/track/users/", {
        method: "POST",
        headers: { Authorization: authHeader, "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: phoneInfo.phoneNumber,
          countryCode: phoneInfo.countryCode,
          traits: { name: "TEDOS Test Verification", system: "Techno Evident / TaleemPro" },
        }),
      });

      const responseText = await testRes.text();
      let responseJson: any = null;
      try { responseJson = JSON.parse(responseText); } catch {}
      const isOk = testRes.ok || (testRes.status >= 200 && testRes.status < 300);

      const currentStored = deps.readJsonFile<Record<string, any>>(settingsFile, {});
      const message = isOk
        ? "Connected successfully to Interakt WhatsApp Business API!"
        : responseJson?.message || `Interakt status ${testRes.status}: ${responseText.slice(0, 120)}`;
      deps.writeJsonFile(settingsFile, {
        ...currentStored,
        lastTestedAt: new Date().toISOString(),
        lastTestStatus: isOk ? "success" : "failed",
        lastTestMessage: message,
      });

      res.json({ success: isOk, status: testRes.status, message, data: responseJson || responseText });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  const handleSendWhatsApp = async (req: express.Request, res: express.Response) => {
    try {
      const {
        phoneNumber,
        message,
        clientName,
        clientBrand = "TALEEMPRO",
        templateKey,
        templateName,
        templateValues,
        languageCode,
      } = req.body || {};

      if (!phoneNumber || !message) {
        return res.status(400).json({ success: false, error: "phoneNumber and message are required" });
      }

      const cfg = getStoredConfig();
      const phoneInfo = formatInteraktPhoneServer(String(phoneNumber));
      const cleanFullDigits = phoneInfo.fullNumber.replace("+", "");
      const fallbackUrl = `https://wa.me/${cleanFullDigits}?text=${encodeURIComponent(String(message).trim())}`;

      if (!cfg.enabled || !cfg.apiKey) {
        return res.json({
          success: true,
          simulated: true,
          channel: "FALLBACK_WHATSAPP_WEB",
          senderNumber: cfg.senderNumber,
          fallbackUrl,
          message: "Interakt API key is not configured. Non-blocking WhatsApp Web fallback ready.",
        });
      }

      const matchedTpl = cfg.templates.find(
        (t: any) => t.key === templateKey || t.templateName === templateName
      );
      const resolvedTplName =
        templateName ||
        matchedTpl?.templateName ||
        (clientBrand === "TALEEMPRO" ? "taleempro_support" : "edsof_support");
      const resolvedLang =
        languageCode || matchedTpl?.languageCode || (clientBrand === "TALEEMPRO" ? "ur" : "en");

      const authHeader = cfg.apiKey.startsWith("Basic ")
        ? cfg.apiKey
        : `Basic ${Buffer.from(cfg.apiKey + ":").toString("base64")}`;

      const interaktPayload = {
        countryCode: phoneInfo.countryCode,
        phoneNumber: phoneInfo.phoneNumber,
        type: "Template",
        template: {
          name: resolvedTplName,
          languageCode: resolvedLang,
          bodyValues:
            Array.isArray(templateValues) && templateValues.length > 0
              ? templateValues.map(String)
              : [String(clientName || "Valued Client"), String(message).slice(0, 900)],
        },
      };

      const interaktRes = await fetch("https://api.interakt.ai/v1/public/message/", {
        method: "POST",
        headers: { Authorization: authHeader, "Content-Type": "application/json" },
        body: JSON.stringify(interaktPayload),
      });

      const resText = await interaktRes.text();
      let resJson: any = null;
      try { resJson = JSON.parse(resText); } catch {}

      if (interaktRes.ok || resJson?.result === true) {
        const logs = deps.readJsonFile<any[]>(logsFile, []);
        logs.unshift({
          id: `msg-interakt-${Date.now()}`,
          to: phoneInfo.fullNumber,
          clientName: clientName || "Client",
          templateName: resolvedTplName,
          clientBrand,
          content: message,
          senderNumber: cfg.senderNumber,
          channel: "INTERAKT_CENTRAL_WABA",
          status: "SENT",
          timestamp: new Date().toISOString(),
        });
        deps.writeJsonFile(logsFile, logs.slice(0, 500));

        return res.json({
          success: true,
          messageId: resJson?.id || `interakt-${Date.now()}`,
          senderNumber: cfg.senderNumber,
          channel: "INTERAKT_CENTRAL_WABA",
          templateName: resolvedTplName,
          data: resJson,
        });
      }

      return res.json({
        success: false,
        channel: "FALLBACK_WHATSAPP_WEB",
        error: resJson?.message || `Interakt status ${interaktRes.status}: ${resText.slice(0, 150)}`,
        fallbackUrl,
        senderNumber: cfg.senderNumber,
      });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  };

  app.post("/api/whatsapp/send", handleSendWhatsApp);
  app.post("/api/interakt/send", handleSendWhatsApp);

  // Ensure settings file exists without overwriting secrets
  if (!fs.existsSync(settingsFile)) {
    deps.writeJsonFile(settingsFile, {
      enabled: true,
      apiKey: "",
      senderNumber: "+91 9063807153",
      companyDisplayName: "Techno Evident / TaleemPro Official",
      defaultLanguageMode: "auto",
      templates: DEFAULT_TEMPLATE_MAPPINGS,
    });
  }
}
