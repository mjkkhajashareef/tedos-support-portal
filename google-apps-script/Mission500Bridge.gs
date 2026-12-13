/**
 * ==============================================================================
 * TEDOS SUPPORT — CRM MISSION 500 MASTER CONTROL BRIDGE (Mission500Bridge.gs)
 * ==============================================================================
 * Target Sheet: CRM Mission 500 — Master Control
 * Production Tabs Read:
 *   1. Projects_Pipeline
 *   2. Closed_Deals_Ledger
 *   3. MOUs_Registry
 *
 * Web App Endpoints:
 *   - GET  ?action=getMission500Projects
 *   - POST { action: "getMission500Projects" }
 *   - POST { action: "updateWebsiteRenewal", projectId, leadId, domainName,
 *            launchDate, domainRenewalDate, nextHostingRenewalDate,
 *            hostingRenewalStatus, receiptNumber, amountPaid }
 *
 * Formula & Column Safety:
 *   - Never clears or overwrites existing columns outside the 4 post-delivery
 *     renewal columns (Launch_Date, Domain_Renewal_Date,
 *     Next_Hosting_Renewal_Date, Hosting_Renewal_Status) + Updated_At.
 *   - Automatically appends those 4 columns to Projects_Pipeline if missing.
 * ==============================================================================
 */

var M500_TABS = {
  PROJECTS: "Projects_Pipeline",
  CLOSED_DEALS: "Closed_Deals_Ledger",
  MOUS: "MOUs_Registry",
};

var M500_RENEWAL_HEADERS = [
  "Launch_Date",
  "Domain_Renewal_Date",
  "Next_Hosting_Renewal_Date",
  "Hosting_Renewal_Status",
];

function m500Json_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function m500Norm_(val) {
  return String(val === null || val === undefined ? "" : val)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

function m500FormatDate_(val) {
  if (!val) return "";
  if (Object.prototype.toString.call(val) === "[object Date]" && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, "Asia/Kolkata", "yyyy-MM-dd");
  }
  var str = String(val).trim();
  if (!str) return "";
  var iso = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[1] + "-" + iso[2] + "-" + iso[3];
  var dmy = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    return (
      dmy[3] +
      "-" +
      ("0" + dmy[2]).slice(-2) +
      "-" +
      ("0" + dmy[1]).slice(-2)
    );
  }
  return str;
}

function m500Num_(val) {
  if (typeof val === "number") return isNaN(val) ? 0 : val;
  var cleaned = String(val || "").replace(/[^0-9.\-]/g, "");
  var n = parseFloat(cleaned);
  return isNaN(n) ? 0 : n;
}

function m500ReadTabObjects_(ss, tabName) {
  var sheet = ss.getSheetByName(tabName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var values = sheet.getDataRange().getValues();
  var headers = values[0].map(function (h) {
    return String(h || "").trim();
  });
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var isEmpty = true;
    for (var c = 0; c < row.length; c++) {
      if (String(row[c] || "").trim() !== "") {
        isEmpty = false;
        break;
      }
    }
    if (isEmpty) continue;
    var obj = { _rowNumber: i + 1 };
    for (var j = 0; j < headers.length; j++) {
      if (headers[j]) {
        obj[headers[j]] = row[j];
      }
    }
    rows.push(obj);
  }
  return rows;
}

function m500Pick_(obj, candidates) {
  if (!obj) return "";
  var keys = Object.keys(obj);
  for (var i = 0; i < candidates.length; i++) {
    var want = m500Norm_(candidates[i]);
    for (var k = 0; k < keys.length; k++) {
      if (m500Norm_(keys[k]) === want) {
        var v = obj[keys[k]];
        if (v !== "" && v !== null && v !== undefined) return v;
      }
    }
  }
  return "";
}

function m500EnsureRenewalHeaders_(sheet) {
  var lastCol = Math.max(1, sheet.getLastColumn());
  var headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var existingNorm = {};
  for (var i = 0; i < headerRow.length; i++) {
    var n = m500Norm_(headerRow[i]);
    if (n) existingNorm[n] = i + 1;
  }
  var nextCol = lastCol;
  for (var j = 0; j < M500_RENEWAL_HEADERS.length; j++) {
    var h = M500_RENEWAL_HEADERS[j];
    var hn = m500Norm_(h);
    if (!existingNorm[hn]) {
      nextCol += 1;
      sheet.getRange(1, nextCol).setValue(h).setFontWeight("bold");
      existingNorm[hn] = nextCol;
    }
  }
  return existingNorm;
}

function handleGetMission500Projects_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var pipelineSheet = ss.getSheetByName(M500_TABS.PROJECTS);
  if (pipelineSheet && pipelineSheet.getLastRow() >= 1) {
    m500EnsureRenewalHeaders_(pipelineSheet);
  }

  var projectsRaw = m500ReadTabObjects_(ss, M500_TABS.PROJECTS);
  var dealsRaw = m500ReadTabObjects_(ss, M500_TABS.CLOSED_DEALS);
  var mousRaw = m500ReadTabObjects_(ss, M500_TABS.MOUS);

  // Build fast lookup maps from Closed_Deals_Ledger and MOUs_Registry
  var dealByKey = {};
  for (var d = 0; d < dealsRaw.length; d++) {
    var deal = dealsRaw[d];
    var dKeys = [
      m500Norm_(m500Pick_(deal, ["Project_ID", "Project ID"])),
      m500Norm_(m500Pick_(deal, ["Lead_ID", "Lead ID"])),
      m500Norm_(m500Pick_(deal, ["Institution_Name", "Institution Name", "Client Name"])),
      m500Norm_(m500Pick_(deal, ["Phone", "Mobile", "WhatsApp"])),
    ];
    for (var dk = 0; dk < dKeys.length; dk++) {
      if (dKeys[dk]) dealByKey[dKeys[dk]] = deal;
    }
  }

  var mouByKey = {};
  for (var m = 0; m < mousRaw.length; m++) {
    var mou = mousRaw[m];
    var mKeys = [
      m500Norm_(m500Pick_(mou, ["Project_ID", "Project ID"])),
      m500Norm_(m500Pick_(mou, ["Lead_ID", "Lead ID"])),
      m500Norm_(m500Pick_(mou, ["Institution_Name", "Institution Name", "Client Name"])),
      m500Norm_(m500Pick_(mou, ["Phone", "Mobile", "WhatsApp"])),
    ];
    for (var mk = 0; mk < mKeys.length; mk++) {
      if (mKeys[mk]) mouByKey[mKeys[mk]] = mou;
    }
  }

  var merged = [];
  for (var i = 0; i < projectsRaw.length; i++) {
    var p = projectsRaw[i];
    var projectId = String(m500Pick_(p, ["Project_ID", "Project ID"]) || "M500-" + (i + 1)).trim();
    var leadId = String(m500Pick_(p, ["Lead_ID", "Lead ID"]) || "").trim();
    var instName = String(m500Pick_(p, ["Institution_Name", "Institution Name"]) || "").trim();
    var phone = String(m500Pick_(p, ["Phone", "Mobile"]) || "").trim();

    var lookupKeys = [m500Norm_(projectId), m500Norm_(leadId), m500Norm_(instName), m500Norm_(phone)];
    var matchedDeal = null;
    var matchedMou = null;
    for (var lk = 0; lk < lookupKeys.length; lk++) {
      if (!lookupKeys[lk]) continue;
      if (!matchedDeal && dealByKey[lookupKeys[lk]]) matchedDeal = dealByKey[lookupKeys[lk]];
      if (!matchedMou && mouByKey[lookupKeys[lk]]) matchedMou = mouByKey[lookupKeys[lk]];
    }

    merged.push({
      projectId: projectId,
      leadId: leadId,
      institutionName: instName,
      institutionNameUr: String(
        m500Pick_(matchedMou, ["Institution_Name_UR", "Institution Name UR"]) ||
        m500Pick_(matchedDeal, ["Institution_Name_UR", "Institution Name UR"]) ||
        ""
      ).trim(),
      contactPerson: String(m500Pick_(p, ["Contact_Person", "Contact Person"]) || "").trim(),
      authorizedPersonUr: String(
        m500Pick_(matchedMou, ["Authorized_Person_UR", "Authorized Person UR"]) ||
        m500Pick_(matchedDeal, ["Authorized_Person_UR", "Authorized Person UR"]) ||
        ""
      ).trim(),
      phone: phone,
      city: String(m500Pick_(p, ["City"]) || "").trim(),
      executive: String(m500Pick_(p, ["Executive", "Assigned Executive"]) || "").trim(),
      packagePlan: String(m500Pick_(p, ["Package_Plan", "Package Plan"]) || "").trim(),
      packageFee: m500Num_(m500Pick_(p, ["Package_Fee", "Package Fee"])),
      advancePaid: m500Num_(m500Pick_(p, ["Advance_Paid", "Advance Paid"])),
      remaining50Paid: m500Num_(m500Pick_(p, ["Remaining_50_Paid", "Remaining 50 Paid"])),
      developerStage: String(m500Pick_(p, ["Developer_Stage", "Developer Stage"]) || "").trim(),
      managerStage: String(m500Pick_(p, ["Manager_Stage", "Manager Stage"]) || "").trim(),
      domainName: String(m500Pick_(p, ["Domain_Name", "Domain Name"]) || "").trim(),
      updatedAt: m500FormatDate_(m500Pick_(p, ["Updated_At", "Updated At"])),
      launchDate: m500FormatDate_(m500Pick_(p, ["Launch_Date", "Launch Date"])),
      domainRenewalDate: m500FormatDate_(m500Pick_(p, ["Domain_Renewal_Date", "Domain Renewal Date"])),
      nextHostingRenewalDate: m500FormatDate_(
        m500Pick_(p, ["Next_Hosting_Renewal_Date", "Next Hosting Renewal Date"])
      ),
      hostingRenewalStatus: String(
        m500Pick_(p, ["Hosting_Renewal_Status", "Hosting Renewal Status"]) || ""
      ).trim(),
      mouReference: String(
        m500Pick_(matchedMou, ["MOU_Reference", "MOU Reference", "MOU Ref"]) ||
        m500Pick_(matchedDeal, ["MOU_Reference", "MOU Reference"]) ||
        ""
      ).trim(),
      dealValue: m500Num_(m500Pick_(matchedDeal, ["Deal Value (₹)", "Deal Value", "Deal_Value"])),
      hostingCost: m500Num_(
        m500Pick_(matchedDeal, ["Hosting Cost (₹)", "Hosting Cost", "Hosting_Cost"]) || 800
      ),
      paymentStatus: String(
        m500Pick_(matchedDeal, ["Payment Status", "Payment_Status"]) || ""
      ).trim(),
      refundStatus: String(
        m500Pick_(matchedDeal, ["Refund Status", "Refund_Status"]) ||
        m500Pick_(matchedMou, ["Refund Status", "Refund_Status"]) ||
        ""
      ).trim(),
    });
  }

  return {
    success: true,
    sourceSheet: ss.getName(),
    syncedAt: Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss") + " IST",
    count: merged.length,
    projects: merged,
  };
}

function handleUpdateWebsiteRenewal_(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(M500_TABS.PROJECTS);
  if (!sheet) {
    return { success: false, error: "Tab '" + M500_TABS.PROJECTS + "' not found." };
  }

  var colMap = m500EnsureRenewalHeaders_(sheet);
  var values = sheet.getDataRange().getValues();
  var projectIdCol = colMap[m500Norm_("Project_ID")] || 1;
  var leadIdCol = colMap[m500Norm_("Lead_ID")] || 2;
  var domainCol = colMap[m500Norm_("Domain_Name")] || 14;
  var updatedAtCol = colMap[m500Norm_("Updated_At")] || 15;

  var targetProjectId = m500Norm_(payload.projectId || payload.Project_ID);
  var targetLeadId = m500Norm_(payload.leadId || payload.Lead_ID);
  var targetDomain = m500Norm_(payload.domainName || payload.Domain_Name);

  var matchedRow = -1;
  for (var r = 1; r < values.length; r++) {
    var rowProj = m500Norm_(values[r][projectIdCol - 1]);
    var rowLead = m500Norm_(values[r][leadIdCol - 1]);
    var rowDom = m500Norm_(values[r][domainCol - 1]);
    if (
      (targetProjectId && rowProj === targetProjectId) ||
      (targetLeadId && rowLead === targetLeadId) ||
      (targetDomain && rowDom === targetDomain)
    ) {
      matchedRow = r + 1;
      break;
    }
  }

  if (matchedRow === -1) {
    return { success: false, error: "Project row not found in Projects_Pipeline." };
  }

  if (payload.launchDate && colMap[m500Norm_("Launch_Date")]) {
    sheet.getRange(matchedRow, colMap[m500Norm_("Launch_Date")]).setValue(payload.launchDate);
  }
  if (payload.domainRenewalDate && colMap[m500Norm_("Domain_Renewal_Date")]) {
    sheet
      .getRange(matchedRow, colMap[m500Norm_("Domain_Renewal_Date")])
      .setValue(payload.domainRenewalDate);
  }
  if (payload.nextHostingRenewalDate && colMap[m500Norm_("Next_Hosting_Renewal_Date")]) {
    sheet
      .getRange(matchedRow, colMap[m500Norm_("Next_Hosting_Renewal_Date")])
      .setValue(payload.nextHostingRenewalDate);
  }
  if (payload.hostingRenewalStatus && colMap[m500Norm_("Hosting_Renewal_Status")]) {
    sheet
      .getRange(matchedRow, colMap[m500Norm_("Hosting_Renewal_Status")])
      .setValue(payload.hostingRenewalStatus);
  }
  if (updatedAtCol) {
    sheet
      .getRange(matchedRow, updatedAtCol)
      .setValue(Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss"));
  }

  return {
    success: true,
    updatedRow: matchedRow,
    projectId: payload.projectId || payload.Project_ID || "",
    nextHostingRenewalDate: payload.nextHostingRenewalDate || "",
    hostingRenewalStatus: payload.hostingRenewalStatus || "",
    message: "Projects_Pipeline renewal columns updated safely.",
  };
}

function doGet(e) {
  try {
    var action = String((e && e.parameter && e.parameter.action) || "getMission500Projects").trim();
    if (action === "getMission500Projects" || action === "ping") {
      return m500Json_(handleGetMission500Projects_());
    }
    return m500Json_({ success: false, error: "Unknown GET action: " + action });
  } catch (err) {
    return m500Json_({ success: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) || "{}";
    var payload = JSON.parse(raw);
    var action = String(payload.action || (e && e.parameter && e.parameter.action) || "").trim();

    if (action === "getMission500Projects") {
      return m500Json_(handleGetMission500Projects_());
    }
    if (action === "updateWebsiteRenewal") {
      return m500Json_(handleUpdateWebsiteRenewal_(payload));
    }
    return m500Json_({ success: false, error: "Unknown POST action: " + action });
  } catch (err) {
    return m500Json_({ success: false, error: String(err && err.message ? err.message : err) });
  }
}
