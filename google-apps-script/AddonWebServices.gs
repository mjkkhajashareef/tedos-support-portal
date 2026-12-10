/**
 * TEDOS Add-On Services, Website, Hosting & Summary Column Sync
 * Tab: "Add-on & Web Services" + Main Client Tab Summary ("Active Add-on Services")
 */

function getOverServicesHandler_() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("Add-on & Web Services");
    if (!sheet) {
      return ContentService.createTextOutput(JSON.stringify({
        success: true, count: 0, overServices: []
      })).setMimeType(ContentService.MimeType.JSON);
    }
    var values = sheet.getDataRange().getValues();
    var list = [];
    for (var i = 1; i < values.length; i++) {
      var r = values[i];
      if (!r[0] && !r[1]) continue;
      list.push({
        teId: String(r[0] || "").trim(),
        clientName: String(r[1] || "").trim(),
        executiveName: String(r[2] || "").trim(),
        workflowStage: String(r[3] || "").trim(),
        dltSms: String(r[4] || "").trim(),
        dltRenewalDate: String(r[5] || "").trim(),
        paymentGateway: String(r[6] || "").trim(),
        whatsappApi: String(r[7] || "").trim(),
        whatsappRenewalDate: String(r[8] || "").trim(),
        websiteType: String(r[9] || "").trim(),
        websitePages: String(r[10] || "").trim(),
        websitePrice: Number(r[11]) || 0,
        purchaseDate: String(r[12] || "").trim(),
        domainName: String(r[13] || "").trim(),
        websiteUrl: String(r[14] || "").trim(),
        domainHostingRenewalDate: String(r[15] || "").trim(),
        addonSoftwareModules: String(r[16] || "").trim(),
        activeSummaryBadge: String(r[17] || "").trim(),
        remarks: String(r[18] || "").trim()
      });
    }
    return ContentService.createTextOutput(JSON.stringify({
      success: true, count: list.length, overServices: list
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false, error: err.message
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function handleSyncOverService_(data) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tabName = data.targetSheet || "Add-on & Web Services";
  var sheet = ss.getSheetByName(tabName);
  var headers = [
    "TE ID", "Institution Name", "Assigned Support", "Workflow Stage",
    "DLT SMS Plan & Status", "DLT Renewal Date", "Payment Gateway & MID",
    "WhatsApp API Plan & Number", "WhatsApp Renewal Date",
    "Website Type (Free/Paid)", "Pages", "Website Price", "Purchase Date",
    "Domain Name", "Website URL", "Domain/Hosting Renewal Date",
    "Add-On Software Modules", "Active Add-on Services", "Manager Remarks"
  ];
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  }

  var rowValues = [
    data.teId || "",
    data.clientName || "",
    data.assignedSupport || "",
    data.workflowStage || "",
    data.dltSmsPlanStatus || "",
    data.dltRenewalDate || "",
    data.paymentGatewayMid || "",
    data.whatsappApiPlanNumber || "",
    data.whatsappRenewalDate || "",
    data.websiteType || "None",
    data.websitePages || "None",
    Number(data.websitePrice) || 0,
    data.websitePurchaseDate || "",
    data.domainName || "",
    data.websiteUrl || "",
    data.domainHostingRenewalDate || "",
    data.addonSoftwareModules || "None",
    data.activeAddonSummary || "",
    data.managerRemarks || ""
  ];

  var vals = sheet.getDataRange().getValues();
  var teNorm = String(data.teId || "").trim().toLowerCase();
  var nameNorm = String(data.clientName || "").trim().toLowerCase();
  var matchedRow = -1;
  for (var r = 1; r < vals.length; r++) {
    var rowTe = String(vals[r][0] || "").trim().toLowerCase();
    var rowName = String(vals[r][1] || "").trim().toLowerCase();
    if ((teNorm && rowTe === teNorm) || (nameNorm && rowName === nameNorm)) {
      matchedRow = r + 1;
      break;
    }
  }
  if (matchedRow > 0) {
    sheet.getRange(matchedRow, 1, 1, rowValues.length).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }

  if (data.mainClientTab && data.activeAddonSummary) {
    updateMainTabSummaryCell_(ss, data.mainClientTab, data.teId, data.clientName, data.activeAddonSummary);
  }

  return ContentService.createTextOutput(JSON.stringify({
    success: true,
    sheet: tabName,
    message: "Synced client row to " + tabName
  })).setMimeType(ContentService.MimeType.JSON);
}

function handleUpdateAddonSummaryColumn_(data) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tabName = data.targetSheet || "Plan Based Client's";
  var updated = updateMainTabSummaryCell_(ss, tabName, data.teId, data.clientName, data.activeAddonServices || "");
  return ContentService.createTextOutput(JSON.stringify({
    success: true,
    sheet: tabName,
    updatedRow: updated,
    message: updated > 0 ? "Updated Active Add-on Services column on " + tabName : "Summary column ready on " + tabName
  })).setMimeType(ContentService.MimeType.JSON);
}

function updateMainTabSummaryCell_(ss, tabName, teId, clientName, summaryText) {
  var sheet = ss.getSheetByName(tabName);
  if (!sheet || sheet.getLastRow() === 0) return -1;

  // Protected ARRAYFORMULA columns (1-based indices: M=13, N=14, P=16, Q=17, R=18, T=20, V=22)
  var headerRow = sheet.getRange(1, 1, 1, Math.max(1, sheet.getLastColumn())).getValues()[0];
  var colIdx = -1;
  for (var c = 0; c < headerRow.length; c++) {
    if (String(headerRow[c] || "").trim().toLowerCase() === "active add-on services") {
      colIdx = c + 1;
      break;
    }
  }
  if (colIdx === -1) {
    // Append summary column cleanly past any formula column (>= 23 on billing sheets)
    colIdx = Math.max(sheet.getLastColumn() + 1, 23);
    sheet.getRange(1, colIdx).setValue("Active Add-on Services");
  }

  var vals = sheet.getDataRange().getValues();
  var teNorm = String(teId || "").trim().toLowerCase();
  var nameNorm = String(clientName || "").trim().toLowerCase();
  for (var r = 1; r < vals.length; r++) {
    var rowTe = String(vals[r][0] || "").trim().toLowerCase();
    var rowName = String(vals[r][1] || "").trim().toLowerCase();
    if ((teNorm && rowTe === teNorm) || (nameNorm && rowName === nameNorm)) {
      sheet.getRange(r + 1, colIdx).setValue(summaryText);
      return r + 1;
    }
  }
  return -1;
}
