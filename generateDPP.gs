// ============================================================
// STAGE 6 OPSI 2: GENERATE DOKUMEN PERSETUJUAN PENTASHARUFAN
// ============================================================
var DP_TEMPLATE_ID = "1n7uiIJ-pkflcgPuNbOfy1j7Kl4z-nG3YJrvf-u5kvHM";

/**
 * generateDokPersetujuanDoc(dpData, username)
 *
 * dpData = {
 *   nomor: "001.02/DPP.BAZNAS-BMS/I/2026",
 *   tanggal: "2026-06-18",   // format YYYY-MM-DD dari date picker
 *   mustahikList: [
 *     { nama: "Ahmad", rincian: "Bantuan bedah rumah" },
 *     { nama: "Budi",  rincian: "Bantuan modal usaha" }
 *   ]
 * }
 *
 * Output: Google Doc (bukan PDF). Edit manual lalu print.
 * TIDAK membuat survey entry baru.
 */
function generateDokPersetujuanDoc(dpData, username, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || ["admin1","superadmin"].indexOf(auth.role) < 0)
      return { success:false, message:"Sesi tidak valid atau role tidak berhak membuat dokumen." };
    username = auth.username;
    Logger.log("generateDokPersetujuanDoc called by " + username);
    Logger.log("dpData: " + JSON.stringify(dpData));

    dpData = dpData || {};
    username = username || "unknown";

    var nomor = String(dpData.nomor || "").trim();
    var tanggal = String(dpData.tanggal || "").trim();
    var mustahikList = dpData.mustahikList || [];

    if (mustahikList.length === 0) {
      return { success: false, message: "Isi minimal 1 data mustahik" };
    }

    // Format tanggal Indonesia
    var tanggalFormatted = "";
    if (tanggal && tanggal.indexOf("-") > 0) {
      tanggalFormatted = _formatTglIndo(tanggal);
    }
    Logger.log("tanggalFormatted: " + tanggalFormatted);

    // Copy template
    var templateFile = DriveApp.getFileById(DP_TEMPLATE_ID);
    var copyName = "Dok_Persetujuan_" + (nomor || "DRAFT").replace(/[\/\\]/g, "_") + "_" +
                   Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyyMMdd_HHmmss");

    var folder = _getDPFolder();
    var copy = templateFile.makeCopy(copyName, folder);
    var copyId = copy.getId();

    // Auto share: anyone with link can edit
    copy.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT);

    var doc = DocumentApp.openById(copyId);
    var body = doc.getBody();

    // =========================================================
    // REPLACE TEXT — robust approach: specific patterns first
    // =========================================================

    // 1. Nomor: "Nomor : {INPUT MANUAL}  (FORMAT=  ____ .02/DPP.BAZNAS-BMS/I/2026)"
    //    Replace the placeholder AND the format hint
    if (nomor) {
      body.replaceText("\\{INPUT MANUAL\\}\\s*\\(FORMAT[^)]*\\)", nomor);
    }

    // 2. "Tanggal {INPUT MANUAL)" — note closing ) not }
    if (tanggalFormatted) {
      // Try with ) first (as in template)
      body.replaceText("Tanggal \\{INPUT MANUAL\\)", "Tanggal " + tanggalFormatted);
      // Also try with } just in case
      body.replaceText("Tanggal \\{INPUT MANUAL\\}", "Tanggal " + tanggalFormatted);
    }

    // 3. "* {INPUT MANUAL)" in rincian bantuan — will be replaced by table manipulation

    // 4. "Purwokerto, {INPUT MANUAL}" — Tanggal sign-off
    if (tanggalFormatted) {
      body.replaceText("Purwokerto,\\s*\\{INPUT MANUAL\\}", "Purwokerto, " + tanggalFormatted);
      body.replaceText("Purwokerto,\\s*\\{INPUT MANUAL\\)", "Purwokerto, " + tanggalFormatted);
    }

    // Cleanup: any remaining {INPUT MANUAL} or {INPUT MANUAL)
    body.replaceText("\\{INPUT MANUAL\\}", tanggalFormatted || "{isi manual}");
    body.replaceText("\\{INPUT MANUAL\\)", tanggalFormatted || "{isi manual}");

    // =========================================================
    // POPULATE MUSTAHIK TABLE
    // =========================================================
    var tables = body.getTables();
    Logger.log("Found " + tables.length + " tables");

    if (tables.length > 0) {
      var table = tables[0];
      var numRows = table.getNumRows();
      Logger.log("Table has " + numRows + " rows before edit");

      // Remove all rows except header (row 0)
      for (var r = numRows - 1; r >= 1; r--) {
        table.removeRow(r);
      }

      // Add rows for each mustahik
      for (var m = 0; m < mustahikList.length; m++) {
        var mh = mustahikList[m];
        var row = table.appendTableRow();

        // Col 0: No
        row.appendTableCell(String(m + 1));

        // Col 1: Nama Mustahik
        row.appendTableCell(mh.nama || "-");

        // Col 2: Rincian Bantuan + Catatan
        var rincianText = "* " + (mh.rincian || "-");
        rincianText += "\n\nCatatan :\n* SK Pentasharufan Bantuan akan dibuat kemudian.";
        row.appendTableCell(rincianText);
      }
    }

    // Replace {AUTO INPUT} if still present
    body.replaceText("\\{AUTO INPUT\\}", "");

    doc.saveAndClose();

    var docUrl = "https://docs.google.com/document/d/" + copyId + "/edit";
    Logger.log("generateDokPersetujuanDoc success: " + docUrl);

    return {
      success: true,
      url: docUrl,
      message: "Dokumen Persetujuan berhasil dibuat untuk " + mustahikList.length + " mustahik."
    };

  } catch (e) {
    Logger.log("generateDokPersetujuanDoc error: " + e.toString());
    return { success: false, message: "Error: " + e.toString() };
  }
}


// ============================================================
// HELPER: Format tanggal Indonesia (self-contained)
// "2026-06-18" → "18 Juni 2026"
// ============================================================
function _formatTglIndo(dateStr) {
  if (!dateStr) return "";
  var bulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni",
               "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  var parts = String(dateStr).split("-");
  if (parts.length !== 3) return String(dateStr);
  var tgl = parseInt(parts[2]);
  var bln = parseInt(parts[1]) - 1;
  var thn = parts[0];
  return tgl + " " + (bulan[bln] || "") + " " + thn;
}


// ============================================================
// HELPER: Get/create DPP folder
// ============================================================
function _getDPFolder() {
  var root;
  var folders = DriveApp.getFoldersByName("ASNAF GUARDIAN - Documents");
  if (folders.hasNext()) root = folders.next();
  else root = DriveApp.createFolder("ASNAF GUARDIAN - Documents");

  var dpFolders = root.getFoldersByName("DPP Documents");
  if (dpFolders.hasNext()) return dpFolders.next();
  return root.createFolder("DPP Documents");
}
