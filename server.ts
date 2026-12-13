import express from "express";
import path from "path";
import fs from "fs";
import "dotenv/config";
import { createServer as createViteServer } from "vite";
import { handleGeminiChat } from "./server/gemini.ts";
import { GAS_WEB_APP_URL, GAS_BILLING_URL, syncPayloadToGAS, stripFormulaColumns } from "./server/gasSync.ts";
import { registerInteraktRoutes } from "./server/interaktRoutes.ts";
import { registerOperationsRoutes } from "./server/operationsRoutes.ts";
import { registerSchedulerAndBackupRoutes } from "./server/schedulerAndBackup.ts";
import { registerMission500Routes } from "./server/mission500Routes.ts";

const __dirname = process.cwd();
const ADMIN_DEFAULT_PASSWORD = (process.env.ADMIN_DEFAULT_PASSWORD || "").trim();
const DATA_DIR = path.join(__dirname, "data");
const WORKLOGS_FILE = path.join(DATA_DIR, "worklogs.json");
const ROLES_FILE = path.join(DATA_DIR, "roles.json");
const CLIENT_URLS_FILE = path.join(DATA_DIR, "client_urls.json");
const MESSAGES_FILE = path.join(DATA_DIR, "messages.json");
const TICKETS_FILE = path.join(DATA_DIR, "tickets.json");
const FOLLOWUPS_FILE = path.join(DATA_DIR, "followups.json");
const BRANDING_FILE = path.join(DATA_DIR, "branding.json");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const CLIENT_BILLING_FILE = path.join(DATA_DIR, "client_usage_billing.json");
const SHIFTS_FILE = path.join(DATA_DIR, "shifts.json");

const DEFAULT_USERS_DATA = [
  {
    id: "usr-director-philsof",
    employeeId: "DIR-001",
    name: "Techno Admin",
    email: "azhaer@philsof.com",
    mobile: "9394419813",
    role: "Director",
    department: "Executive Leadership",
    reportingManager: "Board of Directors",
    assignedRegion: "Global",
    assignedClients: [],
    designation: "Director / Techno Admin",
    status: "Active",
    joiningDate: "2023-01-01",
    active: true,
    password: ADMIN_DEFAULT_PASSWORD,
    aliases: ["azhaer@philsof.com", "support@philsof.com", "admin@philsof.com", "director@technoevident.com", "techno admin"],
    baseSalary: 120000,
    monthlyIncentive: 15000
  },
  {
    id: "usr-coo-shareef",
    employeeId: "COO-001",
    name: "Khaja Shareef",
    email: "coo@philsof.com",
    mobile: "9160633333",
    role: "COO",
    department: "Operations & Auditing",
    reportingManager: "Techno Admin",
    assignedRegion: "Global",
    assignedClients: [],
    designation: "Chief Operating Officer (COO)",
    status: "Active",
    joiningDate: "2023-02-01",
    active: true,
    password: ADMIN_DEFAULT_PASSWORD,
    aliases: ["coo@philsof.com", "coo@technoevident.com", "khaja shareef", "shareef"],
    baseSalary: 25000,
    monthlyIncentive: 2000
  },
  {
    id: "usr-mgr-support",
    employeeId: "MGR-003",
    name: "Syed (Support Manager)",
    email: "manager@philsof.com",
    mobile: "9063807153",
    role: "Support Manager",
    department: "Customer Support",
    reportingManager: "Khaja Shareef (COO)",
    assignedRegion: "Global",
    assignedClients: [],
    designation: "Support Manager",
    status: "Active",
    joiningDate: "2023-03-01",
    active: true,
    password: "manager@22",
    aliases: ["manager@philsof.com", "manager@technoevident.com", "supportmanager@technoevident.com", "sm@philsof.com", "mgr-003", "mgr-001", "syed"],
    baseSalary: 15000,
    monthlyIncentive: 2000
  },
  {
    id: "usr-mgr-operation",
    employeeId: "OPM-002",
    name: "Operation Manager",
    email: "om@philsof.com",
    mobile: "9100000004",
    role: "Operation Manager",
    department: "Operations",
    reportingManager: "Khaja Shareef (COO)",
    assignedRegion: "Global",
    assignedClients: [],
    designation: "Operation Manager",
    status: "Active",
    joiningDate: "2023-03-01",
    active: true,
    password: "operation@22",
    aliases: ["om@philsof.com", "operationmanager@technoevident.com", "operation@technoevident.com", "om@technoevident.com", "opm-002", "opm-001"],
    baseSalary: 25000,
    monthlyIncentive: 2000
  },
  {
    id: "usr-sup-umar",
    employeeId: "TE-SUP-0020",
    name: "Umar Farooq",
    email: "umarfarooq.adb@gmail.com",
    mobile: "9949540619",
    role: "Support Executive",
    department: "Customer Support",
    reportingManager: "Mohammed Khaja Shareef (COO)",
    assignedRegion: "All India",
    assignedClients: [],
    designation: "Senior Support Executive",
    status: "Active",
    joiningDate: "2023-04-01",
    active: true,
    password: "umar@22",
    aliases: ["umarfarooq.adb@gmail.com", "umarfarooq,adb@gmail.com", "umarfarooq913344@gmail.com", "te-sup-0020", "te-sup-110", "tesup0020", "umar"],
    baseSalary: 15000,
    monthlyIncentive: 2000
  },
  {
    id: "usr-sup-farman",
    employeeId: "TE-SUP-0016",
    name: "Farman",
    email: "farmanshamszain@gmail.com",
    mobile: "9063274241",
    role: "Support Executive",
    department: "Customer Support",
    reportingManager: "Khaja Shareef (COO)",
    assignedRegion: "All India",
    assignedClients: [],
    designation: "Support Executive",
    status: "Active",
    joiningDate: "2023-05-01",
    active: true,
    password: "farman@22",
    aliases: ["farmanshamszain@gmail.com", "te-sup-0016", "te-sup-111", "tesup0016", "farman"],
    baseSalary: 15000,
    monthlyIncentive: 2000
  },
  {
    id: "usr-sup-haneef",
    employeeId: "TE-SUP-0017",
    name: "Haneef",
    email: "haneefmohdamz@gmail.com",
    mobile: "9800000112",
    role: "Support Executive",
    department: "Customer Support",
    reportingManager: "Khaja Shareef (COO)",
    assignedRegion: "All India",
    assignedClients: [],
    designation: "Support Executive",
    status: "Active",
    joiningDate: "2023-06-01",
    active: true,
    password: "haneef@22",
    aliases: ["haneefmohdamz@gmail.com", "hameemohdamz@gmail.com", "te-sup-0017", "te-sup-112", "tesup0017", "haneef"],
    baseSalary: 13000,
    monthlyIncentive: 2000
  },
  {
    id: "usr-sup-sumayya",
    employeeId: "TE-SUP-0021",
    name: "Sumayya",
    email: "boghdadiabdullah607@gmail.com",
    mobile: "9063269242",
    role: "Support Executive",
    department: "Customer Support",
    reportingManager: "Khaja Shareef (COO)",
    assignedRegion: "All India",
    assignedClients: [],
    designation: "Support Executive",
    status: "Active",
    joiningDate: "2023-07-01",
    active: true,
    password: "sumayya@22",
    aliases: ["boghdadiabdullah607@gmail.com", "te-sup-0021", "te-sup-113", "tesup0021", "sumayya"],
    baseSalary: 10000,
    monthlyIncentive: 2000
  }
];

// Ensure data folder exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const readJsonFile = <T>(filePath: string, defaultValue: T): T => {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, "utf-8");
      return JSON.parse(content);
    }
  } catch (e) {
    console.error(`Error reading ${filePath}:`, e);
  }
  return defaultValue;
};

const writeJsonFile = (filePath: string, data: any): void => {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch (e) {
    console.error(`Error writing ${filePath}:`, e);
  }
};

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "15mb" }));

  // API routes (if any)
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Server-side Gemini AI Chatbot Route
  app.post("/api/gemini/chat", handleGeminiChat);

  // Shared Cross-Device Work Logs Endpoints (Requirement #2)
  app.get("/api/worklogs", (req, res) => {
    const logs = readJsonFile<any[]>(WORKLOGS_FILE, []);
    res.json({ success: true, count: logs.length, workLogs: logs });
  });

  app.post("/api/worklogs", async (req, res) => {
    try {
      const incoming = req.body;
      const currentLogs = readJsonFile<any[]>(WORKLOGS_FILE, []);
      
      const newEntries = Array.isArray(incoming) ? incoming : [incoming];
      const map = new Map<string, any>();
      currentLogs.forEach(l => {
        if (l && l.id) map.set(l.id, l);
      });

      newEntries.forEach(item => {
        if (item && item.id) {
          const existing = map.get(item.id) || {};
          map.set(item.id, { ...existing, ...item, updatedAt: new Date().toISOString() });
        }
      });

      const updatedList = Array.from(map.values()).sort((a, b) => {
        const da = new Date(b.date || b.timestamp || 0).getTime();
        const db = new Date(a.date || a.timestamp || 0).getTime();
        return da - db;
      });

      // Persist to disk for real-time multi-device sync
      writeJsonFile(WORKLOGS_FILE, updatedList);

      // Only forward to GAS if client explicitly requests server-side sync (via syncToGas: true)
      // and skipGas is not set. This prevents the duplicate entries caused by both client and server posting.
      const sheetSyncResults: any[] = [];
      for (const entry of newEntries) {
        if (!entry || entry.skipGas === true || !entry.syncToGas) continue;
        const execName = entry.executiveName || entry.supportName || (entry as any)['Executive Name'] || (entry as any)['Executive'] || "Support Team";
        const proof = entry.proofLink || (entry as any)['Proof Link'] || (entry as any)['proof_link'] || '';
        const summary = entry.details || entry.summary || '';
        const action = entry.action || (entry.proofUpdatedAt ? 'updateWorkLogProof' : 'addWorkLog');
        const gasPayload = {
          ...entry,
          action,
          targetSheet: 'Daily Work Log',
          date: entry.date || new Date().toLocaleDateString('en-CA'),
          'Date': entry.date || new Date().toLocaleDateString('en-CA'),
          supportName: execName,
          executiveName: execName,
          'Support Name': execName,
          'Executive Name': execName,
          'Executive': execName,
          'Support Executive': execName,
          'support_name': execName,
          'executive_name': execName,
          issueCategory: entry.issueCategory || entry.category || 'Technical Support',
          'Issue Category': entry.issueCategory || entry.category || 'Technical Support',
          'TE ID (Mapping Key)': entry.teId || '',
          'Client Name': entry.clientName || '',
          workType: entry.workType || 'Support',
          'Work Type': entry.workType || 'Support',
          summary: summary,
          details: summary,
          'Summary': summary,
          'Summary Notes': summary,
          proofLink: proof,
          'Proof Link': proof,
          'Proof_Link': proof,
          'proof_link': proof,
          startTime: entry.startTime || '09:00',
          'Start Time': entry.startTime || '09:00',
          endTime: entry.endTime || entry.startTime || '09:15',
          'End Time': entry.endTime || entry.startTime || '09:15',
          duration: entry.duration || `${entry.durationMinutes || 15} mins`,
          'Duration': entry.duration || `${entry.durationMinutes || 15} mins`,
          remarksClient: entry.remarksClient || entry.remarks || '',
          'Remarks Client': entry.remarksClient || entry.remarks || '',
          nextFollowUpDate: entry.nextFollowUpDate || '',
          'Next Follow-up Date': entry.nextFollowUpDate || '',
          managerRemark: entry.managerRemark || '',
          'Manager Remark': entry.managerRemark || '',
          cooRemark: entry.cooRemark || '',
          'COO Remark': entry.cooRemark || '',
          note: entry.note || entry.saadNote || entry.internalNote || '',
          'Note': entry.note || entry.saadNote || entry.internalNote || '',
          status: entry.status || 'Completed',
          'Status': entry.status || 'Completed',
          approvalStatus: entry.approvalStatus || 'Approved',
          syncStatus: 'Synced'
        };

        const syncRes = await syncPayloadToGAS(gasPayload, {
          queryAction: action,
          sheetTab: 'Daily Work Log'
        });
        sheetSyncResults.push({ id: entry.id, ...syncRes });
      }

      const sheetSynced = sheetSyncResults.length === 0 ? true : sheetSyncResults.some(r => r.sheetSynced);
      res.json({
        success: true,
        count: updatedList.length,
        saved: newEntries.length,
        sheetSynced,
        sheetMessage: sheetSyncResults[0]?.sheetMessage || "Saved locally",
        sheetSync: sheetSyncResults
      });
    } catch (e: any) {
      console.error("Failed to save work logs:", e);
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Shared Roles & Dynamic Permissions Endpoints (Requirement #5)
  app.get("/api/roles", (req, res) => {
    const roles = readJsonFile<any>(ROLES_FILE, null);
    res.json({ success: true, roles });
  });

  app.post("/api/roles", (req, res) => {
    try {
      const incomingRoles = req.body;
      if (incomingRoles && typeof incomingRoles === "object") {
        writeJsonFile(ROLES_FILE, incomingRoles);
        res.json({ success: true });
      } else {
        res.status(400).json({ success: false, error: "Invalid roles payload" });
      }
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Daily Shift Management Endpoints (Start/End Time tracking integrated with work logs)
  app.get("/api/shifts", (req, res) => {
    const shifts = readJsonFile<any[]>(SHIFTS_FILE, []);
    res.json({ success: true, count: shifts.length, shifts });
  });

  app.post("/api/shifts", async (req, res) => {
    try {
      const incoming = req.body;
      const currentShifts = readJsonFile<any[]>(SHIFTS_FILE, []);
      const newItems = Array.isArray(incoming) ? incoming : [incoming];
      const map = new Map<string, any>();
      currentShifts.forEach(s => {
        if (s && s.id) map.set(s.id, s);
      });
      newItems.forEach(item => {
        if (item && item.id) {
          const existing = map.get(item.id) || {};
          map.set(item.id, { ...existing, ...item, updatedAt: new Date().toISOString() });
        }
      });
      const updated = Array.from(map.values()).sort((a, b) => {
        const da = (b.date || "").localeCompare(a.date || "");
        if (da !== 0) return da;
        return (b.shiftStartTimestamp || 0) - (a.shiftStartTimestamp || 0);
      });
      writeJsonFile(SHIFTS_FILE, updated);

      const firstItem = newItems[0];
      const gasResult = firstItem
        ? await syncPayloadToGAS({ action: "syncShift", ...firstItem }, { queryAction: "syncShift", sheetTab: "Shift_Logs" })
        : { sheetSynced: true, sheetMessage: "No shift item to sync" };

      res.json({ success: true, count: updated.length, shifts: updated, ...gasResult });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.put("/api/shifts/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body || {};
      const currentShifts = readJsonFile<any[]>(SHIFTS_FILE, []);
      let found = false;
      let savedShift: any = null;
      const updated = currentShifts.map(s => {
        if (s && s.id === id) {
          found = true;
          savedShift = { ...s, ...updates, id: s.id, updatedAt: new Date().toISOString() };
          return savedShift;
        }
        return s;
      });
      if (!found) {
        savedShift = { ...updates, id, updatedAt: new Date().toISOString() };
        updated.unshift(savedShift);
      }
      writeJsonFile(SHIFTS_FILE, updated);

      const gasResult = await syncPayloadToGAS(
        { action: "syncShift", ...savedShift },
        { queryAction: "syncShift", sheetTab: "Shift_Logs" }
      );
      res.json({ success: true, shift: savedShift, shifts: updated, ...gasResult });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Shared Client URLs Endpoints (Cross-Device persistence when sheet column not in GAS)
  app.get("/api/client-urls", (req, res) => {
    const urls = readJsonFile<Record<string, any>>(CLIENT_URLS_FILE, {});
    res.json({ success: true, count: Object.keys(urls).length, urls });
  });

  app.post("/api/client-urls", (req, res) => {
    try {
      const incoming = req.body || {};
      const callerRole = String(req.headers["x-tedos-user-role"] || "").trim().toLowerCase();
      if (callerRole === "support executive") {
        const billingRecords = readJsonFile<any[]>(CLIENT_BILLING_FILE, []);
        const keys = Object.keys(incoming).map(k => k.toLowerCase());
        const lockedMatch = billingRecords.find(rec => {
          const idMatch = keys.includes(String(rec.teId || "").toLowerCase()) || keys.includes(String(rec.clientName || "").toLowerCase());
          if (!idMatch) return false;
          const stage = String(rec.trainingStage || "").trim().toLowerCase();
          const usage = String(rec.softwareUsage || rec.operationsStatus || "").trim().toLowerCase();
          return stage === "completed" || usage.includes("regular");
        });
        if (lockedMatch) {
          return res.status(403).json({
            success: false,
            error: `Client ${lockedMatch.clientName || lockedMatch.teId} has completed training. Configuration is read-only for Support Executives.`
          });
        }
      }
      const current = readJsonFile<Record<string, any>>(CLIENT_URLS_FILE, {});
      const updated = { ...current, ...incoming };
      writeJsonFile(CLIENT_URLS_FILE, updated);
      res.json({ success: true, count: Object.keys(updated).length, urls: updated });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Direct TSV sheet paste importer
  app.post("/api/client-urls/import-tsv", express.text({ type: ['text/plain', 'text/tab-separated-values'] }), (req, res) => {
    try {
      const rawText = typeof req.body === 'string' ? req.body : (req.body?.tsv || '');
      if (!rawText || !rawText.trim()) {
        return res.status(400).json({ success: false, message: 'No TSV text provided' });
      }

      const lines = rawText.split(/\r?\n/).map((l: string) => l.trim()).filter(Boolean);
      const updatesMap: Record<string, any> = {};
      const current = readJsonFile<Record<string, any>>(CLIENT_URLS_FILE, {});

      for (const line of lines) {
        const parts = line.split('\t');
        if (parts.length < 2) continue;

        const teId = (parts[0] || '').trim();
        const clientName = (parts[1] || '').trim();
        const phone = (parts[2] || '').trim();
        const assignedSupport = parts.length > 4 ? (parts[4] || '').trim() : '';
        const department = parts.length > 5 ? (parts[5] || '').trim() : '';
        const plan = parts.length > 6 ? (parts[6] || '').trim() : '';
        const status = parts.length > 7 ? (parts[7] || '').trim() : '';
        const rawUrl = parts.length > 14 ? (parts[14] || '').trim() : '';
        const login = parts.length > 15 ? (parts[15] || '').trim() : '';
        const remarks = parts.length > 18 ? (parts[18] || '').trim() : '';

        const formattedUrl = rawUrl && !rawUrl.startsWith('http://') && !rawUrl.startsWith('https://') && rawUrl.includes('.')
          ? `https://${rawUrl}`
          : rawUrl;

        const record = {
          teId,
          clientName,
          phone,
          assignedSupport,
          department,
          plan,
          status,
          url: formattedUrl,
          softwareUrl: formattedUrl,
          login,
          softwareLogin: login,
          remarks,
          specialManagerRemark: remarks,
          updatedAt: new Date().toISOString()
        };

        if (teId) {
          updatesMap[teId] = record;
          updatesMap[teId.toLowerCase()] = record;
        }
        if (clientName) {
          updatesMap[clientName] = record;
          updatesMap[clientName.toLowerCase()] = record;
        }
      }

      const merged = { ...current, ...updatesMap };
      writeJsonFile(CLIENT_URLS_FILE, merged);
      res.json({
        success: true,
        count: Object.keys(updatesMap).length,
        totalUrls: Object.keys(merged).length,
        urls: merged
      });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Client Details & Usage Billing Endpoints (Isolated from Ultimate Sheet)
  app.get("/api/client-billing", (req, res) => {
    const billing = readJsonFile<any[]>(CLIENT_BILLING_FILE, []);
    res.json({ success: true, count: billing.length, billing });
  });

  app.post("/api/client-billing", (req, res) => {
    try {
      const incoming = req.body;
      const callerRole = String(
        req.headers["x-tedos-user-role"] || (Array.isArray(incoming) ? "" : incoming?.editorRole || incoming?.performedByRole || "")
      ).trim().toLowerCase();
      const current = readJsonFile<any[]>(CLIENT_BILLING_FILE, []);
      const newItems = Array.isArray(incoming) ? incoming : [incoming];
      const map = new Map<string, any>();
      current.forEach(item => {
        if (item && (item.teId || item.id)) map.set(item.teId || item.id, item);
      });

      if (callerRole === "support executive") {
        for (const item of newItems) {
          if (!item) continue;
          const key = item.teId || item.id;
          const existing = key ? map.get(key) : undefined;
          const stage = String(existing?.trainingStage || item.trainingStage || "").trim().toLowerCase();
          const usage = String(existing?.softwareUsage || existing?.operationsStatus || "").trim().toLowerCase();
          if (stage === "completed" || usage.includes("regular")) {
            return res.status(403).json({
              success: false,
              error: `Post-training lock active: Support Executives have read-only access to ${existing?.clientName || item.clientName || key}. Only Director, COO, Support Manager, or Operation Manager can edit.`
            });
          }
        }
      }

      let lastSaved: any = null;
      newItems.forEach(item => {
        if (item && (item.teId || item.id)) {
          const key = item.teId || item.id;
          const existing = map.get(key) || {};
          const { editorRole: _er, performedByRole: _pr, ...cleanItem } = item;
          lastSaved = { ...existing, ...cleanItem, updatedAt: new Date().toISOString() };
          map.set(key, lastSaved);
        }
      });
      const updated = Array.from(map.values());
      writeJsonFile(CLIENT_BILLING_FILE, updated);
      res.json({
        success: true,
        count: updated.length,
        billing: Array.isArray(incoming) ? updated : lastSaved,
        billingList: updated
      });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Internal Communication & Messaging Endpoints (Requirement #4)
  app.get("/api/messages", (req, res) => {
    const messages = readJsonFile<any[]>(MESSAGES_FILE, []);
    res.json({ success: true, messages });
  });

  app.post("/api/messages", (req, res) => {
    try {
      const incoming = req.body;
      const currentMessages = readJsonFile<any[]>(MESSAGES_FILE, []);
      const newItems = Array.isArray(incoming) ? incoming : [incoming];
      
      const map = new Map<string, any>();
      currentMessages.forEach(m => {
        if (m && m.id) map.set(m.id, m);
      });

      newItems.forEach(m => {
        if (m) {
          const id = m.id || `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          const existing = map.get(id) || {};
          map.set(id, {
            ...existing,
            ...m,
            id,
            timestamp: m.timestamp || existing.timestamp || new Date().toISOString(),
            read: m.read !== undefined ? m.read : (existing.read || false)
          });
        }
      });

      const updated = Array.from(map.values()).sort(
        (a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()
      );

      writeJsonFile(MESSAGES_FILE, updated);
      res.json({ success: true, count: updated.length, added: newItems.length, messages: updated });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.patch("/api/messages/:id/read", (req, res) => {
    try {
      const { id } = req.params;
      const { userId } = req.body || {};
      const currentMessages = readJsonFile<any[]>(MESSAGES_FILE, []);
      const updated = currentMessages.map(m => {
        if (m.id === id) {
          const readBy = Array.isArray(m.readBy) ? [...m.readBy] : [];
          if (userId && !readBy.includes(userId)) readBy.push(userId);
          return { ...m, read: true, readBy };
        }
        return m;
      });
      writeJsonFile(MESSAGES_FILE, updated);
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Real-time Authoritative Cross-Device Authentication Endpoint
  app.post("/api/auth/login", (req, res) => {
    try {
      const { identifier, password } = req.body || {};
      const cleanId = (identifier || "").trim().toLowerCase();
      const cleanPass = (password || "").trim();
      const cleanIdAlphanum = cleanId.replace(/[^a-z0-9]/gi, "");
      const cleanDigits = cleanId.replace(/[^0-9]/g, "");
      const cleanMobile = cleanDigits.length >= 10 ? cleanDigits.slice(-10) : "";

      if (!cleanId || !cleanPass) {
        return res.status(400).json({
          success: false,
          error: {
            en: "Please enter both User ID/Email and Password.",
            ur: "برائے مہربانی یوزر آئی ڈی / ای میل اور پاس ورڈ دونوں درج کریں۔"
          }
        });
      }

      let currentUsers = readJsonFile<any[]>(USERS_FILE, []);
      if (!currentUsers || currentUsers.length === 0) {
        currentUsers = [...DEFAULT_USERS_DATA];
        writeJsonFile(USERS_FILE, currentUsers);
      }

      const cleanIdNormalized = cleanId.replace(/,/g, ".");
      const PINNED_PASSWORDS: Record<string, string> = {
        "manager@philsof.com": "manager@22",
        "manager@technoevident.com": "manager@22",
        "supportmanager@technoevident.com": "manager@22",
        "sm@philsof.com": "manager@22",
        "om@philsof.com": "operation@22",
        "operationmanager@technoevident.com": "operation@22",
        "operation@technoevident.com": "operation@22",
        "umarfarooq.adb@gmail.com": "umar@22",
        "umarfarooq,adb@gmail.com": "umar@22",
        "umarfarooq913344@gmail.com": "umar@22",
        "farmanshamszain@gmail.com": "farman@22",
        "haneefmohdamz@gmail.com": "haneef@22",
        "hameemohdamz@gmail.com": "haneef@22",
        "boghdadiabdullah607@gmail.com": "sumayya@22"
      };

      // Match user across email, employeeId, clean alphanumeric employeeId, mobile, aliases, name, or role alias
      const matchedUser = currentUsers.find(u => {
        if (!u) return false;
        const uEmail = (u.email || "").trim().toLowerCase();
        const uEmpId = (u.employeeId || "").trim().toLowerCase();
        const uEmpIdClean = uEmpId.replace(/[^a-z0-9]/gi, "");
        const uMobile = (u.mobile || "").replace(/[^0-9]/g, "").slice(-10);
        const uName = (u.name || "").trim().toLowerCase();
        const uFirstName = uName.split(" ")[0];
        const aliases: string[] = Array.isArray(u.aliases) ? u.aliases.map((a: string) => String(a).trim().toLowerCase()) : [];

        // Exact email, exact employee ID, or aliases match
        if (
          uEmail === cleanId ||
          uEmail === cleanIdNormalized ||
          uEmpId === cleanId ||
          aliases.includes(cleanId) ||
          aliases.includes(cleanIdNormalized)
        ) return true;

        // Clean alphanumeric ID match (e.g., "tesup0020" matches "TE-SUP-0020", "dir001" matches "DIR-001")
        if (cleanIdAlphanum && uEmpIdClean && cleanIdAlphanum === uEmpIdClean) return true;
        if (cleanIdAlphanum && aliases.some(a => a.replace(/[^a-z0-9]/gi, "") === cleanIdAlphanum)) return true;

        // Mobile match (10 digits)
        if (cleanMobile && cleanMobile.length === 10 && uMobile === cleanMobile) return true;

        // Name match
        if (uName === cleanId || uFirstName === cleanId || uName.replace(/\s+/g, "") === cleanId.replace(/\s+/g, "")) return true;

        if (
          (cleanId === "om@philsof.com" || cleanId === "om@technoevident.com" || cleanId === "operation" || cleanId === "operation manager" || cleanId === "om") &&
          (u.role === "Operation Manager" || uEmpId === "opm-002" || uEmpId === "opm-001" || u.id === "usr-mgr-operation")
        ) return true;

        if (
          (cleanId === "sm@philsof.com" || cleanId === "manager@philsof.com" || cleanId === "manager" || cleanId === "support manager" || cleanId === "sm") &&
          (u.role === "Support Manager" || uEmpId === "mgr-003" || uEmpId === "mgr-001" || u.id === "usr-mgr-support")
        ) return true;

        if (
          (cleanId === "director" || cleanId === "admin" || cleanId === "azhaer@philsof.com" || cleanId === "support@philsof.com" || cleanId === "admin@philsof.com") &&
          (u.role === "Director" || uEmpId === "dir-001" || u.id === "usr-director-philsof")
        ) return true;

        if (
          (cleanId === "coo" || cleanId === "shareef" || cleanId === "coo@philsof.com" || cleanId === "coo@technoevident.com") &&
          (u.role === "COO" || uEmpId === "coo-001" || u.id === "usr-coo-shareef")
        ) return true;

        return false;
      });

      if (!matchedUser) {
        return res.status(404).json({
          success: false,
          error: {
            en: "Account not found. Please verify your Email or Employee ID.",
            ur: "اس ای میل یا آئی ڈی کا کوئی اکاؤنٹ موجود نہیں ہے۔"
          }
        });
      }

      if (matchedUser.active === false || matchedUser.status === "Inactive" || matchedUser.status === "Suspended") {
        return res.status(403).json({
          success: false,
          error: {
            en: "This account has been deactivated. Please contact your Director or Administrator.",
            ur: "یہ اکاؤنٹ غیر فعال کر دیا گیا ہے۔ برائے مہربانی ڈائریکٹر یا ایڈمن سے رابطہ کریں۔"
          }
        });
      }

      const uEmail = (matchedUser.email || "").toLowerCase();
      const expectedPinned = PINNED_PASSWORDS[uEmail] || PINNED_PASSWORDS[cleanId] || PINNED_PASSWORDS[cleanIdNormalized];
      const userPassword = (matchedUser.password || "").trim();
      const hasExplicitStoredPassword = userPassword.length > 0;
      const isAdminOrCoo = matchedUser.role === "Director" || matchedUser.role === "COO";
      const matchesEnvAdminDefault = Boolean(ADMIN_DEFAULT_PASSWORD && isAdminOrCoo && cleanPass === ADMIN_DEFAULT_PASSWORD);
      const matchesDirect = hasExplicitStoredPassword && (userPassword === cleanPass || userPassword.toLowerCase() === cleanPass.toLowerCase());
      const matchesPinned = !hasExplicitStoredPassword && Boolean(expectedPinned && (cleanPass === expectedPinned || cleanPass.toLowerCase() === expectedPinned.toLowerCase()));
      const matchesRole = !hasExplicitStoredPassword && (
        (matchedUser.role === "Support Manager" && cleanPass === "manager@22") ||
        (matchedUser.role === "Operation Manager" && cleanPass === "operation@22") ||
        (matchedUser.role === "Support Executive" && (cleanPass === "umar@22" || cleanPass === "farman@22" || cleanPass === "haneef@22" || cleanPass === "sumayya@22"))
      );

      if (!matchesDirect && !matchesPinned && !matchesEnvAdminDefault && !matchesRole) {
        return res.status(401).json({
          success: false,
          error: {
            en: "Incorrect password. Please verify your credentials and try again.",
            ur: "غلط پاس ورڈ! برائے مہربانی درست پاس ورڈ درج کریں۔"
          }
        });
      }

      // Update lastLogin
      matchedUser.lastLogin = new Date().toISOString();
      const updatedList = currentUsers.map(u => (u.id === matchedUser.id ? matchedUser : u));
      writeJsonFile(USERS_FILE, updatedList);

      return res.json({
        success: true,
        user: sanitizeUserForClient(matchedUser)
      });
    } catch (e: any) {
      console.error("[AUTH] Login error:", e);
      return res.status(500).json({ success: false, error: { en: "Authentication server error: " + e.message, ur: "سرور پر لاگ ان کی خرابی" } });
    }
  });

  function sanitizeUserForClient(u: any) {
    if (!u || typeof u !== "object") return u;
    const {
      password: _password,
      passwordHash: _passwordHash,
      apiKey: _apiKey,
      secret: _secret,
      secretKey: _secretKey,
      token: _token,
      ...safeUser
    } = u;
    return safeUser;
  }

  // Cross-PC Shared User Directory & Authentication Persistence (Passwords NEVER returned to frontend)
  app.get("/api/users", (req, res) => {
    let users = readJsonFile<any[]>(USERS_FILE, []);
    if (!users || users.length === 0) {
      users = [...DEFAULT_USERS_DATA];
      writeJsonFile(USERS_FILE, users);
    }
    const safeUsers = users.map(sanitizeUserForClient);
    res.json({ success: true, count: safeUsers.length, users: safeUsers });
  });

  app.post("/api/users", (req, res) => {
    try {
      const incoming = req.body;
      let currentUsers = readJsonFile<any[]>(USERS_FILE, []);
      if (!currentUsers || currentUsers.length === 0) {
        currentUsers = [...DEFAULT_USERS_DATA];
      }
      const newItems = Array.isArray(incoming) ? incoming : [incoming];
      const map = new Map<string, any>();
      currentUsers.forEach(u => {
        if (u && (u.id || u.employeeId)) map.set(u.id || u.employeeId, u);
      });

      newItems.forEach(item => {
        if (item) {
          const id = item.id || `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          const existing = map.get(id) || {};
          const nextPassword =
            typeof item.password === "string" && item.password.trim()
              ? item.password.trim()
              : existing.password || "";
          map.set(id, { ...existing, ...item, id, password: nextPassword, updatedAt: new Date().toISOString() });
        }
      });

      const updatedList = Array.from(map.values());
      writeJsonFile(USERS_FILE, updatedList);
      const safeList = updatedList.map(sanitizeUserForClient);
      res.json({ success: true, count: safeList.length, users: safeList });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.put("/api/users/:id", (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body || {};
      let currentUsers = readJsonFile<any[]>(USERS_FILE, []);
      if (!currentUsers || currentUsers.length === 0) {
        currentUsers = [...DEFAULT_USERS_DATA];
      }
      let found = false;

      const target = decodeURIComponent(id || "").trim().toLowerCase();
      const targetClean = target.replace(/[^a-z0-9]/gi, "");
      const updatesId = (updates.id || "").trim().toLowerCase();
      const updatesEmpId = (updates.employeeId || "").trim().toLowerCase();
      const updatesEmail = (updates.email || "").trim().toLowerCase();

      const updated = currentUsers.map(u => {
        const uId = (u.id || "").toLowerCase();
        const uEmp = (u.employeeId || "").toLowerCase();
        const uEmpClean = uEmp.replace(/[^a-z0-9]/gi, "");
        const uEmail = (u.email || "").toLowerCase();
        const aliases: string[] = Array.isArray(u.aliases) ? u.aliases.map((a: string) => String(a).toLowerCase()) : [];

        const isMatch =
          uId === target ||
          uEmp === target ||
          (targetClean && uEmpClean === targetClean) ||
          uEmail === target ||
          aliases.includes(target) ||
          (updatesId && uId === updatesId) ||
          (updatesEmpId && uEmp === updatesEmpId) ||
          (updatesEmail && uEmail === updatesEmail);

        if (isMatch) {
          found = true;
          // Keep old email and new email in aliases so login works with either
          const updatedAliases = Array.isArray(u.aliases) ? [...u.aliases] : [];
          if (u.email && !updatedAliases.includes(u.email.toLowerCase())) {
            updatedAliases.push(u.email.toLowerCase());
          }
          if (updates.email && !updatedAliases.includes(updates.email.toLowerCase())) {
            updatedAliases.push(updates.email.toLowerCase());
          }
          if (updates.employeeId && !updatedAliases.includes(updates.employeeId.toLowerCase())) {
            updatedAliases.push(updates.employeeId.toLowerCase());
          }

          return {
            ...u,
            ...updates,
            id: u.id || updates.id || id, // Preserve ID
            name: updates.name ? updates.name.trim() : u.name,
            employeeId: updates.employeeId ? updates.employeeId.trim() : u.employeeId,
            email: updates.email ? updates.email.trim().toLowerCase() : u.email,
            mobile: updates.mobile ? updates.mobile.trim() : u.mobile,
            password: updates.password ? updates.password.trim() : u.password,
            department: updates.department || u.department,
            role: updates.role || u.role,
            designation: updates.designation || u.designation || updates.role || u.role,
            baseSalary: updates.baseSalary !== undefined ? Number(updates.baseSalary) : u.baseSalary,
            monthlyIncentive: updates.monthlyIncentive !== undefined ? Number(updates.monthlyIncentive) : u.monthlyIncentive,
            assignedClients: updates.assignedClients || u.assignedClients || [],
            aliases: updatedAliases,
            updatedAt: new Date().toISOString()
          };
        }
        return u;
      });

      if (!found && updates.name) {
        updated.push({
          ...updates,
          id: updates.id || id || `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          updatedAt: new Date().toISOString()
        });
      }

      writeJsonFile(USERS_FILE, updated);
      const savedUser = updated.find(u => {
        const uId = (u.id || "").toLowerCase();
        const uEmp = (u.employeeId || "").toLowerCase();
        const uEmail = (u.email || "").toLowerCase();
        return uId === target || uEmp === target || uEmail === target || (updatesId && uId === updatesId);
      });
      res.json({ success: true, user: sanitizeUserForClient(savedUser || updates), count: updated.length });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.delete("/api/users/:id", (req, res) => {
    try {
      const { id } = req.params;
      const currentUsers = readJsonFile<any[]>(USERS_FILE, DEFAULT_USERS_DATA);
      // Protect Main Director account
      const filtered = currentUsers.filter(u => u.id !== id && u.email?.toLowerCase() !== "support@philsof.com");
      writeJsonFile(USERS_FILE, filtered);
      res.json({ success: true, count: filtered.length });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Enterprise Tickets Endpoints (Sync directly to sheet tab "Ticket Rase" in Ultimate Support Control Sheet)
  app.get("/api/tickets", (req, res) => {
    const tickets = readJsonFile<any[]>(TICKETS_FILE, []);
    res.json({ success: true, count: tickets.length, tickets });
  });

  app.post("/api/tickets", async (req, res) => {
    try {
      const incoming = req.body;
      const currentTickets = readJsonFile<any[]>(TICKETS_FILE, []);
      const newItems = Array.isArray(incoming) ? incoming : [incoming];
      const map = new Map<string, any>();
      currentTickets.forEach(t => {
        if (t && t.id) map.set(t.id, t);
      });

      newItems.forEach(item => {
        if (item && item.id) {
          const existing = map.get(item.id) || {};
          map.set(item.id, { ...existing, ...item, updatedAt: new Date().toISOString() });
        }
      });

      const updatedList = Array.from(map.values()).sort((a, b) => {
        const da = new Date(b.createdDate || b.updatedDate || 0).getTime();
        const db = new Date(a.createdDate || a.updatedDate || 0).getTime();
        return da - db;
      });

      writeJsonFile(TICKETS_FILE, updatedList);

      // Forward each ticket to Google Apps Script targeting sheet tab "Ticket Rase" in Ultimate Support Control Sheet
      const syncResults = await Promise.all(
        newItems.map(async ticket => {
          const gasPayload = {
            action: "raiseTicket",
            targetSheet: "Ticket Rase",
            sheetName: "Ticket Rase",
            tab: "Ticket Rase",
            sheetTab: "Ticket Rase",
            id: ticket.id,
            ticketId: ticket.id,
            date: ticket.createdDate || new Date().toLocaleDateString("en-CA"),
            timestamp: new Date().toISOString(),
            clientName: ticket.clientName,
            clientId: ticket.clientId,
            teId: ticket.teId,
            supportName: ticket.createdBy || ticket.raisedBy || ticket.assignedExecutive || "Support Team",
            executiveName: ticket.assignedExecutive || ticket.createdBy || ticket.raisedBy || "Support Team",
            category: ticket.issueCategory,
            issueCategory: ticket.issueCategory,
            issueDescription: ticket.issueDescription,
            details: ticket.issueDescription,
            summary: ticket.issueDescription,
            workType: `Ticket Raised (FROM: ${ticket.raisedFrom || ticket.raisedBy || ticket.createdBy} -> TO: ${ticket.raisedTo || ticket.assignedToRole || 'COO'})`,
            priority: ticket.priority,
            status: ticket.status || "In Progress",
            assignedExecutive: ticket.assignedExecutive,
            createdBy: ticket.createdBy,
            raisedFrom: ticket.raisedFrom || ticket.raisedBy || ticket.createdBy,
            raisedTo: ticket.raisedTo || ticket.assignedToRole || "COO",
            attachmentUrl: ticket.attachmentUrl || "",
            proofLink: ticket.attachmentUrl || "",
            ultimateResponse1: ticket.ultimateResponse1 || "",
            response1: ticket.ultimateResponse1 || ""
          };

          const gasResult = await syncPayloadToGAS(gasPayload, {
            queryAction: "raiseTicket",
            sheetTab: "Ticket Rase"
          });
          return { ticketId: ticket.id, success: gasResult.sheetSynced, ...gasResult };
        })
      );

      // If a Google Form URL is provided, forward to it as well
      newItems.forEach(ticket => {
        if (ticket.googleFormUrl) {
          try {
            fetch(ticket.googleFormUrl, {
              method: "POST",
              headers: { "Content-Type": "application/x-www-form-urlencoded" },
              body: new URLSearchParams({
                "entry.clientName": ticket.clientName || "",
                "entry.issue": ticket.issueDescription || "",
                "entry.priority": ticket.priority || ""
              }).toString()
            }).catch(() => {});
          } catch {}
        }
      });

      const allSynced = syncResults.length > 0 && syncResults.every(r => r.success);
      res.json({
        success: true,
        count: updatedList.length,
        saved: newItems.length,
        sheetSynced: allSynced,
        sheetMessage: syncResults[0]?.sheetMessage || "Ticket saved",
        sheetSync: syncResults
      });
    } catch (e: any) {
      console.error("Failed to save tickets:", e);
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.put("/api/tickets/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body || {};
      const currentTickets = readJsonFile<any[]>(TICKETS_FILE, []);
      let savedTicket: any = null;
      const updated = currentTickets.map(t => {
        if (t && t.id === id) {
          savedTicket = { ...t, ...updates, id: t.id, updatedAt: new Date().toISOString() };
          return savedTicket;
        }
        return t;
      });
      if (!savedTicket) {
        savedTicket = { ...updates, id, updatedAt: new Date().toISOString() };
        updated.unshift(savedTicket);
      }
      writeJsonFile(TICKETS_FILE, updated);

      const gasResult = await syncPayloadToGAS(
        {
          action: "syncTicketResponse1",
          targetSheet: "Ticket Rase",
          id: savedTicket.id,
          ticketId: savedTicket.id,
          date: savedTicket.updatedDate || new Date().toLocaleDateString("en-CA"),
          clientName: savedTicket.clientName,
          teId: savedTicket.teId || savedTicket.clientId,
          issueCategory: savedTicket.issueCategory,
          priority: savedTicket.priority,
          status: savedTicket.status,
          resolutionSummary: savedTicket.resolutionSummary || "",
          attachmentUrl: savedTicket.attachmentUrl || "",
          ultimateResponse1: savedTicket.ultimateResponse1 || ""
        },
        { queryAction: "syncTicketResponse1", sheetTab: "Ticket Rase" }
      );
      res.json({ success: true, ticket: savedTicket, ...gasResult });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Follow-ups Persistence & Sheet Sync Endpoints
  app.get("/api/follow-ups", (req, res) => {
    const followUps = readJsonFile<any[]>(FOLLOWUPS_FILE, []);
    res.json({ success: true, count: followUps.length, followUps });
  });

  app.post("/api/follow-ups", async (req, res) => {
    try {
      const incoming = req.body;
      const current = readJsonFile<any[]>(FOLLOWUPS_FILE, []);
      const newItems = Array.isArray(incoming) ? incoming : [incoming];
      const map = new Map<string, any>();
      current.forEach(item => {
        if (item && item.id) map.set(item.id, item);
      });
      newItems.forEach(item => {
        if (item && item.id) {
          const existing = map.get(item.id) || {};
          map.set(item.id, { ...existing, ...item, updatedAt: new Date().toISOString() });
        }
      });
      const updated = Array.from(map.values());
      writeJsonFile(FOLLOWUPS_FILE, updated);

      const first = newItems[0];
      const gasResult = first && !first.skipGas
        ? await syncPayloadToGAS(
            {
              action: "syncUltimateFollowUp",
              id: first.id,
              teId: first.teId,
              clientName: first.clientName,
              date: first.date || new Date().toLocaleDateString("en-CA"),
              nextFollowUpDate: first.scheduledDate,
              startTime: first.scheduledTime || "11:00",
              status: first.status || "Pending",
              summary: first.reason,
              supportName: first.executiveName,
              remarksClient: first.remarks || "",
              softwareUsage: first.softwareUsage || ""
            },
            { queryAction: "syncUltimateFollowUp", sheetTab: "Daily Work Log" }
          )
        : { sheetSynced: true, sheetMessage: "Saved locally" };

      res.json({ success: true, count: updated.length, followUps: updated, ...gasResult });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.put("/api/follow-ups/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body || {};
      const current = readJsonFile<any[]>(FOLLOWUPS_FILE, []);
      let savedItem: any = null;
      const updated = current.map(f => {
        if (f && f.id === id) {
          savedItem = { ...f, ...updates, id: f.id, updatedAt: new Date().toISOString() };
          return savedItem;
        }
        return f;
      });
      if (!savedItem) {
        savedItem = { ...updates, id, updatedAt: new Date().toISOString() };
        updated.unshift(savedItem);
      }
      writeJsonFile(FOLLOWUPS_FILE, updated);

      const gasResult = await syncPayloadToGAS(
        {
          action: "syncUltimateFollowUp",
          id: savedItem.id,
          teId: savedItem.teId,
          clientName: savedItem.clientName,
          date: savedItem.date || new Date().toLocaleDateString("en-CA"),
          nextFollowUpDate: savedItem.scheduledDate,
          startTime: savedItem.scheduledTime || "11:00",
          status: savedItem.status,
          summary: savedItem.reason,
          supportName: savedItem.executiveName,
          remarksClient: savedItem.remarks || "",
          softwareUsage: savedItem.softwareUsage || ""
        },
        { queryAction: "syncUltimateFollowUp", sheetTab: "Daily Work Log" }
      );

      res.json({ success: true, followUp: savedItem, ...gasResult });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Logo & Brand Customization Endpoints (Requirement #9)
  app.get("/api/branding", (req, res) => {
    const branding = readJsonFile<Record<string, any>>(BRANDING_FILE, {
      customLogoUrl: "",
      customLogoName: "",
      updatedAt: null
    });
    res.json({ success: true, branding });
  });

  app.post("/api/branding", (req, res) => {
    try {
      const incoming = req.body || {};
      const current = readJsonFile<Record<string, any>>(BRANDING_FILE, {});
      const updated = {
        ...current,
        ...incoming,
        updatedAt: new Date().toISOString()
      };
      writeJsonFile(BRANDING_FILE, updated);
      res.json({ success: true, branding: updated });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Modular Interakt WABA & Software-First Operations Routes
  registerInteraktRoutes(app, {
    dataDir: DATA_DIR,
    readJsonFile,
    writeJsonFile
  });

  registerOperationsRoutes(app, {
    dataDir: DATA_DIR,
    clientBillingFile: CLIENT_BILLING_FILE,
    clientUrlsFile: CLIENT_URLS_FILE,
    readJsonFile,
    writeJsonFile
  });

  const proxyHandler = async (req: express.Request, res: express.Response) => {
    try {
      const useBillingTarget = req.query.target === "billing" || req.body?.target === "billing";
      const url = useBillingTarget ? GAS_BILLING_URL : GAS_WEB_APP_URL;
      const params = new URLSearchParams(req.query as any);
      if (req.method === 'POST' && req.body && typeof req.body === 'object') {
        if (req.body.action && !params.has('action')) {
          params.set('action', String(req.body.action));
        }
        if ((req.body.targetSheet || req.body.sheetName || req.body.tab) && !params.has('sheet')) {
          params.set('sheet', String(req.body.targetSheet || req.body.sheetName || req.body.tab));
        }
      }

      const fetchOptions: RequestInit = {
        method: req.method,
        headers: req.method === 'POST'
          ? { "Content-Type": "text/plain;charset=utf-8" }
          : undefined,
        redirect: 'follow'
      };

      if (req.method === 'POST') {
        const safeBody = useBillingTarget && req.body && typeof req.body === 'object'
          ? stripFormulaColumns(req.body, req.body.targetSheet || req.body.sheetName || req.body.tab)
          : req.body;
        fetchOptions.body = JSON.stringify(safeBody);
      }

      const targetUrl = params.toString() ? `${url}?${params.toString()}` : url;
      const response = await fetch(targetUrl, fetchOptions);
      const text = await response.text();

      let data;
      try {
        data = JSON.parse(text);
      } catch {
        console.error('GAS response is not JSON:', text.slice(0, 200));
        return res.status(502).json({
          success: false,
          message: 'Invalid JSON response from Google Apps Script gateway',
          rawResponse: text.slice(0, 200)
        });
      }
      
      // Seamlessly merge and persist real client URLs, logins, and remarks (Column O, P, S)
      if (data && data.success && Array.isArray(data.clients)) {
        const clientUrls = readJsonFile<Record<string, any>>(CLIENT_URLS_FILE, {});
        let urlsUpdated = false;

        const isWebUrl = (val: string): boolean => {
          if (!val || typeof val !== 'string') return false;
          const trimmed = val.trim();
          if (/^\d+$/.test(trimmed)) return false; // Pure number like '600' is not a URL
          if (trimmed.includes('@') && !trimmed.startsWith('http')) return false;
          if (trimmed.includes('google.com/maps') || trimmed.includes('meet.google.com') || trimmed.includes('drive.google.com') || trimmed.includes('script.google.com')) return false;
          if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return true;
          if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(trimmed)) return true;
          return false;
        };

        data.clients = data.clients.map((c: any) => {
          const teId = String(c.teId || c.id || '').trim();
          const name = String(c.name || c.company || '').trim();
          const entry =
            clientUrls[teId] ||
            clientUrls[name] ||
            clientUrls[teId.toUpperCase()] ||
            clientUrls[teId.toLowerCase()] ||
            clientUrls[name.toLowerCase()] ||
            null;

          // Candidate URLs in priority order: check status (since sheet column offset often returns URL in status), then softwareUrl, url, etc.
          let rawUrl = '';
          const urlCandidates = [c.status, c.softwareUrl, c.columnO, c.url, c.deploymentUrl, c.clientUrl];
          for (const cand of urlCandidates) {
            if (cand && isWebUrl(cand)) {
              rawUrl = String(cand).trim();
              break;
            }
          }

          let rawLogin = (c.softwareLogin || c.login || c.columnP || c.email || '').trim();
          let rawRemarks = (c.specialManagerRemark || c.noteSaad || c.columnS || c.remarks || '').trim();

          if (entry) {
            const entryUrl = typeof entry === 'string' ? entry : (entry.url || entry.softwareUrl);
            const entryLogin = typeof entry === 'object' ? (entry.login || entry.softwareLogin || entry.email) : '';
            const entryRemarks = typeof entry === 'object' ? (entry.remarks || entry.specialManagerRemark || entry.noteSaad) : '';
            if (!rawUrl && entryUrl && isWebUrl(entryUrl)) rawUrl = entryUrl;
            if (!rawLogin && entryLogin) rawLogin = entryLogin;
            if (!rawRemarks && entryRemarks) rawRemarks = entryRemarks;
          }

          const formattedUrl = rawUrl && !rawUrl.startsWith('http://') && !rawUrl.startsWith('https://') && rawUrl.includes('.')
            ? `https://${rawUrl.trim()}`
            : (rawUrl || '').trim();

          // Sync into persistent client_urls if found so cross-device cache is complete
          if (formattedUrl || rawLogin || rawRemarks) {
            const record = {
              teId,
              clientName: name,
              url: formattedUrl,
              softwareUrl: formattedUrl,
              login: rawLogin,
              softwareLogin: rawLogin,
              remarks: rawRemarks,
              specialManagerRemark: rawRemarks,
              department: c.department || '',
              assignedSupport: c.assignedSupport || '',
              phone: c.clientContact || c.phone || '',
              updatedAt: new Date().toISOString()
            };
            if (teId && (!clientUrls[teId] || clientUrls[teId].url !== formattedUrl)) {
              clientUrls[teId] = record;
              urlsUpdated = true;
            }
            if (name && (!clientUrls[name] || clientUrls[name].url !== formattedUrl)) {
              clientUrls[name] = record;
              urlsUpdated = true;
            }
          }

          // If status was actually holding the URL, replace status with softwareUsage/callStatus so client status is not broken
          const effectiveStatus = isWebUrl(c.status)
            ? (c.softwareUsage || 'Completed')
            : (c.status || c.softwareUsage || 'Active');

          return {
            ...c,
            status: effectiveStatus,
            url: formattedUrl,
            softwareUrl: formattedUrl,
            deploymentUrl: formattedUrl,
            login: rawLogin,
            softwareLogin: rawLogin,
            email: rawLogin || c.email || '',
            specialManagerRemark: rawRemarks,
            noteSaad: rawRemarks
          };
        });

        if (urlsUpdated) {
          writeJsonFile(CLIENT_URLS_FILE, clientUrls);
        }
      }

      res.json(data);
    } catch (error) {
      console.error('Proxy error:', error);
      if (error instanceof Error) {
        console.error('Proxy error stack:', error.stack);
      }
      res.status(500).json({ success: false, message: 'Proxy error', error: error instanceof Error ? error.message : String(error) });
    }
  };

  app.post("/api/proxy", express.json(), proxyHandler);
  app.get("/api/proxy", proxyHandler);

  registerSchedulerAndBackupRoutes(app, {
    dataDir: DATA_DIR,
    clientBillingFile: CLIENT_BILLING_FILE,
    clientUrlsFile: CLIENT_URLS_FILE,
    usersFile: USERS_FILE,
    worklogsFile: WORKLOGS_FILE,
    ticketsFile: TICKETS_FILE,
    readJsonFile,
    writeJsonFile
  });

  registerMission500Routes(app, {
    dataDir: DATA_DIR,
    readJsonFile,
    writeJsonFile
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
