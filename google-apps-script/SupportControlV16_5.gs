/*
 * TECHNO EVIDENT - ULTIMATE SUPPORT CONTROL (MASTER SCRIPT V16.5 - UNIFIED + TEDOS API)
 * Clean, Syntax-Safe & Formula-Safe
 * - Preserves 100% of V16.4 Menus, Triggers, Live Edit Policy Checks, Follow-Up Sync & WhatsApp Summary
 * - Protects Support Clients formula columns T (20), V (22), W (23)
 * - Full V16.5 Web App Endpoints for TEDOS Support Portal (Tickets, Work Logs, Interactions, Shifts, Add-On Summary)
 */

const CLIENT_SHEET_ID = "1wAMf2iHhJTed1mQgcgx-ZjmVmqV2WyW5qZwg7KYbd4g";
const SUPPORT_SHEET_ID = "1Tou-ZJPqBShjrAx1jFhyfKlu7FXElbhkZo_9TrTNH94";

/* 1. CUSTOM MENU */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('🔄 TE Support System')
    .addItem('⚡ پینڈنگ لاگز سنک کریں (Sync Pending Logs)', 'syncPendingWorkLogs')
    .addItem('📋 فالو اپ ٹریکر سنک کریں (Sync Follow-up Tracker)', 'syncFollowupTracker')
    .addSeparator()
    .addItem('📱 واٹس ایپ تفصیلی سمری بنائیں', 'generateWhatsAppSummary')
    .addSeparator()
    .addItem('⚙️ آٹو ٹرگرز سیٹ اپ کریں (Run Once)', 'setupDailyAutoSync')
    .addToUi();
}

/* COMPATIBILITY WRAPPER */
function syncAllToMasterSheets() {
  syncPendingWorkLogs();
  syncFollowupTracker();
}

/* 2. TRIGGER SETUP */
function setupDailyAutoSync() {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(t => ScriptApp.deleteTrigger(t));

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ScriptApp.newTrigger("processEdit").forSpreadsheet(ss).onEdit().create();
  ScriptApp.newTrigger("syncFollowupTracker").timeBased().everyDays(1).atHour(22).create();

  try {
    SpreadsheetApp.getUi().alert("✅ الٹیمیٹ سپورٹ سسٹم کے تمام آٹو ٹرگرز کامیابی سے سیٹ ہو گئے ہیں!");
  } catch (e) {
    Logger.log("Triggers set successfully.");
  }
}

/* 3. LIVE EDIT HANDLER (Daily Work Log) */
function processEdit(e) {
  if (!e || !e.source || !e.range) return;
  const sheet = e.source.getActiveSheet();
  if (sheet.getName() !== "Daily Work Log") return;

  const range = e.range;
  const row = range.getRow();
  const col = range.getColumn();
  if (row < 3) return;

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const now = new Date();
    const liveTime = Utilities.formatDate(now, "Asia/Kolkata", "HH:mm:ss");
    const headers = getHeaderMap(sheet, 2);

    const colDate    = headers["Date"] || 1;
    const colTeId    = headers["TE ID (Mapping Key)"] || 4;
    const colSummary = headers["Summary"] || 8;
    const colProof   = headers["Proof Link"] || 9;
    const colStart   = headers["Start Time"] || 10;
    const colEnd     = headers["End Time"] || 11;
    const colSync    = headers["Sync Status"] || 14;
    const colMgrRem  = headers["Manager Remark"] || 17;

    if (col === colDate) {
      const startCell = sheet.getRange(row, colStart);
      if (!startCell.getValue()) startCell.setValue(liveTime);
      sheet.getRange(row, colSync).setValue("Pending");
    }

    if (col === colTeId) {
      autoFillClientName(sheet, row, headers);
    }

    if (col === colSummary || col === colProof) {
      const endCell = sheet.getRange(row, colEnd);
      if (!endCell.getValue()) endCell.setValue(liveTime);
      checkSyncPolicy(sheet, row, headers);
    }

    if (col === colMgrRem) {
      const managerRemark = sheet.getRange(row, colMgrRem).getValue();
      if (managerRemark !== "") triggerSync(sheet, row, headers);
    }
  } catch (error) {
    Logger.log("processEdit error: " + error.message);
  } finally {
    lock.releaseLock();
  }
}

function getHeaderMap(sheet, headerRow) {
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const hdrs = sheet.getRange(headerRow, 1, 1, lastCol).getValues()[0];
  const map = {};
  hdrs.forEach((h, i) => {
    const clean = String(h || '').replace(/\s+/g, ' ').trim();
    if (clean) map[clean] = i + 1;
  });
  return map;
}

/* 4. POLICY CHECK & AUTO-FILL */
function checkSyncPolicy(sheet, row, headers) {
  if (!sheet) sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Daily Work Log");
  if (!headers) headers = getHeaderMap(sheet, 2);

  const colProof  = headers["Proof Link"] || 9;
  const colStart  = headers["Start Time"] || 10;
  const colEnd    = headers["End Time"] || 11;
  const colSync   = headers["Sync Status"] || 14;
  const colMgrRem = headers["Manager Remark"] || 17;
  const colCooRem = headers["COO Remark"] || 18;

  const proofLink      = String(sheet.getRange(row, colProof).getValue()).trim();
  const syncStatusCell = sheet.getRange(row, colSync);
  const managerRemark  = String(sheet.getRange(row, colMgrRem).getValue()).trim();
  const cooRemark      = String(sheet.getRange(row, colCooRem).getValue()).trim();

  sheet.getRange(row, colProof).setBackground(null);

  if (managerRemark !== "" || cooRemark !== "") {
    triggerSync(sheet, row, headers);
    return;
  }

  const isLink = proofLink.startsWith("http://") || proofLink.startsWith("https://");
  if (isLink) {
    const colLetter = columnToLetter(colProof);
    const allLinks = sheet.getRange(colLetter + "3:" + colLetter + sheet.getLastRow()).getValues();
    let duplicateCount = 0;
    for (let i = 0; i < allLinks.length; i++) {
      if (String(allLinks[i][0]).trim() === proofLink) duplicateCount++;
    }
    if (duplicateCount > 1) {
      sheet.getRange(row, colProof).setBackground("#FADBD8");
      sheet.getRange(row, colCooRem).setValue("⚠️ Duplicate Proof Link");
      syncStatusCell.setValue("Pending Manager Approval ⏳");
      return;
    }
  }

  const startTime = sheet.getRange(row, colStart).getValue();
  const endTime   = sheet.getRange(row, colEnd).getValue();
  let durationMins = 0;
  if (startTime instanceof Date && endTime instanceof Date) {
    durationMins = Math.floor(Math.abs(endTime - startTime) / 60000);
  }

  if (proofLink === "") {
    syncStatusCell.setValue("Proof/Reason Missing ❌");
    return;
  }

  if (durationMins > 5 && !isLink) {
    syncStatusCell.setValue("Pending Manager Approval (>5m without link) ⏳");
    return;
  }

  triggerSync(sheet, row, headers);
}

function triggerSync(sheet, row, headers) {
  if (!headers) headers = getHeaderMap(sheet, 2);
  const colSync = headers["Sync Status"] || 14;
  sheet.getRange(row, colSync).setValue("Syncing...");
  SpreadsheetApp.flush();
  syncToSupportClients(sheet, row, headers);
  sheet.getRange(row, colSync).setValue("Synced");
}

function autoFillClientName(sheet, row, headers) {
  const colTeId = headers["TE ID (Mapping Key)"] || 4;
  const colName = headers["Client Name"] || 5;
  const teId = String(sheet.getRange(row, colTeId).getValue()).trim();
  if (!teId) return;

  let clientName = "Not Found";
  const localSS = SpreadsheetApp.getActiveSpreadsheet();
  const supSheet = localSS.getSheetByName("Support Clients");
  if (supSheet) {
    const found = supSheet.getRange("A:A").createTextFinder(teId).matchEntireCell(true).findNext();
    if (found) clientName = supSheet.getRange(found.getRow(), 2).getValue();
  }

  if (clientName === "Not Found") {
    const cs = SpreadsheetApp.openById(CLIENT_SHEET_ID);
    ["Plan Based Client's", "Per Student Client's", "Trial Clients"].forEach(tabName => {
      if (clientName !== "Not Found") return;
      const tab = cs.getSheetByName(tabName);
      if (tab) {
        const found = tab.getRange("A:A").createTextFinder(teId).matchEntireCell(true).findNext();
        if (found) clientName = tab.getRange(found.getRow(), 2).getValue();
      }
    });
  }

  sheet.getRange(row, colName).setValue(clientName);
}

/* 5. SYNC TO SUPPORT CLIENTS */
function syncToSupportClients(sheet, row, headers) {
  if (!headers) headers = getHeaderMap(sheet, 2);

  const teId         = String(sheet.getRange(row, headers["TE ID (Mapping Key)"] || 4).getValue()).trim();
  const newDate      = sheet.getRange(row, headers["Date"] || 1).getValue();
  const status       = sheet.getRange(row, headers["Status"] || 7).getValue();
  const summary      = sheet.getRange(row, headers["Summary"] || 8).getValue();
  const clientRemark = sheet.getRange(row, headers["Remarks Client"] || 13).getValue();
  const nextFollowUp = sheet.getRange(row, headers["Next Follow-up Date"] || 15).getValue();

  if (!teId) return;

  const localSS = SpreadsheetApp.getActiveSpreadsheet();
  const supportClientsSheet = localSS.getSheetByName("Support Clients");
  if (!supportClientsSheet) return;

  const foundLocal = supportClientsSheet.getRange("A:A").createTextFinder(teId).matchEntireCell(true).findNext();
  if (!foundLocal) return;

  const targetRow = foundLocal.getRow();

  if (newDate) {
    const oldDate = supportClientsSheet.getRange(targetRow, 15).getValue();
    if (oldDate) {
      supportClientsSheet.getRange(targetRow, 18).setValue(oldDate);
    }
    supportClientsSheet.getRange(targetRow, 15).setValue(newDate);
  }

  if (status) {
    supportClientsSheet.getRange(targetRow, 12).setValue(status);
    supportClientsSheet.getRange(targetRow, 16).setValue(status);
  }
  if (nextFollowUp) supportClientsSheet.getRange(targetRow, 17).setValue(nextFollowUp);
  if (summary)      supportClientsSheet.getRange(targetRow, 19).setValue(summary);
  if (clientRemark) supportClientsSheet.getRange(targetRow, 14).setValue(clientRemark);

  if (summary) {
    const summaryText = String(summary).trim().toLowerCase();
    let softwareUsage = "";

    if (summaryText.match(/(using|working|practice|sikhaya|adding|entries|regular|chal raha|seekh)/)) {
      softwareUsage = "Regular User";
    } else if (summaryText.match(/(not using|band|close|refund|issue|error|masla|time nahi|busy|operator nahi|chutti)/)) {
      softwareUsage = "Not Using";
    } else if (summaryText.match(/(training|session|seekhna|guide)/)) {
      softwareUsage = "Need Training";
    }

    if (softwareUsage !== "") {
      supportClientsSheet.getRange(targetRow, 13).setValue(softwareUsage);
    }
  }
}

/* 6. SYNC PENDING WORK LOGS & FOLLOW-UP TRACKER */
function syncPendingWorkLogs() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Daily Work Log");
  if (!sheet || sheet.getLastRow() < 3) return;

  const headers = getHeaderMap(sheet, 2);
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  const data = sheet.getRange(3, 1, lastRow - 2, lastCol).getValues();

  const idxSync   = (headers["Sync Status"] || 14) - 1;
  const idxSum    = (headers["Summary"] || 8) - 1;
  const idxProof  = (headers["Proof Link"] || 9) - 1;
  const idxMgrRem = (headers["Manager Remark"] || 17) - 1;

  let syncCount = 0, missingCount = 0, errorCount = 0;

  for (let i = 0; i < data.length; i++) {
    const rowNum = i + 3;
    const syncStatus    = String(data[i][idxSync] || "").trim();
    const summary       = String(data[i][idxSum] || "").trim();
    const proofLink     = String(data[i][idxProof] || "").trim();
    const managerRemark = String(data[i][idxMgrRem] || "").trim();

    if (syncStatus === "Pending" || syncStatus.includes("Missing") || syncStatus === "" || syncStatus.includes("Error") || syncStatus.includes("Pending Manager")) {
      if (managerRemark !== "" || (summary !== "" && proofLink !== "")) {
        try {
          triggerSync(sheet, rowNum, headers);
          syncCount++;
        } catch (e) {
          sheet.getRange(rowNum, idxSync + 1).setValue("Error: " + e.message);
          errorCount++;
        }
      } else if (summary !== "" && proofLink === "") {
        missingCount++;
      }
    }
  }

  SpreadsheetApp.flush();
  try {
    SpreadsheetApp.getUi().alert("✅ عمل مکمل!\n🔄 سنک ہوئے: " + syncCount + "\n⚠️ زیر التوا: " + missingCount + "\n❌ ایرر: " + errorCount);
  } catch (e) {
    Logger.log("Synced: " + syncCount + ", Missing: " + missingCount + ", Errors: " + errorCount);
  }
}

function syncFollowupTracker() {
  const supportSS = SpreadsheetApp.openById(SUPPORT_SHEET_ID);
  const clientSS = SpreadsheetApp.openById(CLIENT_SHEET_ID);

  const supportSheet = supportSS.getSheetByName("Daily Work Log");
  const trackerSheet = clientSS.getSheetByName("Follow-up Tracker");
  if (!supportSheet || !trackerSheet) return;

  const supportLastRow = supportSheet.getLastRow();
  if (supportLastRow < 3) return;

  const headers = getHeaderMap(supportSheet, 2);
  const supportData = supportSheet.getRange(3, 1, supportLastRow - 2, supportSheet.getLastColumn()).getValues();

  const trackerLastRow = trackerSheet.getLastRow();
  if (trackerLastRow >= 3) {
    trackerSheet.getRange(3, 1, trackerLastRow - 2, 11).clearContent();
  }

  const idxDate    = (headers["Date"] || 1) - 1;
  const idxSupport = (headers["Support Name"] || 2) - 1;
  const idxTeId    = (headers["TE ID (Mapping Key)"] || 4) - 1;
  const idxClient  = (headers["Client Name"] || 5) - 1;
  const idxStatus  = (headers["Status"] || 7) - 1;
  const idxNextFup = (headers["Next Follow-up Date"] || 15) - 1;
  const idxRemarks = (headers["Remarks Client"] || 13) - 1;

  const output = [];
  const today = new Date();
  const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  supportData.forEach(row => {
    const teId = row[idxTeId];
    if (!teId) return;

    const lastContact     = row[idxDate];
    const assignedSupport = row[idxSupport];
    const institution     = row[idxClient];
    const currentStatus   = row[idxStatus];
    const nextFollowup    = row[idxNextFup];
    const remarks         = row[idxRemarks] || "";

    let daysPending = "";
    let lastContactDate = null;
    if (lastContact instanceof Date && !isNaN(lastContact.getTime())) {
      lastContactDate = lastContact;
    } else if (typeof lastContact === 'string' && lastContact.trim() !== '') {
      const p = new Date(lastContact.trim());
      if (!isNaN(p.getTime())) lastContactDate = p;
    }
    if (lastContactDate) {
      daysPending = Math.max(0, Math.floor((today - lastContactDate) / 86400000));
    }

    let clientHealth = "";
    if (daysPending !== "") {
      if (daysPending <= 15)      clientHealth = "Active";
      else if (daysPending <= 25) clientHealth = "Watchlist";
      else if (daysPending <= 40) clientHealth = "Risky";
      else if (daysPending <= 50) clientHealth = "Critical";
      else                        clientHealth = "ICU";
    }

    let followupStatus = "No Follow-up Scheduled";
    let followupDate = null;
    if (nextFollowup instanceof Date && !isNaN(nextFollowup.getTime())) {
      followupDate = nextFollowup;
    } else if (typeof nextFollowup === 'string' && nextFollowup.trim() !== '' && nextFollowup.trim() !== '-') {
      const parsed = new Date(nextFollowup.trim());
      if (!isNaN(parsed.getTime())) followupDate = parsed;
    }

    if (followupDate) {
      const followupOnly = new Date(followupDate.getFullYear(), followupDate.getMonth(), followupDate.getDate());
      const diff = Math.floor((followupOnly - todayOnly) / 86400000);
      if (diff === 0)    followupStatus = "Due Today";
      else if (diff > 0) followupStatus = "Upcoming";
      else               followupStatus = "Overdue";
    }

    output.push([teId, institution, assignedSupport, lastContact, nextFollowup, daysPending, followupStatus, currentStatus, clientHealth, "", remarks]);
  });

  if (output.length > 0) {
    trackerSheet.getRange(3, 1, output.length, 11).setValues(output);
  }
}

/* 7. WHATSAPP PRODUCTIVITY SUMMARY */
function generateWhatsAppSummary() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const workLogSheet = ss.getSheetByName('Daily Work Log');
  const ui = SpreadsheetApp.getUi();

  if (!workLogSheet) {
    ui.alert("ایرر: 'Daily Work Log' شیٹ نہیں ملی!");
    return;
  }

  const today = new Date();
  const defaultDateStr = Utilities.formatDate(today, "Asia/Kolkata", "yyyy-MM-dd");
  const datePrompt = ui.prompt('واٹس ایپ سمری (تاریخ کا انتخاب)', 'رپورٹ کی تاریخ درج کریں (فارمیٹ: YYYY-MM-DD):', ui.ButtonSet.OK_CANCEL);
  if (datePrompt.getSelectedButton() !== ui.Button.OK) return;
  const selectedDateStr = datePrompt.getResponseText().trim() || defaultDateStr;

  const daysUrdu = ["اتوار", "پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ"];
  const monthsUrdu = ["جنوری", "فروری", "مارچ", "اپریل", "مئی", "جون", "جولائی", "اگست", "ستمبر", "اکتوبر", "نومبر", "دسمبر"];

  const parts = selectedDateStr.split(/[-/.]/);
  let targetDateObj = (parts.length === 3 && parts[0].length === 4)
    ? new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10))
    : new Date(selectedDateStr);

  if (isNaN(targetDateObj.getTime())) {
    ui.alert("غلط تاریخ! براہ کرم درست تاریخ درج کریں (مثال: " + defaultDateStr + ")");
    return;
  }

  const dateFormattedUrdu = targetDateObj.getDate() + " " + monthsUrdu[targetDateObj.getMonth()] + " " + targetDateObj.getFullYear() + " بروز " + daysUrdu[targetDateObj.getDay()];
  const lastRow = workLogSheet.getLastRow();
  if (lastRow < 3) return;

  const headers = getHeaderMap(workLogSheet, 2);
  const data = workLogSheet.getRange(3, 1, lastRow - 2, workLogSheet.getLastColumn()).getValues();

  const idxDate    = (headers["Date"] || 1) - 1;
  const idxSupport = (headers["Support Name"] || 2) - 1;
  const idxCat     = (headers["Issue Category"] || 3) - 1;
  const idxClient  = (headers["Client Name"] || 5) - 1;
  const idxType    = (headers["Work Type"] || 6) - 1;
  const idxStatus  = (headers["Status"] || 7) - 1;
  const idxSum     = (headers["Summary"] || 8) - 1;
  const idxProof   = (headers["Proof Link"] || 9) - 1;
  const idxDur     = (headers["Duration"] || 12) - 1;

  let totalLogs = 0, connectedCount = 0, checkedWorkCount = 0, completedCount = 0;
  const uniqueClientsMap = {}, notAnsweringList = [], categoryTasksMap = {};
  const teamMembers = ["Farman", "Haneef", "Sumayya", "Umar Farooq", "MMFi"];
  const memberDurationMins = { "Farman": 0, "Haneef": 0, "Sumayya": 0, "Umar Farooq": 0, "MMFi": 0 };
  const memberMissingLinks = { "Farman": 0, "Haneef": 0, "Sumayya": 0, "Umar Farooq": 0, "MMFi": 0 };

  function parseMinutes(val) {
    if (!val) return 0;
    if (val instanceof Date) return val.getHours() * 60 + val.getMinutes();
    if (typeof val === 'number') return Math.round(val * 24 * 60);
    if (typeof val === 'string') {
      const match = val.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
      if (match) return parseInt(match[1] || 0, 10) * 60 + parseInt(match[2] || 0, 10);
      const t = val.split(":");
      if (t.length >= 2) return parseInt(t[0], 10) * 60 + parseInt(t[1], 10);
    }
    return 0;
  }

  function formatMinsToUrdu(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h > 0 && m > 0) return h + " گھنٹے " + (m < 10 ? "0" + m : m) + " منٹ";
    if (h > 0) return h + " گھنٹے";
    return m + " منٹ";
  }

  for (let i = 0; i < data.length; i++) {
    const rowDate = data[i][idxDate];
    if (!rowDate) continue;

    const rowDateStr = (rowDate instanceof Date)
      ? Utilities.formatDate(rowDate, "Asia/Kolkata", "yyyy-MM-dd")
      : String(rowDate).trim().substring(0, 10);

    if (rowDateStr !== selectedDateStr) continue;
    totalLogs++;

    const supportName = String(data[i][idxSupport] || "نامعلوم").trim();
    const issueCat    = String(data[i][idxCat] || "General").trim();
    const clientName  = String(data[i][idxClient] || "نامعلوم ادارہ").trim();
    const workType    = String(data[i][idxType] || "Support").trim();
    const status      = String(data[i][idxStatus] || "").trim().toLowerCase();
    const summary     = String(data[i][idxSum] || "").trim();
    const proofLink   = String(data[i][idxProof] || "").trim();
    const durationVal = data[i][idxDur];

    if (clientName && clientName !== "نامعلوم ادارہ") uniqueClientsMap[clientName] = true;

    if (status.includes("not answering") || status.includes("switch off") || status.includes("busy") || status.includes("declined")) {
      notAnsweringList.push({ client: clientName, support: supportName, type: workType });
    } else if (status.includes("checked") || status.includes("review")) {
      checkedWorkCount++;
    } else if (status.includes("competed") || status.includes("completed")) {
      completedCount++;
    } else {
      connectedCount++;
    }

    if (!categoryTasksMap[issueCat]) categoryTasksMap[issueCat] = [];
    categoryTasksMap[issueCat].push(summary ? clientName + " (" + summary.substring(0, 45) + (summary.length > 45 ? "..." : "") + ")" : clientName);

    const rowMins = parseMinutes(durationVal);
    let matchedMember = null;
    for (let m = 0; m < teamMembers.length; m++) {
      if (supportName.toLowerCase().indexOf(teamMembers[m].toLowerCase()) !== -1) {
        matchedMember = teamMembers[m];
        break;
      }
    }
    if (matchedMember) memberDurationMins[matchedMember] += rowMins;

    const hasValidLink = proofLink.startsWith("http://") || proofLink.startsWith("https://");
    if (!hasValidLink && matchedMember) memberMissingLinks[matchedMember]++;
  }

  if (totalLogs === 0) {
    ui.alert("⚠️ تاریخ " + selectedDateStr + " کا کوئی ورک لاگ درج نہیں ملا۔");
    return;
  }

  const currentTime = Utilities.formatDate(new Date(), "Asia/Kolkata", "hh:mm a");
  let msg = "السلام علیکم ورحمتہ اللہ وبرکاتہ\n📊 *روزانہ سپورٹ پروڈکٹیوٹی رپورٹ*\n📅 *بتاریخ:* " + dateFormattedUrdu + " | بوقت: *" + currentTime + "*\n━━━━━━━━━━━━━━━━━━━━\n\n";
  msg += "1️⃣ *آج کا ورک اور رابطہ خلاصہ:*\n▪️ کل ورک لاگ انٹریز: *" + totalLogs + "*\n▪️ کل رابطہ کردہ ادارے: *" + Object.keys(uniqueClientsMap).length + "*\n▪️ کامیاب رابطہ: *" + connectedCount + "*\n▪️ کال نہیں اٹھائی: *" + notAnsweringList.length + "*\n\n";

  msg += "2️⃣ *کن کلائنٹس نے کال نہیں اٹھائی؟ (" + notAnsweringList.length + "):*\n";
  if (notAnsweringList.length === 0) msg += "• الحمد للہ، آج تمام کالز کا جواب ملا۔\n";
  else notAnsweringList.forEach((n, idx) => msg += (idx + 1) + ". *" + n.client + "* — (" + n.type + " از " + n.support + ")\n");
  msg += "\n";

  msg += "3️⃣ *ڈیوٹی اوقات (7 گھنٹے ہدف):*\n";
  teamMembers.forEach(mName => {
    const mins = memberDurationMins[mName];
    if (mins >= 420) msg += "▫️ *" + mName + ":* " + formatMinsToUrdu(mins) + " | ✅ *ہدف مکمل*\n";
    else if (mins === 0) msg += "▫️ *" + mName + ":* 0 گھنٹے | ❌ *کوئی لاگ نہیں*\n";
    else msg += "▫️ *" + mName + ":* " + formatMinsToUrdu(mins) + " | ❌ *" + formatMinsToUrdu(420 - mins) + " کی کمی*\n";
  });

  const htmlOutput = HtmlService.createHtmlOutput(
    '<div style="font-family:sans-serif; text-align:right;" dir="rtl">' +
    '<textarea id="msgBox" style="width:100%; height:320px; font-size:13px; padding:10px;" dir="rtl">' + msg + '</textarea><br><br>' +
    '<button style="background:#0f9d58; color:#fff; border:none; padding:12px; width:100%; font-size:16px; border-radius:6px; cursor:pointer;" onclick="copySummary()">📋 واٹس ایپ میسج کاپی کریں</button>' +
    '</div>' +
    '<script>function copySummary(){ var b=document.getElementById("msgBox"); b.select(); document.execCommand("copy"); alert("✅ کاپی ہو گیا!"); }</script>'
  ).setWidth(520).setHeight(450);

  ui.showModalDialog(htmlOutput, '📱 واٹس ایپ تفصیلی سمری');
}

/* 8. WEB APP API (doGet & doPost — V16.4 + V16.5 TEDOS EXTENSIONS) */
function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'getClients';
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  if (action === 'getClients') {
    const sheet = ss.getSheetByName("Support Clients") || ss.getSheets()[0];
    const values = sheet.getDataRange().getValues();
    const clients = [];

    for (let i = 2; i < values.length; i++) {
      const row = values[i];
      if (!row[0] && !row[1]) continue;

      clients.push({
        teId:            String(row[0] || '').trim(),
        name:            String(row[1] || '').trim(),
        clientName:      String(row[2] || '').trim(),
        clientContact:   String(row[3] || '').trim(),
        operatorContact: String(row[4] || '').trim(),
        assignedSupport: String(row[5] || '').trim(),
        department:      String(row[6] || '').trim(),
        plan:            String(row[7] || '').trim(),
        relationshipValue: row[8] || 0,
        studentCount:    row[9] || 0,
        softwareUrl:     String(row[10] || '').trim(),
        status:          String(row[11] || 'Connected').trim(),
        softwareUsage:   String(row[12] || '').trim(),
        lastCallDate:    row[14] || '',
        nextFollowUpDate: row[16] || '',
        lastWorkSummary: String(row[18] || '').trim(),
        satisfaction:    String(row[20] || '').trim(),
        managerNotes:    String(row[23] || '').trim()
      });
    }

    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      version: "V16.5",
      count: clients.length,
      clients: clients
    })).setMimeType(ContentService.MimeType.JSON);
  }

  return ContentService.createTextOutput(JSON.stringify({ status: "Online", version: "V16.5", service: "TEDOS Ultimate Support Gateway Live" }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(12000);
    const raw = e && e.postData ? e.postData.contents : "{}";
    const data = JSON.parse(raw);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const action = String(data.action || (e && e.parameter && e.parameter.action) || "addWorkLog").trim();

    // Ticket Raise -> "Ticket Rase" / "Form responses 1"
    if (action === "raiseTicket" || action === "syncTicketResponse1" || data.targetSheet === "Ticket Rase" || data.targetSheet === "Form responses 1") {
      return jsonSupportResponse_(handleSupportRaiseTicket_(ss, data));
    }

    // Shift Logs -> "Shift_Logs"
    if (action === "syncShift") {
      return jsonSupportResponse_(handleSupportSyncShift_(ss, data));
    }

    // Update Proof Link on Daily Work Log
    if (action === "updateWorkLogProof" && data.id) {
      return jsonSupportResponse_(handleSupportUpdateProof_(ss, data));
    }

    // Formula-safe Onboarding onto "Support Clients" (skips T=20, V=22, W=23)
    if (action === "onboardClient" || action === "addNewClient") {
      return jsonSupportResponse_(handleSupportOnboardClient_(ss, data));
    }

    // Lifecycle update (Hold / Deactivate removes from Support Clients cleanly)
    if (action === "updateLifecycle" || action === "updateLifecycleStatus") {
      return jsonSupportResponse_(handleSupportLifecycle_(ss, data));
    }

    // Add-on Summary Column on Support Clients (past Col 24)
    if (action === "updateAddonSummaryColumn" || action === "saveAddOnService") {
      return jsonSupportResponse_(handleSupportAddonSummary_(ss, data));
    }

    // Default V16.4: Append to "Daily Work Log" (supports addWorkLog & addInteraction)
    const sheet = ss.getSheetByName("Daily Work Log") || ss.getSheets()[0];
    const headers = getHeaderMap(sheet, 2);

    const lastCol = Math.max(sheet.getLastColumn(), 19);
    const newRow = new Array(lastCol).fill("");

    newRow[(headers["Date"] || 1) - 1]                   = data.date || Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd");
    newRow[(headers["Support Name"] || 2) - 1]           = data.supportName || data.executiveName || "Executive";
    newRow[(headers["Issue Category"] || 3) - 1]         = data.issueCategory || data.workType || "Technical Support";
    newRow[(headers["TE ID (Mapping Key)"] || 4) - 1]    = data.teId || "";
    newRow[(headers["Client Name"] || 5) - 1]            = data.clientName || "";
    newRow[(headers["Work Type"] || 6) - 1]              = data.workType || "Support";
    newRow[(headers["Status"] || 7) - 1]                 = data.status || "Connected";
    newRow[(headers["Summary"] || 8) - 1]                = data.summary || "";
    newRow[(headers["Proof Link"] || 9) - 1]             = data.proofLink || "";
    newRow[(headers["Start Time"] || 10) - 1]            = data.startTime || Utilities.formatDate(new Date(), "Asia/Kolkata", "HH:mm:ss");
    newRow[(headers["End Time"] || 11) - 1]              = data.endTime || "";
    newRow[(headers["Duration"] || 12) - 1]              = data.duration || "PT00H15M00.000S";
    newRow[(headers["Remarks Client"] || 13) - 1]        = data.remarksClient || "";
    newRow[(headers["Sync Status"] || 14) - 1]           = "Synced";
    newRow[(headers["Next Follow-up Date"] || 15) - 1]   = data.nextFollowUpDate || "";
    newRow[(headers["⚠️ Action Required"] || headers["Action Required"] || 16) - 1] = "✅ Clear";
    newRow[(headers["Manager Remark"] || 17) - 1]        = data.managerRemark || "";
    newRow[(headers["COO Remark"] || 18) - 1]            = data.cooRemark || "";
    newRow[(headers["Note"] || headers["Note Support Exicative"] || 19) - 1] = data.note || "";

    sheet.appendRow(newRow);

    if (data.teId) {
      updateSupportClientsFromAPI(ss, data);
    }

    return jsonSupportResponse_({
      success: true,
      message: "Logged successfully to Daily Work Log"
    });
  } catch (err) {
    return jsonSupportResponse_({
      success: false,
      error: err.message
    });
  } finally {
    try { lock.releaseLock(); } catch (_e) {}
  }
}

function jsonSupportResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function updateSupportClientsFromAPI(ss, data) {
  const clientSheet = ss.getSheetByName("Support Clients");
  if (!clientSheet) return;

  const finder = clientSheet.getRange("A:A").createTextFinder(String(data.teId).trim()).matchEntireCell(true).findNext();
  if (finder) {
    const r = finder.getRow();
    if (data.date) {
      const oldDate = clientSheet.getRange(r, 15).getValue();
      if (oldDate) clientSheet.getRange(r, 18).setValue(oldDate);
      clientSheet.getRange(r, 15).setValue(data.date);
    }
    if (data.status) {
      clientSheet.getRange(r, 12).setValue(data.status);
      clientSheet.getRange(r, 16).setValue(data.status);
    }
    if (data.nextFollowUpDate) clientSheet.getRange(r, 17).setValue(data.nextFollowUpDate);
    if (data.summary)          clientSheet.getRange(r, 19).setValue(data.summary);
    if (data.softwareUsage)    clientSheet.getRange(r, 13).setValue(data.softwareUsage);
  }
}

function handleSupportRaiseTicket_(ss, d) {
  const sheetName = d.targetSheet === "Ticket Rase"
    ? (ss.getSheetByName("Ticket Rase") ? "Ticket Rase" : "Form responses 1")
    : "Form responses 1";
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow([
      "Timestamp", "Ticket ID", "Client Name", "Client TE ID", "Issue Category",
      "Issue Description", "Priority", "Status", "Raised By", "Assigned To",
      "Attachment / Proof Link", "Resolution Summary", "Updated Date", "Ultimate Response 1"
    ]);
  }
  const ticketId = String(d.id || d.ticketId || "TKT-" + Date.now()).trim();
  sheet.appendRow([
    new Date(), ticketId, d.clientName || "", d.teId || "", d.issueCategory || "",
    d.issueDescription || d.summary || "", d.priority || "High", d.status || "In Progress",
    d.raisedFrom || d.raisedBy || "Support Team", d.assignedExecutive || d.raisedTo || "COO",
    d.attachmentUrl || d.proofLink || "", d.resolutionSummary || "",
    d.date || Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd"),
    d.ultimateResponse1 || ("[TICKET " + ticketId + "] " + (d.clientName || ""))
  ]);
  return { success: true, ticketId, sheet: sheetName };
}

function handleSupportSyncShift_(ss, d) {
  let shiftSheet = ss.getSheetByName("Shift_Logs");
  if (!shiftSheet) {
    shiftSheet = ss.insertSheet("Shift_Logs");
    shiftSheet.appendRow(["Shift ID", "Employee ID", "Executive", "Date", "Start Time", "End Time", "Break Mins", "Status", "Notes"]);
  }
  shiftSheet.appendRow([
    d.id || "SHF-" + Date.now(), d.employeeId || "", d.executiveName || "", d.date || "",
    d.shiftStartTime || "", d.shiftEndTime || "", Number(d.breakMinutes) || 0,
    d.status || "Active", d.notes || ""
  ]);
  return { success: true, message: "Shift logged to Shift_Logs" };
}

function handleSupportUpdateProof_(ss, d) {
  const sheet = ss.getSheetByName("Daily Work Log");
  if (!sheet || sheet.getLastRow() < 3) return { success: false, error: "Daily Work Log empty" };
  const headers = getHeaderMap(sheet, 2);
  const colTe = headers["TE ID (Mapping Key)"] || 4;
  const colProof = headers["Proof Link"] || 9;
  const colMgr = headers["Manager Remark"] || 17;
  const vals = sheet.getRange(3, 1, sheet.getLastRow() - 2, Math.max(colTe, colProof)).getValues();
  for (let i = vals.length - 1; i >= 0; i--) {
    if (String(vals[i][colTe - 1] || "").trim() === String(d.teId || d.id).trim()) {
      const r = i + 3;
      if (d.proofLink) sheet.getRange(r, colProof).setValue(d.proofLink);
      if (d.managerRemark) sheet.getRange(r, colMgr).setValue(d.managerRemark);
      checkSyncPolicy(sheet, r, headers);
      return { success: true, row: r, message: "Proof link updated & policy checked" };
    }
  }
  return { success: false, error: "Work log row not found" };
}

function handleSupportOnboardClient_(ss, d) {
  const sheet = ss.getSheetByName("Support Clients");
  if (!sheet) return { success: false, error: "Support Clients sheet missing" };
  const teId = String(d.teId || "").trim();
  if (!teId) return { success: false, error: "teId required" };

  let targetRow = Math.max(sheet.getLastRow() + 1, 3);
  const found = sheet.getRange("A:A").createTextFinder(teId).matchEntireCell(true).findNext();
  if (found && found.getRow() >= 3) targetRow = found.getRow();

  // Never touch Support Clients formula columns: T (20), V (22), W (23)
  sheet.getRange(targetRow, 1).setValue(teId);
  sheet.getRange(targetRow, 2).setValue(d.clientName || "");
  sheet.getRange(targetRow, 3).setValue(d.contactName || d.clientName || "");
  sheet.getRange(targetRow, 4).setValue(d.clientContact || "");
  sheet.getRange(targetRow, 5).setValue(d.operatorContact || "");
  sheet.getRange(targetRow, 6).setValue(d.assignedSupport || "Sumayya");
  sheet.getRange(targetRow, 7).setValue(d.institutionTags || "TaleemPro");
  sheet.getRange(targetRow, 8).setValue(d.plan || d.billingModel || "Basic");
  sheet.getRange(targetRow, 10).setValue(Number(d.studentCount) || 0);
  sheet.getRange(targetRow, 11).setValue(d.softwareUrl || "");
  sheet.getRange(targetRow, 12).setValue(d.trainingStage || "Pending");
  sheet.getRange(targetRow, 24).setValue(d.remarks || "");

  return { success: true, teId, row: targetRow, message: "Support Clients updated (formula columns T/V/W untouched)" };
}

function handleSupportLifecycle_(ss, d) {
  const sheet = ss.getSheetByName("Support Clients");
  if (!sheet) return { success: false, error: "Support Clients missing" };
  const teId = String(d.teId || "").trim();
  if (d.removeFromSupportClients && teId) {
    const matches = sheet.getRange("A:A").createTextFinder(teId).matchEntireCell(true).findAll();
    const rows = matches.map(m => m.getRow()).sort((a, b) => b - a);
    rows.forEach(r => { if (r >= 3) sheet.deleteRow(r); });
    return { success: true, removedRows: rows.length, teId };
  }
  return { success: true, teId, status: d.operationsStatus || "Active" };
}

function handleSupportAddonSummary_(ss, d) {
  const sheet = ss.getSheetByName("Support Clients");
  if (!sheet) return { success: false, error: "Support Clients missing" };
  const teId = String(d.teId || "").trim();
  if (!teId) return { success: false, error: "teId required" };
  const headers = getHeaderMap(sheet, 2);
  let colIdx = headers["Active Add-on Services"];
  if (!colIdx) {
    colIdx = Math.max(sheet.getLastColumn() + 1, 25); // Safely past Col X (24)
    sheet.getRange(2, colIdx).setValue("Active Add-on Services");
  }
  if (colIdx === 20 || colIdx === 22 || colIdx === 23) return { success: false, error: "Formula column blocked" };

  const found = sheet.getRange("A:A").createTextFinder(teId).matchEntireCell(true).findNext();
  if (found && found.getRow() >= 3) {
    sheet.getRange(found.getRow(), colIdx).setValue(String(d.activeAddonServices || ""));
    return { success: true, row: found.getRow(), col: colIdx };
  }
  return { success: false, error: "Client not found in Support Clients" };
}

function columnToLetter(column) {
  let temp, letter = '';
  while (column > 0) {
    temp = (column - 1) % 26;
    letter = String.fromCharCode(temp + 65) + letter;
    column = (column - temp - 1) / 26;
  }
  return letter;
}
