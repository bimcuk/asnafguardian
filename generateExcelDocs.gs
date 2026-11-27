// ============================================================
// EXCEL DOCUMENT GENERATORS (DPP, LAMPIRAN SK, SPB)
// Output: .xlsx (dapat diedit ulang) -> disimpan di Supabase Storage
// Struktur folder: documents/{YYYY-MM-DD}/{DPP|SK|SPB}/{fileName}.xlsx
// Arsip tercatat di sheet "GeneratedDocs" untuk download kapan saja
// ============================================================

var XLSX_MIME_ = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

function getGeneratedDocsSheet_() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName("GeneratedDocs");
  if (!sheet) {
    sheet = ss.insertSheet("GeneratedDocs");
    sheet.appendRow(["id", "generatedDate", "docType", "nomor", "title", "fileName", "storagePath", "surveyIds", "createdBy", "timestamp"]);
  }
  return sheet;
}

function exportSpreadsheetToXlsxBytes_(tempSS) {
  SpreadsheetApp.flush();
  var ssId = tempSS.getId();
  var exportUrl = "https://docs.google.com/spreadsheets/d/" + ssId + "/export?format=xlsx";
  var resp = UrlFetchApp.fetch(exportUrl, {
    headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  });
  var code = resp.getResponseCode();
  // Hapus file sementara di Drive agar tidak menumpuk
  try { DriveApp.getFileById(ssId).setTrashed(true); } catch (e) {}
  if (code !== 200) {
    throw new Error("Gagal export spreadsheet ke Excel (HTTP " + code + ").");
  }
  return resp.getContent();
}

function saveGeneratedExcel_(docType, nomor, title, fileName, bytes, surveyIds, username) {
  var folderDate = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd");
  var safeName = sanitizeFileName_(fileName);
  if (safeName.toLowerCase().indexOf(".xlsx") !== safeName.length - 5) safeName += ".xlsx";
  var storagePath = "documents/" + folderDate + "/" + docType + "/" + safeName;

  var upRes = sbUploadFile_(storagePath, bytes, XLSX_MIME_);
  if (!upRes.success) return { success: false, message: upRes.message };

  var docId = "DOC-" + docType + "-" + Date.now();
  var now = new Date().toISOString();
  var sheet = getGeneratedDocsSheet_();
  sheet.appendRow([
    docId,
    folderDate,
    docType,
    nomor || "",
    title || safeName,
    safeName,
    upRes.storageRef,
    Array.isArray(surveyIds) ? surveyIds.join(",") : String(surveyIds || ""),
    username || "",
    now
  ]);

  var signedUrl = sbCreateSignedUrl_(upRes.path, 3600);
  return {
    success: true,
    id: docId,
    url: signedUrl,
    fileName: safeName,
    folderDate: folderDate,
    storagePath: upRes.path,
    docType: docType
  };
}

// ============================================================
// 1. GENERATE LAMPIRAN SK (EXCEL .xlsx) — Template: 6. Lampiran SK
// ============================================================
function generateLampiranSKExcel(surveyIds, skData, username, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || ["admin1", "superadmin"].indexOf(auth.role) < 0) {
      return { success: false, message: "Sesi tidak valid atau role tidak berhak membuat Lampiran SK." };
    }
    username = auth.username;
    surveyIds = Array.isArray(surveyIds) ? surveyIds.map(function(id) { return String(id); }) : [];
    if (surveyIds.length === 0) return { success: false, message: "Pilih minimal 1 survey." };

    skData = skData || {};
    var nomor = String(skData.nomor || "").trim();
    var tanggal = String(skData.tanggal || "").trim();
    var tglRapat = String(skData.tglRapat || "").trim();
    var tahun = tanggal ? tanggal.substring(0, 4) : Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy");

    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("Surveys");
    if (!sheet || sheet.getLastRow() <= 1) return { success: false, message: "Sheet Surveys tidak ditemukan." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0].map(function(h) { return String(h).trim(); });
    var colIndex = {};
    for (var c = 0; c < headers.length; c++) colIndex[headers[c]] = c;

    var selectedSurveys = [];
    for (var i = 1; i < data.length; i++) {
      var sid = String(data[i][colIndex["id"]]);
      if (surveyIds.indexOf(sid) >= 0) {
        var curStg = colIndex["workflowStage"] !== undefined ? (parseInt(data[i][colIndex["workflowStage"]], 10) || 2) : 6;
        var curStat = colIndex["status"] !== undefined ? String(data[i][colIndex["status"]] || "").toLowerCase() : "";
        if (curStg !== 6 || curStat === "ditolak") {
          return { success: false, message: "Survey " + sid + " tidak berada di tahap Pembuatan SK (Tahap 6) atau berstatus ditolak." };
        }
        var sv = {};
        for (var h = 0; h < headers.length; h++) sv[headers[h]] = data[i][h];
        sv._rowNum = i + 1;
        selectedSurveys.push(sv);
      }
    }
    if (!selectedSurveys.length) return { success: false, message: "Survey tidak ditemukan." };

    var tglSKFormatted = tanggal ? formatTanggalIndo(tanggal) : Utilities.formatDate(new Date(), "Asia/Jakarta", "dd MMMM yyyy");
    var tglRapatFormatted = tglRapat ? formatTanggalIndo(tglRapat) : tglSKFormatted;
    var nomorClean = (nomor || "DRAFT").replace(/[\/\\]/g, "_");
    var ts = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyyMMdd_HHmmss");

    // Buat temporary Google Spreadsheet dengan layout persis template 6. Lampiran SK
    var tempSS = SpreadsheetApp.create("TMP_Lampiran_SK_" + ts);

    // Sheet Dataset (referensi dropdown)
    var dsSheet = tempSS.insertSheet("Dataset");
    dsSheet.getRange(1, 1, 1, 3).setValues([["Bidang Program", "Jenis Sub Program", "Asnaf"]]).setFontWeight("bold");
    for (var d = 0; d < DS_BIDANG_PROGRAM.length; d++) dsSheet.getRange(d + 2, 1).setValue(DS_BIDANG_PROGRAM[d]);
    for (var d = 0; d < DS_SUB_PROGRAM.length; d++) dsSheet.getRange(d + 2, 2).setValue(DS_SUB_PROGRAM[d]);
    for (var d = 0; d < DS_ASNAF.length; d++) dsSheet.getRange(d + 2, 3).setValue(DS_ASNAF[d]);
    var rngBP = dsSheet.getRange(2, 1, DS_BIDANG_PROGRAM.length, 1);
    var rngSP = dsSheet.getRange(2, 2, DS_SUB_PROGRAM.length, 1);
    var rngAS = dsSheet.getRange(2, 3, DS_ASNAF.length, 1);

    // Sheet 1: Lampiran SK (persis 6. Lampiran SK Juni 2026.xlsx)
    var t1 = tempSS.getSheetByName("Sheet1") || tempSS.getActiveSheet();
    t1.setName("Lampiran SK");
    _buildTEMP1(t1, selectedSurveys, nomor || "____.__/SK.BAZNAS-BMS/__/" + tahun, tglSKFormatted, rngBP, rngSP, rngAS);
    // Auto-isi Asnaf & Volume default dari data survey
    for (var s = 0; s < selectedSurveys.length; s++) {
      var fsd = {}; try { fsd = JSON.parse(selectedSurveys[s].formSpecificData || "{}"); } catch (e) {}
      if (fsd.asnaf) t1.getRange(27 + s, 10).setValue(fsd.asnaf);
      var isGrp = !!selectedSurveys[s].namaKelompok;
      t1.getRange(27 + s, isGrp ? 11 : 12).setValue(1);
    }

    // Sheet 2: Persetujuan per Program
    var t2 = tempSS.insertSheet("Persetujuan per Program");
    _buildTEMP2(t2, selectedSurveys, tglRapatFormatted, rngBP, rngSP, rngAS);

    var xlsxBytes = exportSpreadsheetToXlsxBytes_(tempSS);
    var fileName = "Lampiran_SK_" + nomorClean + "_" + ts + ".xlsx";
    var saveRes = saveGeneratedExcel_("SK", nomor, "Lampiran SK (" + selectedSurveys.length + " mustahik)", fileName, xlsxBytes, surveyIds, username);
    if (!saveRes.success) return saveRes;

    // Advance surveys Stage 6 -> Stage 7 (Pembuatan SPB)
    var stageCol = colIndex["workflowStage"];
    var statusCol = colIndex["status"];
    var wfDataCol = colIndex["workflowData"];
    if (stageCol !== undefined) {
      var nowIso = new Date().toISOString();
      for (var m = 0; m < selectedSurveys.length; m++) {
        var rowNum = selectedSurveys[m]._rowNum;
        var wfObj = {};
        try { wfObj = JSON.parse(String(wfDataCol !== undefined ? (data[rowNum - 1][wfDataCol] || "{}") : "{}")); } catch (e) {}
        if (!wfObj.history) wfObj.history = [];
        wfObj.history.push({
          stage: 6, newStage: 7, by: username, at: nowIso,
          data: { status: "SK Selesai", notes: "Lampiran SK Excel — " + selectedSurveys.length + " pemohon — " + (nomor || "DRAFT") }
        });
        wfObj.pembuatan_sk = { status: "SK Selesai", notes: fileName, by: username, at: nowIso };
        sheet.getRange(rowNum, stageCol + 1).setValue(7);
        if (statusCol !== undefined) sheet.getRange(rowNum, statusCol + 1).setValue("in_progress");
        if (wfDataCol !== undefined) sheet.getRange(rowNum, wfDataCol + 1).setValue(JSON.stringify(wfObj));
      }
    }

    saveRes.count = selectedSurveys.length;
    saveRes.message = "Lampiran SK (.xlsx) berhasil dibuat untuk " + selectedSurveys.length + " mustahik & disimpan ke arsip (" + saveRes.folderDate + ").";
    return saveRes;
  } catch (e) {
    Logger.log("generateLampiranSKExcel error: " + e.toString());
    return { success: false, message: "Gagal generate Lampiran SK: " + e.toString() };
  }
}

// ============================================================
// 2. GENERATE DPP (EXCEL .xlsx) — Template: DOKUMEN PERSETUJUAN PENTASHARUFAN
// ============================================================
function generateDPPExcel(dpData, username, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || ["admin1", "superadmin"].indexOf(auth.role) < 0) {
      return { success: false, message: "Sesi tidak valid atau role tidak berhak membuat DPP." };
    }
    username = auth.username;
    dpData = dpData || {};
    var nomor = String(dpData.nomor || "").trim();
    var tanggal = String(dpData.tanggal || "").trim();
    var mustahikList = dpData.mustahikList || [];
    var surveyIds = dpData.surveyIds || [];
    if (!mustahikList.length) return { success: false, message: "Isi minimal 1 data mustahik." };

    var hariIndo = "";
    var tglIndo = "";
    if (tanggal && tanggal.indexOf("-") > 0) {
      var dp = tanggal.split("-");
      var dt = new Date(parseInt(dp[0], 10), parseInt(dp[1], 10) - 1, parseInt(dp[2], 10));
      var hNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
      hariIndo = hNames[dt.getDay()] || "";
      tglIndo = formatTanggalIndo(tanggal);
    } else {
      tglIndo = Utilities.formatDate(new Date(), "Asia/Jakarta", "dd MMMM yyyy");
    }

    var ts = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyyMMdd_HHmmss");
    var nomorClean = (nomor || "DRAFT").replace(/[\/\\]/g, "_");
    var tempSS = SpreadsheetApp.create("TMP_DPP_" + ts);
    var sh = tempSS.getSheetByName("Sheet1") || tempSS.getActiveSheet();
    sh.setName("DPP");

    // Header
    sh.getRange("A1:E1").merge().setValue("DOKUMEN PERSETUJUAN PENTASHARUFAN BANTUAN DANA ZIS").setFontWeight("bold").setFontSize(13).setHorizontalAlignment("center");
    sh.getRange("A2:E2").merge().setValue("BAZNAS KABUPATEN BANYUMAS KEPADA MUSTAHIK").setFontWeight("bold").setFontSize(12).setHorizontalAlignment("center");
    sh.getRange("A3:E3").merge().setValue("Nomor : " + (nomor || "____.__/DPP.BAZNAS-BMS/_/____")).setFontWeight("bold").setHorizontalAlignment("center");

    sh.getRange("A5:E6").merge().setWrap(true).setValue(
      "Pada hari ini " + (hariIndo || "______") + ", Tanggal " + tglIndo +
      " bertempat di Kantor BAZNAS Kabupaten Banyumas, telah dilakukan persetujuan pentasharufan bantuan kepada mustahik dengan rincian sebagai berikut :"
    );

    // Table Header (Row 8)
    sh.getRange("A8").setValue("No");
    sh.getRange("B8:C8").merge().setValue("Nama Mustahik");
    sh.getRange("D8:E8").merge().setValue("Rincian Bantuan");
    sh.getRange("A8:E8").setFontWeight("bold").setHorizontalAlignment("center").setBackground("#e9f5e8").setBorder(true, true, true, true, true, true);

    var r = 9;
    for (var i = 0; i < mustahikList.length; i++) {
      var m = mustahikList[i];
      sh.getRange(r, 1).setValue(i + 1).setHorizontalAlignment("center");
      sh.getRange(r, 2, 1, 2).merge().setValue(m.nama || "-").setWrap(true);
      sh.getRange(r, 4, 1, 2).merge().setValue(m.rincian || "-").setWrap(true);
      sh.getRange(r, 1, 1, 5).setBorder(true, true, true, true, true, true).setVerticalAlignment("top");
      r++;
    }

    // Catatan
    sh.getRange(r, 1, 1, 5).merge().setValue("Catatan : SK Pentasharufan Bantuan akan dibuat kemudian.").setFontStyle("italic").setBorder(true, true, true, true, true, true);
    r += 2;

    // Closing
    sh.getRange(r, 1, 1, 5).merge().setWrap(true).setValue("Demikian Dokumen Persetujuan Pentasharufan Bantuan Dana ZIS BAZNAS Kabupaten Banyumas Kepada Mustahik dibuat dengan sebenar-benarnya dan disetujui bersama.");
    r += 2;
    sh.getRange(r, 4, 1, 2).merge().setValue("Purwokerto, " + tglIndo).setHorizontalAlignment("right").setFontWeight("bold");
    r += 2;

    // Blok TTD 1: Dibuat Oleh & Diperiksa Oleh
    sh.getRange(r, 1, 1, 2).merge().setValue("Dibuat Oleh").setHorizontalAlignment("center").setFontWeight("bold");
    sh.getRange(r, 4, 1, 2).merge().setValue("Diperiksa Oleh").setHorizontalAlignment("center").setFontWeight("bold");
    sh.getRange(r + 4, 1, 1, 2).merge().setValue("Mitha Prawitha, S.TP.").setHorizontalAlignment("center").setFontWeight("bold");
    sh.getRange(r + 5, 1, 1, 2).merge().setValue("Kepala Bagian Pendistribusian & Pendayagunaan").setHorizontalAlignment("center").setWrap(true);
    sh.getRange(r + 4, 4, 1, 2).merge().setValue("Sholihin Salam, S.Pd.I., M.A.").setHorizontalAlignment("center").setFontWeight("bold");
    sh.getRange(r + 5, 4, 1, 2).merge().setValue("Kepala Pelaksana").setHorizontalAlignment("center");
    r += 8;

    // Blok TTD 2: Disetujui Oleh (5 Pimpinan persis template DOCX)
    var signers = [
      ["H. M. Ridwan, S.Pd.I., M.Pd.", "Wakil Ketua I\nBagian Pengumpulan"],
      ["Drs. H. Abdul Munir", "Wakil Ketua II\nBidang Pendistribusian & Pendayagunaan"],
      ["Drs. H. M. Tohar, M.Si.", "Wakil Ketua III\nBidang Perencanaan, Keuangan & Pelaporan"],
      ["H. Kodir, S.H.I., M.Pd.", "Wakil Ketua IV\nBagian Kesekretariatan, SDM & Umum"],
      ["Khasanatul Mufidah, S.H.", "Ketua\nBAZNAS Kab. Banyumas"]
    ];
    for (var si = 0; si < signers.length; si++) {
      sh.getRange(r, si + 1).setValue("Disetujui Oleh").setHorizontalAlignment("center").setFontWeight("bold");
      sh.getRange(r + 4, si + 1).setValue(signers[si][0]).setHorizontalAlignment("center").setFontWeight("bold").setWrap(true);
      sh.getRange(r + 5, si + 1).setValue(signers[si][1]).setHorizontalAlignment("center").setWrap(true).setFontSize(8);
    }

    sh.setColumnWidth(1, 150);
    sh.setColumnWidth(2, 165);
    sh.setColumnWidth(3, 165);
    sh.setColumnWidth(4, 165);
    sh.setColumnWidth(5, 165);

    var xlsxBytes = exportSpreadsheetToXlsxBytes_(tempSS);
    var fileName = "DPP_" + nomorClean + "_" + ts + ".xlsx";
    var saveRes = saveGeneratedExcel_("DPP", nomor, "DPP (" + mustahikList.length + " mustahik)", fileName, xlsxBytes, surveyIds, username);
    if (!saveRes.success) return saveRes;

    saveRes.message = "DPP (.xlsx) berhasil dibuat untuk " + mustahikList.length + " mustahik & disimpan ke arsip (" + saveRes.folderDate + ").";
    return saveRes;
  } catch (e) {
    Logger.log("generateDPPExcel error: " + e.toString());
    return { success: false, message: "Gagal generate DPP: " + e.toString() };
  }
}

// ============================================================
// 3. GENERATE SPB (EXCEL .xlsx) — Template: Form SPB Raveno.xlsx
// Mendukung 3 jenis: "<20 Juta", ">20 Juta", "Perbaznas"
// ============================================================
function generateSPBExcel(surveyId, spbData, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || ["admin1", "superadmin"].indexOf(auth.role) < 0) {
      return { success: false, message: "Sesi tidak valid atau role tidak berhak membuat SPB." };
    }
    spbData = spbData || {};

    var sv = {};
    if (surveyId) {
      var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      var sheet = ss.getSheetByName("Surveys");
      if (sheet && sheet.getLastRow() > 1) {
        var data = sheet.getDataRange().getValues();
        var headers = data[0].map(function(h) { return String(h).trim(); });
        var idCol = headers.indexOf("id");
        for (var i = 1; i < data.length; i++) {
          if (String(data[i][idCol]) === String(surveyId)) {
            for (var j = 0; j < headers.length; j++) sv[headers[j]] = data[i][j];
            break;
          }
        }
      }
    }

    var fsd = {}; try { fsd = JSON.parse(sv.formSpecificData || "{}"); } catch (e) {}
    var nama = String(spbData.nama || sv.pemohonNama || sv.namaKelompok || sv.namaLembaga || "-").trim();
    var alamat = String(spbData.alamat || sv.pemohonAlamat || "-").trim();
    var program = String(spbData.program || "Program Banyumas Peduli").trim();
    var asnaf = String(spbData.asnaf || fsd.asnaf || "").trim();
    var sumberDana = String(spbData.sumberDana || "Zakat").trim();
    var metode = String(spbData.paymentMethod || "Transfer").trim();
    var nominal = parseInt(spbData.nominal, 10) || 0;
    var spbType = String(spbData.spbType || (nominal > 20000000 ? ">20 Juta" : "<20 Juta")).trim();
    var nomorSK = String(spbData.nomorSK || "").trim();
    var tglSK = String(spbData.tglSK || "").trim();
    var tentang = String(spbData.tentang || ("Pentasharufan Bantuan " + (sv.formTypeName || ""))).trim();
    var catatan = String(spbData.catatan || "").trim();
    var infoTransfer = String(spbData.infoTransfer || "").trim();
    var makerName = String(spbData.makerName || "Raveno Hikmah I. N. R., S.Sos.").trim();

    var ts = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyyMMdd_HHmmss");
    var tempSS = SpreadsheetApp.create("TMP_SPB_" + ts);
    var sh = tempSS.getSheetByName("Sheet1") || tempSS.getActiveSheet();
    sh.setName(spbType);

    // Header
    sh.getRange("A1:J1").merge().setValue("SURAT PERINTAH BAYAR (SPB) — BAZNAS KABUPATEN BANYUMAS").setFontWeight("bold").setFontSize(12).setHorizontalAlignment("center").setBackground("#e9f5e8");
    sh.getRange("A2:J2").merge().setValue("Kategori: " + spbType + (surveyId ? " | Survey ID: " + surveyId : "")).setHorizontalAlignment("center").setFontSize(9);

    // BAGIAN 1: Pendistribusian & Pendayagunaan
    sh.getRange("A4:J4").merge().setValue("Diisi oleh Bagian Pendistribusian dan Pendayagunaan").setFontWeight("bold").setBackground("#f3f6f3");
    sh.getRange("A5:J5").merge().setValue("1. Formulir Pencairan Dana ZIS, DSKL & Lainnya").setFontWeight("bold");

    sh.getRange("A6:B6").merge().setValue("Nama / Lembaga Pemohon").setFontWeight("bold");
    sh.getRange("C6:J6").merge().setValue(": " + nama);
    sh.getRange("A7:B7").merge().setValue("Alamat").setFontWeight("bold");
    sh.getRange("C7:J7").merge().setValue(": " + alamat).setWrap(true);

    // Header tabel program / sumber dana / rekomendasi
    sh.getRange("A9:C9").merge().setValue(program).setFontWeight("bold").setBackground("#e9f5e8").setBorder(true, true, true, true, true, true);
    sh.getRange("D9:E9").merge().setValue("Sumber Dana").setFontWeight("bold").setHorizontalAlignment("center").setBackground("#e9f5e8").setBorder(true, true, true, true, true, true);
    sh.getRange("F9:J9").merge().setValue("Rekomendasi Bantuan").setFontWeight("bold").setHorizontalAlignment("center").setBackground("#e9f5e8").setBorder(true, true, true, true, true, true);

    var sumberList = ["Zakat", "ISTT", "IST", "CSR", "DSKL", "Dana Non ZIS"];
    var asnafRows = ["Fakir", "Miskin", "Amil", "Muallaf", "Riqob", "Gharim", "Ibnu Sabil", "Sabilillah"];

    sh.getRange("A10:C10").merge().setValue("Asnaf").setFontWeight("bold").setBorder(true, true, true, true, true, true);
    for (var ai = 0; ai < asnafRows.length; ai++) {
      var isAsnaf = asnaf.toLowerCase().indexOf(asnafRows[ai].toLowerCase().substring(0, 4)) >= 0;
      sh.getRange(11 + ai, 1).setValue(isAsnaf ? "☑" : "☐").setHorizontalAlignment("center").setBorder(true, true, true, true, true, true);
      sh.getRange(11 + ai, 2, 1, 2).merge().setValue(asnafRows[ai]).setBorder(true, true, true, true, true, true);
    }

    for (var si = 0; si < sumberList.length; si++) {
      var rIdx = 10 + si;
      var matchSD = sumberDana.toLowerCase() === sumberList[si].toLowerCase();
      var isTunai = matchSD && metode.toLowerCase() === "tunai" || (matchSD && metode.toLowerCase() === "cash");
      var isTrf = matchSD && !isTunai;
      sh.getRange(rIdx, 4).setValue(matchSD ? "☑" : "☐").setHorizontalAlignment("center").setBorder(true, true, true, true, true, true);
      sh.getRange(rIdx, 5).setValue(sumberList[si]).setBorder(true, true, true, true, true, true);
      sh.getRange(rIdx, 6).setValue(isTunai ? "☑" : "☐").setHorizontalAlignment("center").setBorder(true, true, true, true, true, true);
      sh.getRange(rIdx, 7).setValue("Tunai" + (isTunai && nominal ? ": Rp " + _skFormatRupiah(nominal) : "")).setBorder(true, true, true, true, true, true);
      sh.getRange(rIdx, 8).setValue(isTrf ? "☑" : "☐").setHorizontalAlignment("center").setBorder(true, true, true, true, true, true);
      sh.getRange(rIdx, 9, 1, 2).merge().setValue("Transfer" + (isTrf && nominal ? ": Rp " + _skFormatRupiah(nominal) : "")).setBorder(true, true, true, true, true, true);
    }

    sh.getRange("D16:G18").merge().setWrap(true).setValue("Catatan lain-lain:\n" + (catatan || "-")).setBorder(true, true, true, true, true, true).setVerticalAlignment("top");
    sh.getRange("H16:J18").merge().setWrap(true).setValue("Transfer / Rekening:\n" + (infoTransfer || "-")).setBorder(true, true, true, true, true, true).setVerticalAlignment("top");

    // TTD Bagian 1
    sh.getRange("A20:C20").merge().setValue("Pembuat (Maker)").setHorizontalAlignment("center").setFontWeight("bold");
    sh.getRange("D20:G20").merge().setValue("Kepala Bagian Pendistribusian dan Pendayagunaan").setHorizontalAlignment("center").setFontWeight("bold").setWrap(true);
    sh.getRange("H20:J20").merge().setValue("Wakil Ketua II\nBagian Pendistribusian dan Pendayagunaan").setHorizontalAlignment("center").setFontWeight("bold").setWrap(true);
    sh.getRange("A24:C24").merge().setValue(makerName).setHorizontalAlignment("center").setFontWeight("bold");
    sh.getRange("D24:G24").merge().setValue("Mitha Prawitha, S.TP.").setHorizontalAlignment("center").setFontWeight("bold");
    sh.getRange("H24:J24").merge().setValue("Drs. H. Abdul Munir").setHorizontalAlignment("center").setFontWeight("bold");

    // BAGIAN 2: Bagian Keuangan
    sh.getRange("A26:J26").merge().setValue("Diisi oleh Bagian Keuangan").setFontWeight("bold").setBackground("#f3f6f3");
    sh.getRange("A27:J27").merge().setValue("2. Formulir Persetujuan Realisasi Dana Bantuan").setFontWeight("bold");

    var tglSKStr = tglSK ? formatTanggalIndo(tglSK) : "___/___/20___";
    var dasarText = spbType === "Perbaznas"
      ? ("Berdasarkan Peraturan BAZNAS Kabupaten Banyumas Nomor : " + (nomorSK || "___________") + " Tanggal " + tglSKStr + " Tentang " + tentang + " dan setelah melakukan verifikasi berkas permohonan, maka Bagian Keuangan menyetujui untuk merealisasikan dana bantuan:")
      : ("Berdasarkan Keputusan Ketua Badan Amil Zakat Nasional (BAZNAS) Kabupaten Banyumas Nomor: " + (nomorSK || "____.02/SK.BAZNAS-BMS/___/20___") + " Tanggal " + tglSKStr + " Tentang " + tentang + " dan setelah melakukan verifikasi berkas permohonan bantuan, maka Bagian Keuangan menyetujui untuk merealisasikan dana bantuan:");
    sh.getRange("A28:J30").merge().setWrap(true).setValue(dasarText);

    sh.getRange("A31:J31").merge().setValue("Sebesar: Rp " + (nominal > 0 ? _skFormatRupiah(nominal) + ",-" : "_______________________")).setFontWeight("bold");
    sh.getRange("A32:J32").merge().setValue("(terbilang: " + (nominal > 0 ? terbilang(nominal) + " rupiah" : "_______________________________________________") + ")").setFontStyle("italic");
    sh.getRange("A33:J34").merge().setWrap(true).setValue("Catatan: " + (catatan || "-")).setBorder(true, true, true, true, true, true).setVerticalAlignment("top");

    // TTD Bagian 2
    sh.getRange("A36:C36").merge().setValue("Pembuat (Maker)").setHorizontalAlignment("center").setFontWeight("bold");
    sh.getRange("D36:G36").merge().setValue("Pemeriksa (Checker)").setHorizontalAlignment("center").setFontWeight("bold");
    sh.getRange("H36:J36").merge().setValue("Penyetuju (Approval)").setHorizontalAlignment("center").setFontWeight("bold");

    var finMaker = spbType === "Perbaznas" ? "Laila Mugi Harfiah, S.E." : "Gita Novita Sari, S.Si.";
    var finChecker = spbType === "Perbaznas" ? "Drs. H. M. Tohar, M.Si." : "Laila Mugi Harfiah, S.E.";
    var finApprover = spbType === "Perbaznas" ? "H. Kodir, S.H.I., M.Pd." : (spbType === ">20 Juta" ? "Khasanatul Mufidah, S.H." : "Drs. H. M. Tohar, M.Si.");

    sh.getRange("A40:C40").merge().setValue(finMaker).setHorizontalAlignment("center").setFontWeight("bold");
    sh.getRange("D40:G40").merge().setValue(finChecker).setHorizontalAlignment("center").setFontWeight("bold");
    sh.getRange("H40:J40").merge().setValue(finApprover).setHorizontalAlignment("center").setFontWeight("bold");

    sh.getRange("A42:J43").merge().setWrap(true).setFontSize(8).setValue(
      "Keterangan:\n1. Pencairan Dana Bantuan Dibawah Rp 20.000.000 Disetujui Oleh Wakil Ketua III;\n2. Pencairan Dana Bantuan Diatas Rp 20.000.000 Disetujui Oleh Ketua."
    );

    sh.setColumnWidth(1, 40);
    sh.setColumnWidth(2, 110);
    sh.setColumnWidth(3, 95);
    sh.setColumnWidth(4, 36);
    sh.setColumnWidth(5, 115);
    sh.setColumnWidth(6, 36);
    sh.setColumnWidth(7, 130);
    sh.setColumnWidth(8, 36);
    sh.setColumnWidth(9, 100);
    sh.setColumnWidth(10, 100);

    var xlsxBytes = exportSpreadsheetToXlsxBytes_(tempSS);
    var fileName = "SPB_" + sanitizeFileName_(nama) + "_" + ts + ".xlsx";
    var saveRes = saveGeneratedExcel_("SPB", nomorSK, "SPB " + spbType + " — " + nama, fileName, xlsxBytes, surveyId ? [surveyId] : [], auth.username);
    if (!saveRes.success) return saveRes;

    saveRes.message = "SPB (" + spbType + ") .xlsx berhasil dibuat & disimpan ke arsip (" + saveRes.folderDate + ").";
    return saveRes;
  } catch (e) {
    Logger.log("generateSPBExcel error: " + e.toString());
    return { success: false, message: "Gagal generate SPB Excel: " + e.toString() };
  }
}

// ============================================================
// 4. ARSIP DOKUMEN — LIST & DELETE (Foldering per Tanggal Generate)
// ============================================================
function getGeneratedDocs(token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || auth.role === "surveyor") return [];
    var sheet = getGeneratedDocsSheet_();
    if (!sheet || sheet.getLastRow() <= 1) return [];

    var data = sheet.getDataRange().getValues();
    var headers = data[0].map(function(h) { return String(h).trim(); });
    var rawDocs = [];
    var pathsToSign = [];

    for (var i = 1; i < data.length; i++) {
      var row = {};
      for (var j = 0; j < headers.length; j++) {
        var val = data[i][j];
        if (val instanceof Date) val = Utilities.formatDate(val, "Asia/Jakarta", headers[j] === "generatedDate" ? "yyyy-MM-dd" : "yyyy-MM-dd'T'HH:mm:ss'Z'");
        row[headers[j]] = String(val || "");
      }
      if (!row.id) continue;
      if (sbIsStoragePath_(row.storagePath)) pathsToSign.push(sbStripPrefix_(row.storagePath));
      rawDocs.push(row);
    }

    var signedMap = pathsToSign.length > 0 ? sbCreateSignedUrls_(pathsToSign, 3600) : {};
    return rawDocs.map(function(d) {
      var p = sbStripPrefix_(d.storagePath);
      d.downloadUrl = signedMap[p] || "";
      return d;
    }).reverse();
  } catch (e) {
    Logger.log("getGeneratedDocs error: " + e.toString());
    return [];
  }
}

function deleteGeneratedDoc(docId, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || auth.role !== "superadmin") {
      return { success: false, message: "Hanya Superadmin yang bisa menghapus arsip dokumen." };
    }
    var sheet = getGeneratedDocsSheet_();
    if (!sheet || sheet.getLastRow() <= 1) return { success: false, message: "Arsip kosong." };
    var data = sheet.getDataRange().getValues();
    for (var i = data.length - 1; i >= 1; i--) {
      if (String(data[i][0]) === String(docId)) {
        var sp = String(data[i][6] || "");
        if (sbIsStoragePath_(sp)) sbDeleteFiles_([sbStripPrefix_(sp)]);
        sheet.deleteRow(i + 1);
        return { success: true, message: "Arsip dokumen berhasil dihapus." };
      }
    }
    return { success: false, message: "Dokumen tidak ditemukan." };
  } catch (e) {
    return { success: false, message: "Error: " + e.toString() };
  }
}
