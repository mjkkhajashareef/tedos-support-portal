/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const DEFAULT_GAS_WEB_APP_URL =
  "https://script.google.com/macros/s/AKfycbxhbrnIQMIFHpZGXxq2Q2xnPJLPQtnCpDbDXFIOBPeWo6vulj2jEiWWrVlonr6dHa_M/exec";
const DEFAULT_GAS_BILLING_URL =
  "https://script.google.com/macros/s/AKfycbwnTipPI0OqpJdmgJa5q7ZgPit0jyIVvxFamdbC8pTVpYslchy2vfoOYdD_Po-8QsAE/exec";

function sanitizeGasUrl(raw: string | undefined, fallback: string): string {
  const trimmed = (raw || "").trim().replace(/^["']|["']$/g, "");
  if (!trimmed) return fallback;

  const mdMatch = trimmed.match(/\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/i);
  const candidate = mdMatch ? mdMatch[1].trim() : trimmed;
  const urlMatch = candidate.match(/https?:\/\/[^\s)\]"'<>]+/i);
  const extracted = urlMatch ? urlMatch[0] : candidate;

  try {
    const parsed = new URL(extracted);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // Fall back to verified default URL
  }
  return fallback;
}

export const GAS_WEB_APP_URL = sanitizeGasUrl(process.env.VITE_GAS_WEB_APP_URL, DEFAULT_GAS_WEB_APP_URL);
export const GAS_BILLING_URL = sanitizeGasUrl(process.env.VITE_GAS_BILLING_URL, DEFAULT_GAS_BILLING_URL);

export const FORBIDDEN_FORMULA_COLUMNS_BY_TAB: Record<string, readonly string[]> = {
  "Plan Based Client's": ["N", "Q", "R", "T", "V"],
  "Per Student Client's": ["M", "N", "P", "R", "T"],
  "Hold Client's": ["N", "Q", "R", "T", "V"],
  "Trial": ["M", "N", "P", "R", "T"],
  "Trial Clients": ["M", "N", "P", "R", "T"],
  "Removed Clients": [],
  "Follow-up Tracker": [],
  "KPI Dashboard": [],
  "Add-on & Web Services": [],
  "Support Clients": ["T", "V", "W"],
  "Daily Work Log": [],
  "Ticket Rase": [],
  "Form responses 1": [],
  "Shift_Logs": [],
};

export const FORBIDDEN_FORMULA_COL_NUMBERS_BY_TAB: Record<string, readonly number[]> = {
  "Plan Based Client's": [14, 17, 18, 20, 22],
  "Per Student Client's": [13, 14, 16, 18, 20],
  "Hold Client's": [14, 17, 18, 20, 22],
  "Trial": [13, 14, 16, 18, 20],
  "Trial Clients": [13, 14, 16, 18, 20],
  "Removed Clients": [],
  "Follow-up Tracker": [],
  "KPI Dashboard": [],
  "Add-on & Web Services": [],
  "Support Clients": [20, 22, 23],
  "Daily Work Log": [],
  "Ticket Rase": [],
  "Form responses 1": [],
  "Shift_Logs": [],
};

export function stripFormulaColumns(payload: Record<string, any>, sheetTab?: string): Record<string, any> {
  if (!payload || typeof payload !== "object") return {};
  const tab = sheetTab || payload.targetSheet || payload.sheetName || payload.tab || "";
  const forbiddenLetters = FORBIDDEN_FORMULA_COLUMNS_BY_TAB[tab] || ["M", "N", "P", "Q", "R", "T", "V"];
  const forbiddenNums = FORBIDDEN_FORMULA_COL_NUMBERS_BY_TAB[tab] || [13, 14, 16, 17, 18, 20, 22];
  const forbiddenKeys = new Set([
    ...forbiddenLetters,
    ...forbiddenLetters.map(l => `col${l}`),
    ...forbiddenLetters.map(l => `column${l}`),
    ...forbiddenLetters.map(l => `Column ${l}`),
    ...forbiddenLetters.map(l => `Column_${l}`),
    ...forbiddenNums.map(n => `col${n}`),
    "calculatedTotal",
    "formulaBalance",
    "arrayTotal",
  ]);

  const sanitized: Record<string, any> = {};
  for (const [k, v] of Object.entries(payload)) {
    if (forbiddenKeys.has(k)) continue;
    if (typeof v === "string" && v.trim().startsWith("=")) continue;
    sanitized[k] = v;
  }
  sanitized.formulaSafe = true;
  sanitized.masterScriptVersion = "V16.5";
  sanitized.skipFormulaColumns = forbiddenLetters;
  sanitized.skipFormulaColumnIndices = forbiddenNums;
  return sanitized;
}

export interface GasSyncResult {
  sheetSynced: boolean;
  sheetMessage: string;
  gasResponse?: any;
}

export async function syncPayloadToGAS(
  payload: Record<string, any>,
  options: { target?: "main" | "billing"; queryAction?: string; sheetTab?: string } = {}
): Promise<GasSyncResult> {
  const baseUrl = options.target === "billing" ? GAS_BILLING_URL : GAS_WEB_APP_URL;
  const params = new URLSearchParams();
  if (options.queryAction) params.set("action", options.queryAction);
  if (options.sheetTab) {
    params.set("sheet", options.sheetTab);
    params.set("tab", options.sheetTab);
  }
  const targetUrl = params.toString() ? `${baseUrl}?${params.toString()}` : baseUrl;
  const safePayload = stripFormulaColumns(payload, options.sheetTab);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 14000);
    const gasRes = await fetch(targetUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(safePayload),
      redirect: "follow",
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = await gasRes.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text.slice(0, 200) };
    }

    const ok = gasRes.ok && parsed?.success !== false;
    return {
      sheetSynced: ok,
      sheetMessage: parsed?.message || (ok ? "Synced to Google Sheets" : parsed?.error || `HTTP ${gasRes.status}`),
      gasResponse: parsed,
    };
  } catch (err: any) {
    return {
      sheetSynced: false,
      sheetMessage: err?.message || "Google Sheets unreachable (saved locally)",
    };
  }
}

export async function fetchFromGAS(
  queryAction: string,
  target: "main" | "billing" = "main"
): Promise<{ success: boolean; data?: any; error?: string }> {
  const baseUrl = target === "billing" ? GAS_BILLING_URL : GAS_WEB_APP_URL;
  const targetUrl = `${baseUrl}?action=${encodeURIComponent(queryAction)}`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 14000);
    const res = await fetch(targetUrl, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = await res.text();
    if (!res.ok || !text.trim() || text.trim().startsWith("<")) {
      return { success: false, error: `Unexpected GAS response (${res.status})` };
    }
    const parsed = JSON.parse(text);
    return { success: parsed?.success !== false, data: parsed };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to fetch from GAS" };
  }
}
