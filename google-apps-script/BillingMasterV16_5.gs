/**
 * ==========================================================================
 * TECHNO EVIDENT - CLIENT DETAILS & USAGE (MASTER SCRIPT V16.5 - UNIFIED + WEB APP API)
 * Architecture:
 * - Preserves 100% of V16.2 Menus, Triggers, KPI Calculations, Salary Generators & Lifecycle Transfers
 * - Ultra-Fast & Formula-Safe Column Batch Sync (Sync Out & Sync In)
 * - Zero Password / Login ID Leak (Strict Privacy)
 * - Full 2-Way Sync (Client Name, No of Students, Satisfaction Status)
 * - Reverse-Order Safe Deletion from Support Clients
 * - Automated Monthly KPI, Permanent & Freelancer Salary Generator
 * - V16.5 Web App REST Endpoints (doGet / doPost) for TEDOS Support Portal:
 *   getAllBillingData | addNewClient | recordPayment | updateLifecycleStatus | saveAddOnService
 * ==========================================================================
 */

const CLIENT_SHEET_ID = "1wAMf2iHhJTed1mQgcgx-ZjmVmqV2WyW5qZwg7KYbd4g";
const SUPPORT_SHEET_ID = "1Tou-ZJPqBShjrAx1jFhyfKlu7FXElbhkZo_9TrTNH94";

// ==========================================================================
// 1. CUSTOM MENU
// ==========================================================================
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('🔄 TE Master System')
    .addItem('⚙️ ماسٹر سسٹم سیٹ اپ کریں (Run Once)', 'setupMasterSystemTriggers')
    .addSeparator()
    .addItem('🔄 تمام ڈیٹا فوری سنک کریں (Sync All Data)', 'syncAllDataUnified')
    .addItem('📊 فالو اپ ٹریکر سنک کریں (Sync Follow-up Tracker)', 'syncFollowupTracker')
    .addSeparator()
    .addItem('📧 ہفتہ وار ڈائریکٹر رپورٹ بھیجیں (Send Report)', 'sendWeeklyManagerReport')
    .addItem('🧹 پرانے فالتو ٹریگرز صاف کریں (Fix Triggers)', 'cleanupBrokenTriggers')
    .addToUi();
}

// ==========================================================================
// 2. TRIGGER MANAGEMENT
// ==========================================================================
function cleanupBrokenTriggers() {
  const triggers = ScriptApp.getProjectTriggers();
  let count = 0;
  triggers.forEach(t => {
    ScriptApp.deleteTrigger(t);
    count++;
  });
  SpreadsheetApp.getUi().alert("✅ تمام پرانے ٹریگرز (" + count + ") صاف کر دیے گئے ہیں!");
}

function setupMasterSystemTriggers() {
  cleanupBrokenTriggers();
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  ScriptApp.newTrigger("handleMasterEdit").forSpreadsheet(ss).onEdit().create();
  ScriptApp.newTrigger("syncAllDataUnified").timeBased().everyMinutes(10).create();
  ScriptApp.newTrigger("sendWeeklyManagerReport").timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(9).create();
  ScriptApp.newTrigger("generateNewMonthRows").timeBased().onMonthDay(1).atHour(0).nearMinute(5).create();

  SpreadsheetApp.getUi().alert("✅ ماسٹر سسٹم کے تمام ٹریگرز کامیابی سے سیٹ ہو گئے ہیں!");
}

// ==========================================================================
// 3. LIVE EDIT HANDLER (Installable onEdit Trigger)
// ==========================================================================
function handleMasterEdit(e) {
  if (!e || !e.source || !e.range) return;
  const sheet = e.source.getActiveSheet();
  const sName = String(sheet.getName()).trim();
  const row = e.range.getRow();
  const col = e.range.getColumn();
  if (row <= 2) return;

  const ss = e.source;
  const teId = String(sheet.getRange(row, 1).getValue() || '').trim();
  if (!teId) return;

  // 1. 2-Way Sync for Client Name (Col C: 3) and No Of Student (Col F: 6)
  if ((sName === "Plan Based Client's" || sName === "Per Student Client's") && (col === 3 || col === 6)) {
    const rawVal = e.range.getValue();
    try {
      const supportSS = SpreadsheetApp.openById(SUPPORT_SHEET_ID);
      const supportSheet = supportSS.getSheetByName("Support Clients");
      if (supportSheet) {
        const finder = supportSheet.getRange("A3:A").createTextFinder(teId).matchEntireCell(true).findNext();
        if (finder) {
          const sRow = finder.getRow();
          if (col === 3) supportSheet.getRange(sRow, 3).setValue(rawVal);  // Col C: Client Name
          if (col === 6) supportSheet.getRange(sRow, 10).setValue(rawVal); // Col J: No Of Student
        }
      }
    } catch (err) {
      Logger.log("2-Way Sync Error: " + err.message);
    }
    return;
  }

  // 2. Lifecycle Transfers: Plan Based (Col AM: 39) or Per Student (Col AK: 37)
  const isPlanBasedDeact = (sName === "Plan Based Client's" && col === 39);
  const isPerStudentDeact = (sName === "Per Student Client's" && col === 37);

  if (isPlanBasedDeact || isPerStudentDeact) {
    const val = String(e.range.getValue() || '').trim().toLowerCase();
    const rowValues = sheet.getRange(row, 1, 1, sheet.getLastColumn()).getValues()[0];

    if (val.includes("deactivate") || val.includes("close") || val === "yes") {
      moveClientToLifecycleTab(ss, sheet, row, rowValues, "Removed Clients", sName);
      removeClientFromSupportSheet(teId);
    } else if (val.includes("hold")) {
      moveClientToLifecycleTab(ss, sheet, row, rowValues, "Hold Client's", sName);
      removeClientFromSupportSheet(teId);
    }
    return;
  }

  // 3. Reactivate from Removed Clients or Hold Client's
  if (sName === "Removed Clients" || sName === "Hold Client's") {
    const val = String(e.range.getValue() || '').trim().toLowerCase();
    if (val.includes("activate") || val === "active") {
      reactivateClientFromLifecycle(ss, sheet, row, teId);
      return;
    }
  }

  // 4. Auto Recovery Action Dropdown Update
  const trackedTabs = ["Plan Based Client's", "Per Student Client's", "Hold Client's", "Trial", "Trial Clients"];
  if (trackedTabs.includes(sName)) {
    updateSingleRowRecoveryAction(sheet, row, sName);
  }
}

// ==========================================================================
// 4. RECOVERY ACTION SYSTEM (Dropdown Rules)
// ==========================================================================
function getCalculatedRecoveryDropdown(satStatus, lifeStatus, billStatus, tabName) {
  const sat = String(satStatus || '').toLowerCase();
  const life = String(lifeStatus || '').toLowerCase();
  const bill = String(billStatus || '').toLowerCase();
  const tab = String(tabName || '').toLowerCase();

  if (life.includes("deactivate") || sat.includes("deactivate")) {
    return "🛑 Deactivation Review (Admin)";
  }

  if (sat.includes("techno") || sat.includes("technical") || sat.includes("escalat") || sat.includes("unhappy") || sat.includes("company")) {
    return "🚨 Escalated Recovery (Admin/Manager)";
  }
  if (bill.includes("unpaid") || bill.includes("pending") || bill.includes("due") || bill.includes("overdue") || bill.includes("remind") || sat.includes("payment")) {
    return "🟡 Payment Reminding";
  }
  if (life.includes("hold") || tab.includes("hold") || sat.includes("training") || sat.includes("operator") || sat.includes("priority")) {
    return "🔴 Priority Follow-up";
  }
  if (sat.includes("not answering") || sat.includes("not working") || tab.includes("trial")) {
    return "🟠 Standard Recovery";
  }
  if (bill.includes("settled") || bill.includes("paid") || sat.includes("settled")) {
    return "🟢 Settled (No Action)";
  }
  if (sat.includes("happy") || sat.includes("working") || life.includes("active")) {
    return "🟢 Active (No Action)";
  }

  return "🟢 Active (No Action)";
}

function getRecoveryTargetCol(tabName) {
  if (tabName === "Plan Based Client's") return 40;  // Col AN
  if (tabName === "Per Student Client's") return 38; // Col AL
  if (tabName === "Trial" || tabName === "Trial Clients") return 38; // Col AL
  if (tabName === "Hold Client's") return 40;        // Col AN
  return -1;
}

function updateSingleRowRecoveryAction(sheet, row, tabName) {
  const targetCol = getRecoveryTargetCol(tabName);
  if (targetCol === -1) return;

  const isPSorTrial = tabName.includes("Per Student") || tabName.includes("Trial");
  const satCol  = isPSorTrial ? 36 : 38;
  const lifeCol = isPSorTrial ? 37 : 39;
  const billCol = isPSorTrial ? 20 : 22;

  const satVal  = sheet.getRange(row, satCol).getValue();
  const lifeVal = (lifeCol <= sheet.getLastColumn()) ? sheet.getRange(row, lifeCol).getValue() : '';
  const billVal = (billCol <= sheet.getLastColumn()) ? sheet.getRange(row, billCol).getValue() : '';

  const finalAction = getCalculatedRecoveryDropdown(satVal, lifeVal, billVal, tabName);
  sheet.getRange(row, targetCol).setValue(finalAction);
}

function updateAllRecoveryActions() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tabsConfig = [
    { name: "Plan Based Client's",  recCol: 40, satCol: 38, lifeCol: 39, billCol: 22 },
    { name: "Per Student Client's", recCol: 38, satCol: 36, lifeCol: 37, billCol: 20 },
    { name: "Hold Client's",        recCol: 40, satCol: 38, lifeCol: 39, billCol: 22 },
    { name: "Trial",                recCol: 38, satCol: 36, lifeCol: 37, billCol: 20 }
  ];

  tabsConfig.forEach(cfg => {
    const sheet = ss.getSheetByName(cfg.name);
    if (!sheet || sheet.getLastRow() < 3) return;

    const lastRow = sheet.getLastRow();
    const satVals  = sheet.getRange(3, cfg.satCol, lastRow - 2, 1).getValues();
    const lifeVals = (cfg.lifeCol <= sheet.getLastColumn()) ? sheet.getRange(3, cfg.lifeCol, lastRow - 2, 1).getValues() : [];
    const billVals = (cfg.billCol <= sheet.getLastColumn()) ? sheet.getRange(3, cfg.billCol, lastRow - 2, 1).getValues() : [];

    const actions = [];
    for (let i = 0; i < satVals.length; i++) {
      const sat  = satVals[i][0];
      const life = lifeVals.length > i ? lifeVals[i][0] : '';
      const bill = billVals.length > i ? billVals[i][0] : '';
      actions.push([getCalculatedRecoveryDropdown(sat, life, bill, cfg.name)]);
    }

    sheet.getRange(3, cfg.recCol, actions.length, 1).setValues(actions);
  });
}

// ==========================================================================
// 5. UNIFIED BATCH SYNC (2-Way Sync Between Master & Ultimate Support)
// ==========================================================================
function syncAllDataUnified() {
  const clientSS = SpreadsheetApp.openById(CLIENT_SHEET_ID);
  const supportSS = SpreadsheetApp.openById(SUPPORT_SHEET_ID);
  const supportSheet = supportSS.getSheetByName("Support Clients");
  if (!supportSheet) return;

  // 1. Collect Excluded IDs (Removed & Hold)
  const excludedIds = {};
  ["Removed Clients", "Hold Client's"].forEach(tabName => {
    const tab = clientSS.getSheetByName(tabName);
    if (tab && tab.getLastRow() >= 3) {
      const ids = tab.getRange(3, 1, tab.getLastRow() - 2, 1).getValues().flat();
      ids.forEach(id => {
        if (id) excludedIds[String(id).trim()] = true;
      });
    }
  });

  // 2. Read Existing Support Clients Data
  const sLastRow = Math.max(supportSheet.getLastRow(), 2);
  const existingMap = {};
  if (sLastRow >= 3) {
    const sData = supportSheet.getRange(3, 1, sLastRow - 2, 26).getValues();
    for (let i = 0; i < sData.length; i++) {
      const id = String(sData[i][0] || '').trim();
      if (id) existingMap[id] = sData[i];
    }
  }

  // 3. Remove Excluded Clients from Support Sheet (Reverse Order)
  if (sLastRow >= 3) {
    const supportIds = supportSheet.getRange(3, 1, sLastRow - 2, 1).getValues();
    for (let i = supportIds.length - 1; i >= 0; i--) {
      const id = String(supportIds[i][0] || '').trim();
      if (id && excludedIds[id]) {
        supportSheet.deleteRow(i + 3);
      }
    }
  }

  const finalOutputRows = [];

  // 4. Merge Plan Based Clients
  const planSheet = clientSS.getSheetByName("Plan Based Client's");
  if (planSheet && planSheet.getLastRow() >= 3) {
    const pRows = planSheet.getRange(3, 1, planSheet.getLastRow() - 2, planSheet.getLastColumn()).getValues();
    pRows.forEach(r => {
      const teid = String(r[0] || '').trim();
      if (!teid || excludedIds[teid]) return;

      const prev = existingMap[teid] || new Array(26).fill("");
      const row = new Array(26).fill("");

      row[0]  = r[0];                       // Col A: TE ID
      row[1]  = r[1];                       // Col B: Institution Name
      row[2]  = prev[2] || r[2];            // Col C: Client Name (2-Way)
      row[3]  = r[3];                       // Col D: Contact Client
      row[4]  = r[4];                       // Col E: Contact Operator
      row[5]  = r[29];                      // Col F: Ref To (Support Assign)
      row[6]  = r[8];                       // Col G: Departments
      row[7]  = r[9];                       // Col H: Client Type (Plans)
      row[8]  = r[22];                      // Col I: Relationship Value
      row[9]  = prev[9] || r[5];            // Col J: No Of Student (2-Way)
      row[10] = r[23];                      // Col K: URL
      row[11] = prev[11] || r[33] || "";    // Col L: Current Status
      row[12] = prev[12] || r[34] || "";    // Col M: Software Usage
      row[13] = prev[13] || r[35] || "";    // Col N: Reason (if not using)
      row[14] = prev[14] || r[31] || "";    // Col O: Last Call Date
      row[15] = prev[15] || "";             // Col P: Call Status
      row[16] = prev[16] || r[32] || "";    // Col Q: Next Follow-up Date
      row[17] = prev[17] || "";             // Col R: Previous Call Date
      row[18] = prev[18] || r[30] || "";    // Col S: Last Work Summary
      row[19] = "";                         // Col T: KPI% (Formula)
      row[20] = prev[20] || r[37] || "";    // Col U: Client Satisfaction (2-Way)
      row[21] = "";                         // Col V: Monthly Incentive (Formula)
      row[22] = "";                         // Col W: Next Follow-up Status (Formula)
      row[23] = r[36] || prev[23] || "";    // Col X: Manager Notes

      finalOutputRows.push(row);
      delete existingMap[teid];
    });
  }

  // 5. Merge Per Student Clients
  const studentSheet = clientSS.getSheetByName("Per Student Client's");
  if (studentSheet && studentSheet.getLastRow() >= 3) {
    const sRows = studentSheet.getRange(3, 1, studentSheet.getLastRow() - 2, studentSheet.getLastColumn()).getValues();
    sRows.forEach(r => {
      const teid = String(r[0] || '').trim();
      if (!teid || excludedIds[teid]) return;

      const prev = existingMap[teid] || new Array(26).fill("");
      const row = new Array(26).fill("");

      row[0]  = r[0];                       // Col A: TE ID
      row[1]  = r[1];                       // Col B: Institution Name
      row[2]  = prev[2] || r[2];            // Col C: Client Name (2-Way)
      row[3]  = r[3];                       // Col D: Contact Client
      row[4]  = r[4];                       // Col E: Contact Operator
      row[5]  = r[27];                      // Col F: Ref To (Support Assign)
      row[6]  = r[8];                       // Col G: Departments
      row[7]  = "Per Student";              // Col H: Client Type
      row[8]  = r[20];                      // Col I: Relationship Value
      row[9]  = prev[9] || r[5];            // Col J: No Of Student (2-Way)
      row[10] = r[21];                      // Col K: URL
      row[11] = prev[11] || r[31] || "";    // Col L: Current Status
      row[12] = prev[12] || r[32] || "";    // Col M: Software Usage
      row[13] = prev[13] || r[33] || "";    // Col N: Reason
      row[14] = prev[14] || r[29] || "";    // Col O: Last Call Date
      row[15] = prev[15] || "";             // Col P: Call Status
      row[16] = prev[16] || r[30] || "";    // Col Q: Next Follow-up Date
      row[17] = prev[17] || "";             // Col R: Previous Call Date
      row[18] = prev[18] || r[28] || "";    // Col S: Last Work Summary
      row[19] = "";                         // Col T: KPI% (Formula)
      row[20] = prev[20] || r[35] || "";    // Col U: Client Satisfaction (2-Way)
      row[21] = "";                         // Col V: Monthly Incentive (Formula)
      row[22] = "";                         // Col W: Next Follow-up Status (Formula)
      row[23] = r[34] || prev[23] || "";    // Col X: Manager Notes

      finalOutputRows.push(row);
      delete existingMap[teid];
    });
  }

  // 6. Batch Write to Support Clients (Cols 1-19 including Col S, Col 21, Col 24)
  if (finalOutputRows.length > 0) {
    supportSheet.getRange(3, 1, finalOutputRows.length, 19).setValues(finalOutputRows.map(r => r.slice(0, 19)));
    supportSheet.getRange(3, 21, finalOutputRows.length, 1).setValues(finalOutputRows.map(r => [r[20]]));
    supportSheet.getRange(3, 24, finalOutputRows.length, 1).setValues(finalOutputRows.map(r => [r[23]]));
  }

  // 7. Reverse Pull Updates (Formula-Safe Column Batch Write)
  pullUpdatesFromSupportToClientSheet(clientSS, supportSheet);

  // 8. Update Trackers, KPI, and Recovery Actions
  syncFollowupTracker();
  updateOverallSatisfactionKPI();
  updateAllRecoveryActions();
}

/**
 * Pull updates from Ultimate Support Control to Master Sheet (Ultra-Fast & Formula-Safe)
 */
function pullUpdatesFromSupportToClientSheet(clientSS, supportSheet) {
  try {
    const sLast = supportSheet.getLastRow();
    if (sLast < 3) return;

    const sRows = supportSheet.getRange(3, 1, sLast - 2, 26).getValues();
    const supportDataMap = {};

    sRows.forEach(r => {
      const id = String(r[0] || '').trim();
      if (id) {
        supportDataMap[id] = {
          clientName:    r[2]  || "",
          studentCount:  r[9]  !== undefined ? r[9] : "",
          currentStatus: r[11] || "",
          softwareUsage: r[12] || "",
          reason:        r[13] || "",
          lastCall:      r[14] || "",
          nextFollowup:  r[16] || "",
          summary:       r[18] || "",
          satisfaction:  r[20] || "",
          managerNotes:  r[23] || ""
        };
      }
    });

    const fieldsToSync = [
      { key: "clientName",    header: "Client Name" },
      { key: "studentCount",  header: "No Of Student" },
      { key: "currentStatus", header: "Current Status" },
      { key: "softwareUsage", header: "Software Usage" },
      { key: "reason",        header: "Reason (if not using)" },
      { key: "lastCall",      header: "Last Contact Date" },
      { key: "nextFollowup",  header: "Next Follow-up Date" },
      { key: "summary",       header: "Special Status (Support Team Summary)" },
      { key: "satisfaction",  header: "Satisfaction Status" },
      { key: "managerNotes",  header: "Manager Notes" }
    ];

    const updateSheet = (sheetName) => {
      const targetSheet = clientSS.getSheetByName(sheetName);
      if (!targetSheet || targetSheet.getLastRow() < 3) return;

      const numRows = targetSheet.getLastRow() - 2;
      const lastCol = targetSheet.getLastColumn();
      const targetData = targetSheet.getRange(3, 1, numRows, lastCol).getValues();
      const headers = targetSheet.getRange(2, 1, 1, lastCol).getValues()[0];

      const colMap = {};
      headers.forEach((h, i) => {
        if (h) colMap[String(h).trim()] = i;
      });

      fieldsToSync.forEach(field => {
        const colIdx = colMap[field.header];
        if (colIdx === undefined) return;

        let hasChanges = false;
        const colArray = targetData.map(row => {
          const teId = String(row[0] || '').trim();
          const info = supportDataMap[teId];
          if (info && info[field.key] !== "" && info[field.key] !== undefined) {
            if (row[colIdx] !== info[field.key]) hasChanges = true;
            return [info[field.key]];
          }
          return [row[colIdx]];
        });

        if (hasChanges) {
          targetSheet.getRange(3, colIdx + 1, numRows, 1).setValues(colArray);
        }
      });
    };

    updateSheet("Plan Based Client's");
    updateSheet("Per Student Client's");
  } catch (e) {
    Logger.log("Reverse sync error: " + e.message);
  }
}

// ==========================================================================
// 6. DIRECTOR FOLLOW-UP TRACKER & CLIENT HEALTH
// ==========================================================================
function syncFollowupTracker() {
  const supportSS = SpreadsheetApp.openById(SUPPORT_SHEET_ID);
  const clientSS = SpreadsheetApp.openById(CLIENT_SHEET_ID);

  const supportSheet = supportSS.getSheetByName("Daily Work Log");
  const trackerSheet = clientSS.getSheetByName("Follow-up Tracker");

  if (!supportSheet || !trackerSheet) return;

  const supportLastRow = supportSheet.getLastRow();
  if (supportLastRow < 3) return;

  const supportData = supportSheet.getRange(3, 1, supportLastRow - 2, 19).getValues();
  const trackerLastRow = trackerSheet.getLastRow();

  if (trackerLastRow >= 3) {
    trackerSheet.getRange(3, 1, trackerLastRow - 2, 11).clearContent();
  }

  const output = [];
  const today = new Date();

  supportData.forEach(row => {
    const teId = row[3];
    if (!teId) return;

    const lastContact     = row[0];
    const assignedSupport = row[1];
    const institution     = row[4];
    const currentStatus   = row[6];
    const nextFollowup    = row[7];
    const remarks         = row[8] || row[13] || "";

    let daysPending = "";
    if (lastContact instanceof Date && !isNaN(lastContact.getTime())) {
      daysPending = Math.max(0, Math.floor((today - lastContact) / (1000 * 60 * 60 * 24)));
    } else if (typeof lastContact === 'string' && lastContact.trim() !== '') {
      let p = new Date(lastContact.trim());
      if (!isNaN(p.getTime())) daysPending = Math.max(0, Math.floor((today - p) / (1000 * 60 * 60 * 24)));
    }

    let clientHealth = "";
    if (daysPending === "")       clientHealth = "";
    else if (daysPending <= 15)   clientHealth = "Active";
    else if (daysPending <= 25)   clientHealth = "Watchlist";
    else if (daysPending <= 40)   clientHealth = "Risky";
    else if (daysPending <= 50)   clientHealth = "Critical";
    else                          clientHealth = "ICU";

    let followupStatus = "";
    if (!nextFollowup) {
      followupStatus = "No Follow-up Scheduled";
    } else {
      const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      let followupDate = (nextFollowup instanceof Date) ? nextFollowup : new Date(String(nextFollowup).trim());
      if (!isNaN(followupDate.getTime())) {
        const diff = Math.floor((followupDate - todayOnly) / (1000 * 60 * 60 * 24));
        if (diff === 0)      followupStatus = "Due Today 🟡";
        else if (diff > 0)   followupStatus = "Upcoming 🟢";
        else                 followupStatus = "Overdue 🔴";
      } else {
        followupStatus = "No Follow-up Scheduled";
      }
    }

    output.push([teId, institution, assignedSupport, lastContact, nextFollowup, daysPending, followupStatus, currentStatus, clientHealth, "", remarks]);
  });

  if (output.length > 0) {
    trackerSheet.getRange(3, 1, output.length, 11).setValues(output);
  }
}

// ==========================================================================
// 7. WEEKLY MANAGER / DIRECTOR EMAIL REPORT
// ==========================================================================
function sendWeeklyManagerReport() {
  const ss = SpreadsheetApp.openById(CLIENT_SHEET_ID);
  const kpiSheet = ss.getSheetByName("KPI Dashboard");
  if (!kpiSheet) return;

  const kpiLastRow = kpiSheet.getLastRow();
  if (kpiLastRow < 2) return;

  const kpiData = kpiSheet.getRange(2, 1, kpiLastRow - 1, 6).getValues();
  let emailBody = "السلام علیکم ورحمۃ اللہ،\n\nیہ ڈائریکٹر اور مینجمنٹ کے لیے سپورٹ ٹیم کی ہفتہ وار پرفارمنس اور KPI کی سمری ہے:\n\n";
  emailBody += "--------------------------------------------------\n";

  for (let j = 0; j < kpiData.length; j++) {
    const month  = kpiData[j][0];
    const name   = kpiData[j][1];
    const type   = kpiData[j][2];
    const kpiVal = kpiData[j][4] ? (typeof kpiData[j][4] === 'number' ? Math.round(kpiData[j][4] * 100) + "%" : kpiData[j][4]) : "N/A";
    if (name) {
      emailBody += "👤 ایگزیکٹو: " + name + " (" + type + ")\n";
      emailBody += "📊 KPI سکور: " + kpiVal + "\n";
      emailBody += "📅 مہینہ: " + month + "\n";
      emailBody += "--------------------------------------------------\n";
    }
  }

  emailBody += "\nیہ ایک خودکار رپورٹ ہے جو TE Master System کی طرف سے تیار کی گئی ہے۔\nشکریہ،\nTE Management Team";

  const subject = "📊 Weekly Support Team KPI & Health Report - TE Director View";
  const recipients = "support@philsof.com, azhar@philsof.com";

  MailApp.sendEmail(recipients, subject, emailBody);
}

// ==========================================================================
// 8. KPI, MONTHLY SALARY GENERATOR & LIFECYCLE TRANSFERS
// ==========================================================================
function updateOverallSatisfactionKPI() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sourceTabs = [
    { name: "Plan Based Client's",  satCol: 38 },
    { name: "Per Student Client's", satCol: 36 }
  ];

  let totalClients = 0;
  let happyClients = 0;

  sourceTabs.forEach(t => {
    const sheet = ss.getSheetByName(t.name);
    if (sheet && sheet.getLastRow() >= 3) {
      const lastRow = sheet.getLastRow();
      const ids = sheet.getRange(3, 1, lastRow - 2, 1).getValues();
      const satisfactions = sheet.getRange(3, t.satCol, lastRow - 2, 1).getValues();

      for (let i = 0; i < ids.length; i++) {
        const id = String(ids[i][0] || '').trim();
        if (id !== "") {
          totalClients++;
          const satStatus = String(satisfactions[i][0] || '').trim().toLowerCase();
          if (satStatus.includes("working & happy") || satStatus === "happy") {
            happyClients++;
          }
        }
      }
    }
  });

  const kpiPercentage = totalClients > 0 ? (happyClients / totalClients) : 0;
  const targetSheet = ss.getSheetByName("Plan Based Client's");
  if (targetSheet) {
    const lastRow = Math.max(targetSheet.getLastRow(), 3);
    const range = targetSheet.getRange(3, 41, lastRow - 2, 1); // Col AO: 41
    range.setValue(kpiPercentage).setNumberFormat("0.00%");
  }
}

function generateNewMonthRows() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const kpiSheet = ss.getSheetByName("KPI Dashboard");
  const permSheet = ss.getSheetByName("Salary_Permanent");
  const freeSheet = ss.getSheetByName("Salary_Freelancer");

  const today = new Date();
  const currentMonth = Utilities.formatDate(today, Session.getScriptTimeZone(), "MMM yy");

  const permTeam = [
    { name: "Sumayya", type: "Employee" },
    { name: "Haneef",  type: "Employee" },
    { name: "Farman",  type: "Employee" }
  ];
  const freeTeam = [
    { name: "Nishat Fatima", type: "Freelancer" },
    { name: "Sumayya Medak", type: "Freelancer" },
    { name: "MMFI",          type: "Freelancer" },
    { name: "Umar Farooq",   type: "Freelancer" }
  ];
  const allTeam = permTeam.concat(freeTeam);

  if (kpiSheet) {
    const kpiData = allTeam.map(m => [currentMonth, m.name, m.type]);
    kpiSheet.getRange(kpiSheet.getLastRow() + 1, 1, kpiData.length, 3).setValues(kpiData);
  }

  if (permSheet) {
    const data = permSheet.getDataRange().getValues();
    const permInsert = permTeam.map(member => {
      let baseSal = 0, hrRate = 0;
      for (let i = data.length - 1; i >= 1; i--) {
        if (data[i][1] === member.name) {
          baseSal = data[i][6];
          hrRate = data[i][7];
          break;
        }
      }
      return [currentMonth, member.name, member.type, "", "", "", baseSal, hrRate];
    });
    permSheet.getRange(permSheet.getLastRow() + 1, 1, permInsert.length, 8).setValues(permInsert);
  }

  if (freeSheet) {
    const data = freeSheet.getDataRange().getValues();
    const freeInsert = freeTeam.map(member => {
      let hrRate = 0;
      for (let i = data.length - 1; i >= 1; i--) {
        if (data[i][1] === member.name) {
          hrRate = data[i][3];
          break;
        }
      }
      return [currentMonth, member.name, member.type, hrRate];
    });
    freeSheet.getRange(freeSheet.getLastRow() + 1, 1, freeInsert.length, 4).setValues(freeInsert);
  }
}

function moveClientToLifecycleTab(ss, sourceSheet, rowNum, rowValues, destSheetName, originTabName) {
  let destSheet = ss.getSheetByName(destSheetName);
  if (!destSheet) destSheet = ss.insertSheet(destSheetName);

  if (destSheet.getLastRow() < 2) {
    const headers = sourceSheet.getRange(2, 1, 1, sourceSheet.getLastColumn()).getValues()[0];
    headers.push("Original Source Tab");
    destSheet.getRange(2, 1, 1, headers.length).setValues([headers]);
  }

  const dataToMove = [...rowValues];
  dataToMove.push(originTabName);

  const destRow = destSheet.getLastRow() + 1;
  destSheet.getRange(destRow, 1, 1, dataToMove.length).setValues([dataToMove]);

  sourceSheet.deleteRow(rowNum);
  ss.toast("✅ کلائنٹ کامیابی سے " + destSheetName + " میں منتقل کر دیا گیا اور سپورٹ شیٹ سے ہٹا دیا گیا۔", "اطلاع", 4);
}

function reactivateClientFromLifecycle(ss, lifecycleSheet, rowNum, teId) {
  const rowValues = lifecycleSheet.getRange(rowNum, 1, 1, lifecycleSheet.getLastColumn()).getValues()[0];
  const originTab = String(rowValues[rowValues.length - 1] || '').trim();
  const targetTabName = originTab.includes("Per Student") ? "Per Student Client's" : "Plan Based Client's";
  const targetSheet = ss.getSheetByName(targetTabName);

  if (!targetSheet) return;

  const targetRow = targetSheet.getLastRow() + 1;
  const restoreData = rowValues.slice(0, targetSheet.getLastColumn());

  // Clear formula columns so header ARRAYFORMULAs do not break (#REF!)
  if (targetTabName === "Plan Based Client's") {
    restoreData[13] = ""; // Col N (Setup remaining)
    restoreData[16] = ""; // Col Q (Months Due)
    restoreData[17] = ""; // Col R (Subscription Due)
    restoreData[19] = ""; // Col T (Total Outstanding)
    restoreData[21] = ""; // Col V (Payment Status)
    restoreData[38] = "Active"; // Col AM (Deactivate Request)
  } else {
    restoreData[12] = ""; // Col M (Budget Monthly)
    restoreData[13] = ""; // Col N (Budget Yearly)
    restoreData[15] = ""; // Col P (Due Months)
    restoreData[17] = ""; // Col R (Total Outstanding)
    restoreData[19] = ""; // Col T (Payment Status)
    restoreData[36] = "Active"; // Col AK (Deactivate Request)
  }

  targetSheet.getRange(targetRow, 1, 1, restoreData.length).setValues([restoreData]);
  lifecycleSheet.deleteRow(rowNum);

  syncAllDataUnified();
  ss.toast("✅ کلائنٹ " + teId + " واپس " + targetTabName + " میں بحال ہو گیا ہے!", "کامیابی", 5);
}

function removeClientFromSupportSheet(teId) {
  try {
    const cleanId = String(teId || '').trim();
    if (!cleanId) return;

    const supportSS = SpreadsheetApp.openById(SUPPORT_SHEET_ID);
    const supportSheet = supportSS.getSheetByName("Support Clients");
    if (!supportSheet) return;

    const matches = supportSheet.getRange("A:A").createTextFinder(cleanId).matchEntireCell(true).findAll();
    if (!matches || matches.length === 0) return;

    const rowsToDelete = [...new Set(matches.map(m => m.getRow()))].sort((a, b) => b - a);
    rowsToDelete.forEach(r => {
      if (r >= 3) {
        supportSheet.deleteRow(r);
      }
    });
  } catch (err) {
    Logger.log("Support cleanup error: " + err.message);
  }
}

// ==========================================================================
// 9. V16.5 WEB APP REST API ENDPOINTS (doGet / doPost FOR TEDOS PORTAL)
// ==========================================================================
const V16_5_FORBIDDEN_FORMULA_COLS = {
  "Plan Based Client's": [14, 17, 18, 20, 22, 41], // N, Q, R, T, V (+ AO KPI%)
  "Per Student Client's": [13, 14, 16, 18, 20],    // M, N, P, R, T
  "Hold Client's": [14, 17, 18, 20, 22],
  "Trial Clients": [13, 14, 16, 18, 20],
  "Trial": [13, 14, 16, 18, 20]
};

const V16_5_ADDON_HEADERS = [
  "TE ID",
  "Institution Name",
  "Assigned Support",
  "Workflow Stage",
  "DLT SMS Plan & Status",
  "DLT Renewal Date",
  "Payment Gateway & MID",
  "WhatsApp API Plan & Number",
  "WhatsApp Renewal Date",
  "Website Type (Free/Paid)",
  "Pages",
  "Website Price",
  "Purchase Date",
  "Domain Name",
  "Website URL",
  "Domain/Hosting Renewal Date",
  "Add-On Software Modules",
  "Active Add-on Services",
  "Manager Remarks"
];

function jsonResponseV165_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function isFormulaProtectedCol_(tabName, col1Based) {
  const blocked = V16_5_FORBIDDEN_FORMULA_COLS[tabName] || [];
  return blocked.indexOf(col1Based) !== -1;
}

function buildHeaderIndexMap_(sheet, headerRow) {
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const headers = sheet.getRange(headerRow, 1, 1, lastCol).getValues()[0];
  const map = {};
  headers.forEach((h, idx) => {
    const key = String(h || '').trim().toLowerCase();
    if (key && map[key] === undefined) map[key] = idx + 1;
  });
  return { headers, map };
}

function findHeaderCol_(headerMap, candidates) {
  for (let i = 0; i < candidates.length; i++) {
    const exact = headerMap[String(candidates[i]).toLowerCase()];
    if (exact) return exact;
  }
  const keys = Object.keys(headerMap);
  for (let i = 0; i < candidates.length; i++) {
    const needle = String(candidates[i]).toLowerCase();
    for (let k = 0; k < keys.length; k++) {
      if (keys[k].indexOf(needle) !== -1) return headerMap[keys[k]];
    }
  }
  return -1;
}

function setCellFormulaSafe_(sheet, tabName, row, col1Based, value) {
  if (col1Based < 1 || value === undefined || value === null) return;
  if (isFormulaProtectedCol_(tabName, col1Based)) return;
  if (typeof value === "string" && value.trim().charAt(0) === "=") return;
  sheet.getRange(row, col1Based).setValue(value);
}

function formatCellValueV165_(val) {
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return val;
}

function findClientRowAcrossTabs_(ss, teId, clientName, preferredTab) {
  const searchOrder = [];
  if (preferredTab) searchOrder.push(preferredTab);
  ["Plan Based Client's", "Per Student Client's", "Trial Clients", "Trial", "Hold Client's", "Removed Clients"].forEach(t => {
    if (searchOrder.indexOf(t) === -1) searchOrder.push(t);
  });

  const cleanId = String(teId || '').trim().toLowerCase();
  const cleanName = String(clientName || '').trim().toLowerCase();

  for (let i = 0; i < searchOrder.length; i++) {
    const tabName = searchOrder[i];
    const sheet = ss.getSheetByName(tabName);
    if (!sheet || sheet.getLastRow() < 3) continue;
    const rows = sheet.getRange(3, 1, sheet.getLastRow() - 2, Math.min(4, Math.max(sheet.getLastColumn(), 2))).getValues();
    for (let r = 0; r < rows.length; r++) {
      const rowId = String(rows[r][0] || '').trim().toLowerCase();
      const rowInst = String(rows[r][1] || '').trim().toLowerCase();
      const rowCli = String(rows[r][2] || '').trim().toLowerCase();
      if ((cleanId && rowId === cleanId) || (cleanName && (rowInst === cleanName || rowCli === cleanName))) {
        return { sheet, tabName, row: r + 3 };
      }
    }
  }
  return null;
}

function serializeMasterTabRows_(ss, tabName) {
  const sheet = ss.getSheetByName(tabName);
  if (!sheet || sheet.getLastRow() < 3) return [];

  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  const { headers, map } = buildHeaderIndexMap_(sheet, 2);
  const rawRows = sheet.getRange(3, 1, lastRow - 2, lastCol).getValues();
  const isPS = tabName.indexOf("Per Student") !== -1 || tabName.indexOf("Trial") !== -1;

  const addonCol = findHeaderCol_(map, ["Active Add-on Services"]);
  const setupRemCol = findHeaderCol_(map, ["Setup remaining"]);
  const setupAmtCol = findHeaderCol_(map, ["Setup Fee", "Setup Amount"]);
  const setupPaidCol = findHeaderCol_(map, ["Setup Paid"]);
  const subPaidCol = findHeaderCol_(map, ["Subscription Paid", "Monthly Paid", "Paid Amount", "Total Paid", "Amount Paid", "Received Amount"]);

  const items = [];
  for (let i = 0; i < rawRows.length; i++) {
    const r = rawRows[i];
    const teId = String(r[0] || '').trim();
    const instName = String(r[1] || '').trim();
    if (!teId && !instName) continue;

    const record = {
      rowNumber: i + 3,
      sourceTab: tabName,
      teId: teId,
      clientName: instName || String(r[2] || '').trim(),
      contactName: String(r[2] || '').trim(),
      clientPhone: String(r[3] || '').trim(),
      operatorPhone: String(r[4] || '').trim(),
      studentCount: Number(r[5]) || 0,
      department: String(r[8] || '').trim(),
      billingModel: tabName.indexOf("Per Student") !== -1 ? "Per Student" : tabName.indexOf("Trial") !== -1 ? "Trial" : "Plan Based",
      plan: isPS ? "Per Student" : String(r[9] || 'Standard').trim(),
      setupAmount: setupAmtCol > 0 ? Number(r[setupAmtCol - 1]) || 0 : 0,
      setupPaid: setupPaidCol > 0 ? Number(r[setupPaidCol - 1]) || 0 : 0,
      setupRemaining: isPS ? 0 : Number(r[setupRemCol > 0 ? setupRemCol - 1 : 13]) || 0,
      subscriptionPaid: subPaidCol > 0 ? Number(r[subPaidCol - 1]) || 0 : 0,
      budgetMonthly: isPS ? Number(r[12]) || 0 : 0,
      budgetYearly: isPS ? Number(r[13]) || 0 : 0,
      monthsDue: Number(r[isPS ? 15 : 16]) || 0,
      subscriptionDue: isPS ? 0 : Number(r[17]) || 0,
      totalOutstanding: Number(r[isPS ? 17 : 19]) || 0,
      paymentStatus: String(r[isPS ? 19 : 21] || 'Pending').trim(),
      relationshipValue: Number(r[isPS ? 20 : 22]) || 0,
      softwareUrl: String(r[isPS ? 21 : 23] || '').trim(),
      assignedExecutive: String(r[isPS ? 27 : 29] || '').trim(),
      specialStatusSummary: String(r[isPS ? 28 : 30] || '').trim(),
      lastContactDate: formatCellValueV165_(r[isPS ? 29 : 31] || ''),
      nextFollowUpDate: formatCellValueV165_(r[isPS ? 30 : 32] || ''),
      currentStatus: String(r[isPS ? 31 : 33] || '').trim(),
      softwareUsage: String(r[isPS ? 32 : 34] || '').trim(),
      reasonNotUsing: String(r[isPS ? 33 : 35] || '').trim(),
      remarks: String(r[isPS ? 34 : 36] || '').trim(),
      satisfactionStatus: String(r[isPS ? 35 : 37] || '').trim(),
      operationsStatus: tabName === "Hold Client's"
        ? "Hold / Suspended"
        : tabName === "Removed Clients"
          ? "Deactivated"
          : (tabName.indexOf("Trial") !== -1 ? "Trial" : String(r[isPS ? 36 : 38] || 'Active').trim() || "Active"),
      recoveryCategory: String(r[isPS ? 37 : 39] || '').trim(),
      activeAddonServices: addonCol > 0 ? String(r[addonCol - 1] || '').trim() : ""
    };

    const namedColumns = {};
    headers.forEach((h, colIdx) => {
      if (h) namedColumns[String(h).trim()] = formatCellValueV165_(r[colIdx]);
    });
    record.rawHeaders = namedColumns;
    items.push(record);
  }
  return items;
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action).trim() : "getAllBillingData";
    const ss = SpreadsheetApp.openById(CLIENT_SHEET_ID);

    if (action === "ping" || action === "health") {
      return jsonResponseV165_({
        success: true,
        version: "V16.5",
        sheetId: CLIENT_SHEET_ID,
        timestamp: new Date().toISOString()
      });
    }

    if (action === "getAllBillingData" || action === "getBilling" || action === "getClients") {
      const planBased = serializeMasterTabRows_(ss, "Plan Based Client's");
      const perStudent = serializeMasterTabRows_(ss, "Per Student Client's");
      const holdClients = serializeMasterTabRows_(ss, "Hold Client's");
      const removedClients = serializeMasterTabRows_(ss, "Removed Clients");
      const trialClientsMain = serializeMasterTabRows_(ss, "Trial Clients");
      const trialLegacy = serializeMasterTabRows_(ss, "Trial");
      const trialClients = trialClientsMain.concat(trialLegacy);

      let addonWebServices = [];
      const addonSheet = ss.getSheetByName("Add-on & Web Services");
      if (addonSheet && addonSheet.getLastRow() >= 2) {
        const aData = addonSheet.getDataRange().getValues();
        const aHeaders = aData[0];
        for (let r = 1; r < aData.length; r++) {
          if (!aData[r][0] && !aData[r][1]) continue;
          const obj = {};
          aHeaders.forEach((h, idx) => {
            obj[String(h || "col" + (idx + 1))] = formatCellValueV165_(aData[r][idx]);
          });
          addonWebServices.push(obj);
        }
      }

      const unifiedBilling = [].concat(planBased, perStudent, trialClients, holdClients, removedClients);
      const followupSheet = ss.getSheetByName("Follow-up Tracker");
      const kpiSheet = ss.getSheetByName("KPI Dashboard");

      return jsonResponseV165_({
        success: true,
        version: "V16.5",
        fetchedAt: new Date().toISOString(),
        counts: {
          planBased: planBased.length,
          perStudent: perStudent.length,
          holdClients: holdClients.length,
          removedClients: removedClients.length,
          trialClients: trialClients.length,
          addonWebServices: addonWebServices.length,
          followupTrackerRows: followupSheet ? Math.max(0, followupSheet.getLastRow() - 2) : 0,
          kpiDashboardRows: kpiSheet ? Math.max(0, kpiSheet.getLastRow() - 1) : 0
        },
        billing: unifiedBilling,
        tabs: {
          "Plan Based Client's": planBased,
          "Per Student Client's": perStudent,
          "Hold Client's": holdClients,
          "Removed Clients": removedClients,
          "Trial Clients": trialClients,
          "Add-on & Web Services": addonWebServices
        }
      });
    }

    return jsonResponseV165_({ success: false, error: "Unsupported GET action: " + action });
  } catch (err) {
    return jsonResponseV165_({ success: false, error: err.message });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    let payload = {};
    try {
      payload = JSON.parse(rawBody);
    } catch (_parseErr) {
      payload = {};
    }

    const params = (e && e.parameter) ? e.parameter : {};
    const action = String(payload.action || params.action || "").trim();
    const ss = SpreadsheetApp.openById(CLIENT_SHEET_ID);

    if (action === "addNewClient" || action === "onboardClient") {
      return jsonResponseV165_(handleApiAddNewClient_(ss, payload));
    }
    if (action === "recordPayment") {
      return jsonResponseV165_(handleApiRecordPayment_(ss, payload));
    }
    if (action === "updateLifecycleStatus" || action === "updateLifecycle") {
      return jsonResponseV165_(handleApiUpdateLifecycle_(ss, payload));
    }
    if (action === "saveAddOnService" || action === "syncOverService" || action === "updateAddonSummaryColumn") {
      return jsonResponseV165_(handleApiSaveAddOnService_(ss, payload));
    }
    if (action === "saveSystemBackup") {
      return jsonResponseV165_(handleApiSaveSystemBackup_(ss, payload));
    }

    return jsonResponseV165_({ success: false, error: "Unknown POST action: " + action });
  } catch (err) {
    return jsonResponseV165_({ success: false, error: err.message });
  } finally {
    try { lock.releaseLock(); } catch (_e) {}
  }
}

function handleApiAddNewClient_(ss, p) {
  const model = String(p.billingModel || "").trim();
  let targetTab = String(p.targetSheet || "").trim();
  if (!targetTab) {
    if (model === "Per Student") targetTab = "Per Student Client's";
    else if (model === "Trial") targetTab = ss.getSheetByName("Trial Clients") ? "Trial Clients" : (ss.getSheetByName("Trial") ? "Trial" : "Trial Clients");
    else targetTab = "Plan Based Client's";
  }

  let sheet = ss.getSheetByName(targetTab);
  if (!sheet) {
    sheet = ss.insertSheet(targetTab);
    sheet.getRange(2, 1, 1, 10).setValues([[
      "TE ID", "Institution Name", "Client Name", "Contact Client", "Contact Operator",
      "No Of Student", "Setup Fee", "Setup Paid", "Departments", "Client Type (Plans)"
    ]]);
  }

  const teId = String(p.teId || ("TE-" + Date.now().toString().slice(-4))).trim();
  const isPS = targetTab.indexOf("Per Student") !== -1 || targetTab.indexOf("Trial") !== -1;
  const { map } = buildHeaderIndexMap_(sheet, 2);

  // Upsert if TE ID already exists in targetTab, else append cleanly at lastRow + 1 (min row 3)
  let targetRow = Math.max(sheet.getLastRow() + 1, 3);
  if (sheet.getLastRow() >= 3) {
    const existingIds = sheet.getRange(3, 1, sheet.getLastRow() - 2, 1).getValues();
    for (let i = 0; i < existingIds.length; i++) {
      if (String(existingIds[i][0] || '').trim().toLowerCase() === teId.toLowerCase()) {
        targetRow = i + 3;
        break;
      }
    }
  }

  // Write exact V16.2 positional columns while strictly skipping ARRAYFORMULA cols (N,Q,R,T,V / M,N,P,R,T)
  setCellFormulaSafe_(sheet, targetTab, targetRow, 1, teId);
  setCellFormulaSafe_(sheet, targetTab, targetRow, 2, p.clientName || p.institutionName || "");
  setCellFormulaSafe_(sheet, targetTab, targetRow, 3, p.contactName || p.clientName || "");
  setCellFormulaSafe_(sheet, targetTab, targetRow, 4, p.clientContact || p.clientPhone || "");
  setCellFormulaSafe_(sheet, targetTab, targetRow, 5, p.operatorContact || p.operatorPhone || "");
  if (p.studentCount !== undefined) setCellFormulaSafe_(sheet, targetTab, targetRow, 6, Number(p.studentCount) || 0);
  setCellFormulaSafe_(sheet, targetTab, targetRow, 9, p.institutionTags || p.department || "TaleemPro");
  if (!isPS && p.plan) setCellFormulaSafe_(sheet, targetTab, targetRow, 10, p.plan);

  setCellFormulaSafe_(sheet, targetTab, targetRow, isPS ? 22 : 24, p.softwareUrl || "");
  setCellFormulaSafe_(sheet, targetTab, targetRow, isPS ? 28 : 30, p.assignedSupport || p.assignedExecutive || "Sumayya");
  setCellFormulaSafe_(sheet, targetTab, targetRow, isPS ? 29 : 31, p.remarks || "Onboarded via TEDOS");
  setCellFormulaSafe_(sheet, targetTab, targetRow, isPS ? 32 : 34, p.trainingStage || "Training Pending");
  setCellFormulaSafe_(sheet, targetTab, targetRow, isPS ? 35 : 37, p.remarks || "");
  setCellFormulaSafe_(sheet, targetTab, targetRow, isPS ? 37 : 39, targetTab.indexOf("Trial") !== -1 ? "Trial" : "Active");

  // Also map billing financial inputs dynamically by header if non-formula columns exist
  const optionalHeaderPairs = [
    [["Setup Fee", "Setup Amount"], p.setupFee !== undefined ? Number(p.setupFee) : undefined],
    [["Setup Paid"], p.setupPaid !== undefined ? Number(p.setupPaid) : undefined],
    [["Monthly Subscription", "Subscription Amount", "Plan Amount"], p.subscriptionAmount !== undefined ? Number(p.subscriptionAmount) : undefined],
    [["Per Student Rate", "Rate Per Student"], p.perStudentRate !== undefined ? Number(p.perStudentRate) : undefined],
    [["Billing Start Date", "Start Date"], p.billingStartDate || ""]
  ];
  optionalHeaderPairs.forEach(([candidates, val]) => {
    if (val === undefined || val === "") return;
    const col = findHeaderCol_(map, candidates);
    if (col > 0) setCellFormulaSafe_(sheet, targetTab, targetRow, col, val);
  });

  try { updateSingleRowRecoveryAction(sheet, targetRow, targetTab); } catch (_e) {}
  let unifiedSynced = false;
  try { syncAllDataUnified(); unifiedSynced = true; } catch (_e) {}

  return {
    success: true,
    action: "addNewClient",
    targetTab,
    row: targetRow,
    teId,
    unifiedSynced,
    message: "Client added safely without overwriting ARRAYFORMULA columns"
  };
}

function handleApiRecordPayment_(ss, p) {
  const found = findClientRowAcrossTabs_(ss, p.teId, p.clientName, p.targetSheet);
  if (!found) {
    return { success: false, error: "Client not found for payment update: " + (p.teId || p.clientName) };
  }

  const { sheet, tabName, row } = found;
  const { map } = buildHeaderIndexMap_(sheet, 2);
  const amountPaid = Math.max(0, Number(p.amountPaid) || 0);
  const paymentDate = p.paymentDate || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
  const payType = String(p.paymentType || "Monthly Subscription");

  if (payType.toLowerCase().indexOf("setup") !== -1) {
    const setupPaidCol = findHeaderCol_(map, ["Setup Paid"]);
    if (setupPaidCol > 0 && !isFormulaProtectedCol_(tabName, setupPaidCol)) {
      const currentPaid = Number(sheet.getRange(row, setupPaidCol).getValue()) || 0;
      setCellFormulaSafe_(sheet, tabName, row, setupPaidCol, currentPaid + amountPaid);
    }
  } else {
    const paidCol = findHeaderCol_(map, ["Subscription Paid", "Paid Amount", "Last Paid", "Total Paid", "Amount Paid"]);
    if (paidCol > 0 && !isFormulaProtectedCol_(tabName, paidCol)) {
      const prevPaid = Number(sheet.getRange(row, paidCol).getValue()) || 0;
      setCellFormulaSafe_(sheet, tabName, row, paidCol, prevPaid + amountPaid);
    }
  }

  const payDateCol = findHeaderCol_(map, ["Last Payment Date", "Payment Date", "Paid Date"]);
  if (payDateCol > 0) setCellFormulaSafe_(sheet, tabName, row, payDateCol, paymentDate);

  const isPS = tabName.indexOf("Per Student") !== -1 || tabName.indexOf("Trial") !== -1;
  setCellFormulaSafe_(sheet, tabName, row, isPS ? 30 : 32, paymentDate); // Last Contact Date

  const notesCol = isPS ? 35 : 37; // Manager Notes
  const existingNote = String(sheet.getRange(row, notesCol).getValue() || '').trim();
  const receiptTag = "[" + paymentDate + "] " + (p.receiptNumber || "RCPT") + " ₹" + amountPaid + " (" + (p.paymentMode || "Transfer") + ")";
  const nextNote = existingNote ? (receiptTag + " | " + existingNote).slice(0, 450) : receiptTag;
  setCellFormulaSafe_(sheet, tabName, row, notesCol, nextNote);

  try { updateSingleRowRecoveryAction(sheet, row, tabName); } catch (_e) {}
  return {
    success: true,
    action: "recordPayment",
    targetTab: tabName,
    row,
    receiptNumber: p.receiptNumber || "",
    message: "Payment recorded and Recovery Action recalculated"
  };
}

function handleApiUpdateLifecycle_(ss, p) {
  const found = findClientRowAcrossTabs_(ss, p.teId, p.clientName, p.targetSheet);
  if (!found) {
    return { success: false, error: "Client not found for lifecycle update: " + (p.teId || p.clientName) };
  }

  const { sheet, tabName, row } = found;
  const teId = String(sheet.getRange(row, 1).getValue() || p.teId || '').trim();
  const statusStr = String(p.operationsStatus || p.status || '').trim();
  const norm = statusStr.toLowerCase();
  const isPS = tabName.indexOf("Per Student") !== -1 || tabName.indexOf("Trial") !== -1;
  const lifeCol = isPS ? 37 : 39;

  if (tabName === "Hold Client's" || tabName === "Removed Clients") {
    if (norm.indexOf("activate") !== -1 || norm === "active") {
      reactivateClientFromLifecycle(ss, sheet, row, teId);
      return { success: true, action: "updateLifecycleStatus", movedTo: "Active Origin Tab", teId };
    }
    return { success: true, action: "updateLifecycleStatus", targetTab: tabName, teId, message: "Client already in " + tabName };
  }

  if (norm.indexOf("deactivate") !== -1 || norm.indexOf("remov") !== -1 || norm.indexOf("close") !== -1) {
    setCellFormulaSafe_(sheet, tabName, row, lifeCol, "Deactivate");
    const rowValues = sheet.getRange(row, 1, 1, sheet.getLastColumn()).getValues()[0];
    moveClientToLifecycleTab(ss, sheet, row, rowValues, "Removed Clients", tabName);
    removeClientFromSupportSheet(teId);
    return { success: true, action: "updateLifecycleStatus", movedTo: "Removed Clients", teId };
  }

  if (norm.indexOf("hold") !== -1 || norm.indexOf("suspend") !== -1) {
    setCellFormulaSafe_(sheet, tabName, row, lifeCol, "Hold");
    const rowValues = sheet.getRange(row, 1, 1, sheet.getLastColumn()).getValues()[0];
    moveClientToLifecycleTab(ss, sheet, row, rowValues, "Hold Client's", tabName);
    removeClientFromSupportSheet(teId);
    return { success: true, action: "updateLifecycleStatus", movedTo: "Hold Client's", teId };
  }

  setCellFormulaSafe_(sheet, tabName, row, lifeCol, statusStr || "Active");
  try { updateSingleRowRecoveryAction(sheet, row, tabName); } catch (_e) {}
  return { success: true, action: "updateLifecycleStatus", targetTab: tabName, teId, operationsStatus: statusStr };
}

function handleApiSaveAddOnService_(ss, p) {
  const addonTabName = "Add-on & Web Services";
  let addonSheet = ss.getSheetByName(addonTabName);
  if (!addonSheet) {
    addonSheet = ss.insertSheet(addonTabName);
    addonSheet.getRange(1, 1, 1, V16_5_ADDON_HEADERS.length).setValues([V16_5_ADDON_HEADERS]);
    addonSheet.getRange(1, 1, 1, V16_5_ADDON_HEADERS.length).setFontWeight("bold");
  } else if (addonSheet.getLastRow() === 0) {
    addonSheet.getRange(1, 1, 1, V16_5_ADDON_HEADERS.length).setValues([V16_5_ADDON_HEADERS]);
  }

  const teId = String(p.teId || "").trim();
  const clientName = String(p.clientName || "").trim();
  const summaryBadge = String(p.activeAddonSummary || p.activeAddonServices || p.activeSummaryBadge || "No Active Add-ons").trim();

  const hasDetailedServiceFields =
    p.dltSmsPlanStatus !== undefined ||
    p.paymentGatewayMid !== undefined ||
    p.whatsappApiPlanNumber !== undefined ||
    p.websiteType !== undefined ||
    p.addonSoftwareModules !== undefined;

  if (p.action !== "updateAddonSummaryColumn" && hasDetailedServiceFields) {
    const rowValues = [
      teId,
      clientName,
      String(p.assignedSupport || ""),
      String(p.workflowStage || "1. Requirement Captured (Support)"),
      String(p.dltSmsPlanStatus || "Not Taken"),
      String(p.dltRenewalDate || ""),
      String(p.paymentGatewayMid || "Not Taken"),
      String(p.whatsappApiPlanNumber || "Not Taken"),
      String(p.whatsappRenewalDate || ""),
      String(p.websiteType || "None"),
      String(p.websitePages || "None"),
      Number(p.websitePrice) || 0,
      String(p.websitePurchaseDate || ""),
      String(p.domainName || ""),
      String(p.websiteUrl || ""),
      String(p.domainHostingRenewalDate || ""),
      String(p.addonSoftwareModules || "None"),
      summaryBadge,
      String(p.managerRemarks || "")
    ];

    let targetRow = -1;
    if (addonSheet.getLastRow() >= 2) {
      const existing = addonSheet.getRange(2, 1, addonSheet.getLastRow() - 1, 2).getValues();
      for (let i = 0; i < existing.length; i++) {
        const rTe = String(existing[i][0] || "").trim().toLowerCase();
        const rCl = String(existing[i][1] || "").trim().toLowerCase();
        if ((teId && rTe === teId.toLowerCase()) || (clientName && rCl === clientName.toLowerCase())) {
          targetRow = i + 2;
          break;
        }
      }
    }
    if (targetRow === -1) targetRow = Math.max(addonSheet.getLastRow() + 1, 2);
    addonSheet.getRange(targetRow, 1, 1, rowValues.length).setValues([rowValues]);
  }

  // Update "Active Add-on Services" summary column cleanly on main client tab
  const found = findClientRowAcrossTabs_(ss, teId, clientName, p.mainClientTab || p.targetSheet);
  let mainUpdated = false;
  if (found) {
    const { sheet, tabName, row } = found;
    const { map } = buildHeaderIndexMap_(sheet, 2);
    let summaryCol = findHeaderCol_(map, ["Active Add-on Services"]);
    if (summaryCol === -1) {
      summaryCol = Math.max(sheet.getLastColumn() + 1, tabName.indexOf("Per Student") !== -1 ? 39 : 42);
      sheet.getRange(2, summaryCol).setValue("Active Add-on Services");
    }
    if (!isFormulaProtectedCol_(tabName, summaryCol)) {
      setCellFormulaSafe_(sheet, tabName, row, summaryCol, summaryBadge);
      mainUpdated = true;
    }
  }

  return {
    success: true,
    action: "saveAddOnService",
    addonSheetTab: addonTabName,
    mainSummaryUpdated: mainUpdated,
    summaryBadge
  };
}

function handleApiSaveSystemBackup_(ss, p) {
  const TAB_NAME = "System Backups";
  let sheet = ss.getSheetByName(TAB_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(TAB_NAME);
    sheet.getRange(1, 1, 1, 8).setValues([[
      "Backup Timestamp (IST)",
      "Backup File",
      "Triggered By",
      "Users (Sanitized)",
      "Billing Records",
      "Receipts Count",
      "WorkLogs + Tickets",
      "Snapshot JSON (Sanitized)"
    ]]);
    sheet.getRange(1, 1, 1, 8).setFontWeight("bold").setBackground("#0f172a").setFontColor("#ffffff");
    sheet.setFrozenRows(1);
  }

  const counts = p.counts || {};
  const timestamp = String(p.timestampIst || Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss"));
  const rawJson = typeof p.snapshotJson === "string" ? p.snapshotJson : JSON.stringify(p.snapshot || {});
  const safeCellJson = rawJson.length > 48000 ? rawJson.slice(0, 48000) + "...[TRUNCATED]" : rawJson;

  sheet.appendRow([
    timestamp,
    String(p.filename || "tedos-backup.json"),
    String(p.triggeredBy || "Daily 10:00 AM IST Scheduler"),
    Number(counts.users || 0),
    Number(counts.billingRecords || 0),
    Number(counts.receipts || 0),
    Number(counts.worklogs || 0) + Number(counts.tickets || 0),
    safeCellJson
  ]);

  const lastRow = sheet.getLastRow();
  if (lastRow > 61) {
    sheet.deleteRows(2, lastRow - 61);
  }

  return {
    success: true,
    action: "saveSystemBackup",
    tabName: TAB_NAME,
    savedAt: timestamp,
    storedSnapshots: Math.max(1, sheet.getLastRow() - 1)
  };
}
