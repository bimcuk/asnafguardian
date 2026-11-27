// ============================================================
// STAGE 6 OPSI 1: GENERATE SK — Doc (Pengantar) + Spreadsheet (Lampiran)
// v7: Spreadsheet layout persis sesuai template TEMP1 + TEMP2
// ============================================================
var SK_TEMPLATE_ID = "1FJNWP0LrZxVjJTCHaRNMjWZgdO3U3eNxNxBwpWw0QKI";

// === DATASET DROPDOWN (sudah disesuaikan user) ===
var DS_BIDANG_PROGRAM = [
  "1. Banyumas Sejahtera",
  "2. Banyumas Cerdas",
  "3. Banyumas Sehat",
  "4. Banyumas Takwa",
  "5. Banyumas Peduli",
  "6. Penyaluran Hak Amil BAZNAS & UPZ"
];

var DS_SUB_PROGRAM = [
  "1.1 - Program Pemberdayaan Peternak / Kelompok Ternak",
  "1.2 - Bantuan Modal Usaha",
  "1.3 - Bantuan Infrastruktur Pelatihan Keterampilan Kerja/Usaha",
  "1.4 - Bantuan Pengembangan Usaha",
  "1.5 - Program Santripreneur",
  "1.6 - Program Pemberdayaan Retail (Z-Mart)",
  "1.7 - Program ZCoffee",
  "1.8 - Program Pemberdayaan Retail Bengkel (Z-Auto)",
  "1.9 - Pembiayaan Zakat Mikro",
  "1.10 - Bantuan Pengembangan Pemasaran Usaha  (ISTT)",
  "1.11 - Optimasi dan Pemasaran Produk Usaha",
  "1.12 - Bantuan Infrastruktur Pelatihan Keterampilan Kerja/Usaha  (ISTT)",
  "1.13 - (UPZ) Bantuan Pengembangan Usaha",
  "1.14 - (UPZ) Bantuan Modal Usaha",
  "1.15 - (UPZ) Bantuan Infrastruktur Pelatihan Keterampilan Kerja/Usaha",
  "1.16 - (UPZ) Program Santripreneur",
  "1.17 - Penyaluran Tidak Langsung (BBM Survey)",
  "1.18 - Penyaluran Tidak Langsung (Konsumsi)",
  "1.19 - Penyaluran Tidak Langsung (Kegiatan Pendampingan Mustahik)",
  "1.20 - Penyaluran Tidak Langsung (Operasional Pelatihan Mustahik Binaan)",
  "2.1 - Bantuan Infrastruktur Pendidikan",
  "2.2 - Program Pembinaan dan Pengembangan Karakter dan Kompetensi",
  "2.3 - Bantuan Pendidikan Tinggi Dalam Negeri",
  "2.4 - Beasiswa Pendidikan Tinggi Dalam Negeri",
  "2.5 - Bantuan Infrastruktur Pendidikan  (Madrasah Layak Belajar)",
  "2.6 - Bantuan Pendidikan Dasar dan Menengah",
  "2.7 - Bantuan Pendidikan Dasar dan Menengah | Infak/Sedekah Tidak Terikat",
  "2.8 - (UPZ) Bantuan Pendidikan Dasar dan Menengah",
  "2.9 - (UPZ) Bantuan Infrastruktur Pendidikan",
  "2.10 - (UPZ) Program Pembinaan dan Pengembangan Karakter dan Kompetensi",
  "2.11 - Penyaluran Tidak Langsung (BBM Survey)",
  "2.12 - Penyaluran Tidak Langsung (Konsumsi)",
  "3.1 - Bantuan Sanitasi",
  "3.2 - Bantuan Operasional Fasilitas Kesehatan",
  "3.3 - Bantuan Infrastruktur Fasilitas Kesehatan",
  "3.4 - Pencegahan dan Penanggulangan Stunting",
  "3.5 - Bantuan Penyediaan Air Bersih",
  "3.6 - Bantuan Pengobatan",
  "3.7 - Bantuan Transportasi dan/atau Akomodasi Pasien",
  "3.8 - Pencegahan dan Penanggulangan Stunting | Infak/Sedekah Terikat Kas",
  "3.9 - Bantuan Infrastruktur Fasilitas Kesehatan  (RSB)",
  "3.10 - (UPZ) Bantuan Pengobatan",
  "3.11 - (UPZ) Bantuan Infrastruktur Fasilitas Kesehatan",
  "3.12 - (UPZ) Pencegahan dan Penanggulangan Stunting",
  "3.13 - (UPZ) Bantuan Operasional Fasilitas Kesehatan",
  "3.14 - (UPZ) Pencegahan dan Penanggulangan Stunting | Infak/Sedekah Tidak Terikat",
  "3.15 - Penyaluran Tidak Langsung  (Mobil Layanan Kesehatan)",
  "3.16 - Penyaluran Tidak Langsung  (BBM Survey)",
  "3.17 - Penyaluran Tidak Langsung  (Konsumsi)",
  "4.1 - Program Pembinaan, Pendampingan, dan Advokasi Mualaf Asnaf Mualaf",
  "4.2 - Bantuan Sarana Dakwah",
  "4.3 - Bantuan Kafalah/Mukafaah Dai",
  "4.4 - Bantuan Perlengkapan Ibadah",
  "4.5 - Bantuan Syiar Dakwah",
  "4.6 - Bantuan Renovasi/Operasional pada Masjid/Mushola/Yayasan",
  "4.7 - Pengembangan Kebijakan Publik dan Kajian Strategis",
  "4.8 - Bantuan Sarana Dakwah | Infak/Sedekah Tidak Terikat",
  "4.9 - Bantuan Renovasi/Operasional pada Masjid/Mushola/Yayasan | Infak/Sedekah Tidak Terikat",
  "4.10 - (UPZ) Bantuan Kafalah/Mukafaah Dai Asnaf Miskin",
  "4.11 - (UPZ) Bantuan Kafalah/Mukafaah Dai Asnaf Fiisabilillah",
  "4.12 - (UPZ) Bantuan Renovasi/Operasional pada Masjid/Mushola/Yayasan",
  "4.13 - Penyaluran Tidak Langsung Asnaf Fiisabilillah",
  "5.1 - Bantuan Penyaluran Fitrah Asnaf Fakir",
  "5.2 - Bantuan Penyaluran Kurban",
  "5.3 - Bantuan Makanan | Fidyah",
  "5.4 - Bantuan Biaya Hidup",
  "5.5 - Bantuan Makanan Asnaf Ibnu Sabil",
  "5.6 - Bantuan Pelunasan Utang",
  "5.7 - Rumah Tinggal Layak Huni",
  "5.8 - Respon Darurat Bencana",
  "5.9 - Pengurangan Risiko Bencana",
  "5.10 - Bantuan Makanan (Sembako)",
  "5.11 - Bantuan Makanan (Santunan)",
  "5.12 - Rumah Tinggal Layak Huni | Dana Hibah Perusahaan/TJSL/CSR Kas",
  "5.13 - Bantuan Makanan | Infak/Sedekah Terikat Natura",
  "5.14 - Program Membasuh Luka Palestina | Infak/Sedekah Terikat Kas Program SDI",
  "5.15 - (UPZ) Bantuan Makanan (Sambako UPZ)",
  "5.16 - (UPZ) Bantuan Makanan (Santunan Fakmis UPZ)",
  "6.1 - Hak Amil Reguler",
  "6.2 - Donasi Amil Operasional"
];

var DS_ASNAF = [
  "1. Fakir",
  "2. Miskin",
  "3. Amil",
  "4. Muallaf",
  "5. Riqab",
  "6. Gharimin",
  "7. Fisabilillah",
  "8. Ibnu Sabil"
];

/**
 * generateSKDoc(surveyIds, skData, username)
 * v7: Output = Google Doc (pengantar) + Google Spreadsheet (TEMP1 + TEMP2 layout)
 */
function generateSKDoc(surveyIds, skData, username, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || ["admin1","superadmin"].indexOf(auth.role) < 0)
      return { success:false, message:"Sesi tidak valid atau role tidak berhak membuat SK." };
    username = auth.username;
    Logger.log("generateSKDoc v7 called: ids=" + JSON.stringify(surveyIds));

    surveyIds = surveyIds || [];
    username  = username  || "unknown";
    skData    = skData    || {};
    var nomor    = skData.nomor    || "";
    var tanggal  = skData.tanggal  || "";
    var tglRapat = skData.tglRapat || "";
    var periode  = skData.periode  || "";
    var nominal  = parseInt(skData.nominal) || 0;

    if (!Array.isArray(surveyIds) || surveyIds.length === 0)
      return { success: false, message: "Tidak ada survey yang dipilih" };
    surveyIds = surveyIds.map(function(id) { return String(id); });

    // === GET SURVEY DATA ===
    var ss    = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("Surveys");
    if (!sheet) return { success: false, message: "Sheet tidak ditemukan" };

    var data    = sheet.getDataRange().getValues();
    var headers = data[0].map(function(h) { return String(h).trim(); });
    var colIndex = {};
    for (var c = 0; c < headers.length; c++) colIndex[headers[c]] = c;

    var selectedSurveys = [];
    var idColIdx = colIndex["id"];
    var stageColCheck = (colIndex["workflowStage"] !== undefined) ? colIndex["workflowStage"] : colIndex["currentStage"];
    var statusColCheck = colIndex["status"];
    if (idColIdx === undefined) return { success: false, message: "Kolom 'id' tidak ditemukan" };

    for (var i = 1; i < data.length; i++) {
      if (surveyIds.indexOf(String(data[i][idColIdx])) >= 0) {
        var curStg = stageColCheck !== undefined ? (parseInt(data[i][stageColCheck], 10) || 2) : 6;
        var curStat = statusColCheck !== undefined ? String(data[i][statusColCheck] || "").toLowerCase() : "";
        if (curStg !== 6 || curStat === "ditolak") {
          return { success: false, message: "Survey " + data[i][idColIdx] + " tidak berada di tahap Pembuatan SK (Tahap 6) atau berstatus ditolak." };
        }
        var sv = {};
        for (var c = 0; c < headers.length; c++) sv[headers[c]] = data[i][c];
        sv._rowNum = i + 1;
        selectedSurveys.push(sv);
      }
    }
    if (selectedSurveys.length === 0)
      return { success: false, message: "Tidak ada survey ditemukan" };

    var N = selectedSurveys.length;

    // === FOLDERS ===
    var folder   = _skGetAGRoot();
    var skFolder = _skGetOrCreateFolder(folder, "SK Documents");
    var nomorClean = (nomor || "DRAFT").replace(/[\/\\]/g, "_");
    var timestamp  = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyyMMdd_HHmmss");

    // === FORMAT DATES ===
    var tglSKFormatted    = tanggal  ? formatTanggalIndo(tanggal)  : "{INPUT MANUAL}";
    var tglRapatFormatted = tglRapat ? formatTanggalIndo(tglRapat) : "{isi manual}";
    var periodeFormatted  = periode  || "{isi manual}";

    // ================================================================
    // PART 1: GOOGLE DOC — SK PENGANTAR
    // ================================================================
    var templateDoc = DriveApp.getFileById(SK_TEMPLATE_ID);
    var copy = templateDoc.makeCopy("SK_" + nomorClean + "_" + timestamp, skFolder);
    var doc  = DocumentApp.openById(copy.getId());
    var body = doc.getBody();
    copy.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT);

    body.replaceText("Pada Tanggal\\s*:\\s*\\{INPUT MANUAL\\}", "Pada Tanggal : " + tglRapatFormatted);
    if (nomor) {
      body.replaceText("Nomor\\s*:\\s*\\{INPUT MANUAL\\}", "Nomor :  " + nomor);
      body.replaceText("\\{SAMA DENGAN NOMER DI ATAS\\}", nomor);
    }
    body.replaceText("periode tanggal \\{isi manual\\}", "periode tanggal " + periodeFormatted);
    body.replaceText("tanggal \\{isi manual\\} Tentang", "tanggal " + tglRapatFormatted + " Tentang");
    if (nominal > 0) {
      body.replaceText("Rp\\.?\\s*\\{isi manual\\}", "Rp " + _skFormatRupiah(nominal) + ",-");
      body.replaceText("\\(terbilang auto mengikuti nominal\\)", "(" + terbilang(nominal) + " rupiah)");
    }
    body.replaceText("\\{isi manual angka\\}", String(N));
    body.replaceText("\\(terbilang auto mengikuti angka\\)", "(" + terbilang(N) + ")");
    body.replaceText("\\{INPUT MANUAL\\}", nomor || "{INPUT MANUAL}");

    // Remove LAMPIRAN section from Doc
    var numCh = body.getNumChildren();
    var lamIdx = -1;
    for (var i = 0; i < numCh; i++) {
      var txt = "";
      try { txt = body.getChild(i).asText().getText(); } catch(e) {
        try { txt = body.getChild(i).editAsText().getText(); } catch(e2) {}
      }
      if (txt.indexOf("LAMPIRAN") >= 0) { lamIdx = i; break; }
    }
    if (lamIdx >= 0) {
      for (var i = body.getNumChildren() - 1; i >= lamIdx; i--)
        try { body.removeChild(body.getChild(i)); } catch(e) {}
    }
    var tables = body.getTables();
    for (var t = tables.length - 1; t >= 0; t--) {
      try { var fc = tables[t].getRow(0).getCell(0).getText().trim();
        if (fc === "NO" || fc === "1") body.removeChild(tables[t]);
      } catch(e) {}
    }
    doc.saveAndClose();
    var docUrl = "https://docs.google.com/document/d/" + copy.getId() + "/edit";

    // ================================================================
    // PART 2: SPREADSHEET — TEMP1 (Lampiran) + TEMP2 (Persetujuan)
    // ================================================================
    var newSS  = SpreadsheetApp.create("Lampiran_SK_" + nomorClean + "_" + timestamp);
    var ssFile = DriveApp.getFileById(newSS.getId());
    skFolder.addFile(ssFile);
    try { DriveApp.getRootFolder().removeFile(ssFile); } catch(e) {}
    ssFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT);

    // --- Dataset sheet ---
    var dsSheet = newSS.insertSheet("Dataset");
    dsSheet.getRange(1,1).setValue("Bidang Program");
    dsSheet.getRange(1,2).setValue("Jenis Sub Program");
    dsSheet.getRange(1,3).setValue("Asnaf");
    for (var d = 0; d < DS_BIDANG_PROGRAM.length; d++) dsSheet.getRange(d+2,1).setValue(DS_BIDANG_PROGRAM[d]);
    for (var d = 0; d < DS_SUB_PROGRAM.length; d++)   dsSheet.getRange(d+2,2).setValue(DS_SUB_PROGRAM[d]);
    for (var d = 0; d < DS_ASNAF.length; d++)          dsSheet.getRange(d+2,3).setValue(DS_ASNAF[d]);
    dsSheet.getRange(1,1,1,3).setFontWeight("bold");
    var rngBP = dsSheet.getRange(2, 1, DS_BIDANG_PROGRAM.length, 1);
    var rngSP = dsSheet.getRange(2, 2, DS_SUB_PROGRAM.length, 1);
    var rngAS = dsSheet.getRange(2, 3, DS_ASNAF.length, 1);

    // ============================
    // TEMP1: Sheet "Lampiran"
    // ============================
    var t1 = newSS.getSheetByName("Sheet1") || newSS.getActiveSheet();
    t1.setName("Lampiran");
    _buildTEMP1(t1, selectedSurveys, nomor, tglSKFormatted, rngBP, rngSP, rngAS);

    // ============================
    // TEMP2: Sheet "Persetujuan per Program"
    // ============================
    var t2 = newSS.insertSheet("Persetujuan per Program");
    _buildTEMP2(t2, selectedSurveys, tglRapatFormatted, rngBP, rngSP, rngAS);

    SpreadsheetApp.flush();
    var sheetUrl = newSS.getUrl();

    // ================================================================
    // PART 3: ADVANCE SURVEYS → STAGE 7
    // ================================================================
    var stageCol  = (colIndex["workflowStage"] !== undefined) ? colIndex["workflowStage"] : colIndex["currentStage"];
    var wfDataCol = colIndex["workflowData"];
    var statusCol = colIndex["status"];

    if (stageCol !== undefined) {
      for (var m = 0; m < N; m++) {
        var rowNum = selectedSurveys[m]._rowNum;
        var wfData = {};
        try { wfData = JSON.parse(String(wfDataCol !== undefined ? (data[rowNum-1][wfDataCol] || "{}") : "{}")); } catch(e) { wfData = {}; }
        if (!wfData.history) wfData.history = [];
        wfData.history.push({ stage:6, newStage:7, by:username, at:new Date().toISOString(),
          data:{ status:"SK Selesai", notes:"SK — "+N+" pemohon — "+(nomor||"DRAFT") }});
        wfData.pembuatan_sk = { status:"SK Selesai", notes:"SK — "+N+" pemohon — "+(nomor||"DRAFT"), by:username, at:new Date().toISOString() };
        sheet.getRange(rowNum, stageCol+1).setValue(7);
        if (statusCol !== undefined)  sheet.getRange(rowNum, statusCol+1).setValue("in_progress");
        if (wfDataCol !== undefined)  sheet.getRange(rowNum, wfDataCol+1).setValue(JSON.stringify(wfData));
      }
    }

    Logger.log("generateSKDoc v7 OK: doc=" + docUrl + " sheet=" + sheetUrl);
    return { success:true, docUrl:docUrl, sheetUrl:sheetUrl, count:N };

  } catch(e) {
    Logger.log("generateSKDoc error: " + e.toString());
    return { success:false, message:e.toString() };
  }
}


// ============================================================
// _buildTEMP1 — Sheet "Lampiran" (layout sesuai template TEMP1)
// Kolom B-P (15 kolom). Kolom A kosong (spacer).
// ============================================================
function _buildTEMP1(sh, surveys, nomor, tglSK, rngBP, rngSP, rngAS) {
  var N = surveys.length;

  // --- Header kanan atas ---
  sh.getRange(15,14).setValue("LAMPIRAN");
  sh.getRange(16,14).setValue("KEPUTUSAN KETUA BADAN AMIL ZAKAT NASIONAL (BAZNAS) KABUPATEN BANYUMAS");
  sh.getRange(17,14).setValue("NOMOR " + nomor);
  sh.getRange(18,14).setValue("TENTANG PENTASHARUFAN BANTUAN DANA ZIS BAZNAS KABUPATEN BANYUMAS KEPADA MUSTAHIK");
  sh.getRange(15,14,4,1).setFontWeight("bold");

  // --- Judul kiri ---
  sh.getRange(20,2).setValue("DAFTAR NAMA PENERIMA");
  sh.getRange(21,2).setValue("PENTASHARUFAN BANTUAN DANA ZIS BAZNAS KABUPATEN BANYUMAS KEPADA MUSTAHIK");
  sh.getRange(22,2).setValue("TAHUN 2026");
  sh.getRange(20,2,3,1).setFontWeight("bold");

  // --- Tabel header (row 24-26) ---
  var HR = 24, SR = 25, NR = 26, DR = 27;

  // Row 24: main headers
  sh.getRange(HR,2).setValue("NO");
  sh.getRange(HR,3).setValue("DATA MUSTAHIK");
  sh.getRange(HR,8).setValue("Bidang Program");
  sh.getRange(HR,9).setValue("Jenis Sub Program");
  sh.getRange(HR,10).setValue("Asnaf");
  sh.getRange(HR,11).setValue("Volume");
  sh.getRange(HR,13).setValue("SUMBER DANA");
  sh.getRange(HR,16).setValue("JUMLAH");

  // Merge main header spans
  sh.getRange(HR,3,1,5).merge();   // DATA MUSTAHIK: C-G
  sh.getRange(HR,11,1,2).merge();  // Volume: K-L
  sh.getRange(HR,13,1,3).merge();  // SUMBER DANA: M-O

  // Merge vertikal (row 24-25) untuk kolom yg gak punya sub-header
  sh.getRange(HR,2,2,1).merge();   // NO
  sh.getRange(HR,8,2,1).merge();   // Bidang Program
  sh.getRange(HR,9,2,1).merge();   // Jenis Sub Program
  sh.getRange(HR,10,2,1).merge();  // Asnaf
  sh.getRange(HR,16,2,1).merge();  // JUMLAH

  // Row 25: sub-headers
  sh.getRange(SR,3).setValue("NAMA");
  sh.getRange(SR,4).setValue("DESA");
  sh.getRange(SR,5).setValue("RT");
  sh.getRange(SR,6).setValue("RW");
  sh.getRange(SR,7).setValue("KECAMATAN");
  sh.getRange(SR,11).setValue("Kelompok");
  sh.getRange(SR,12).setValue("Orang");
  sh.getRange(SR,13).setValue("ZAKAT");
  sh.getRange(SR,14).setValue("ISTT");
  sh.getRange(SR,15).setValue("IST");

  // Row 26: column numbers 1-15
  for (var cn = 1; cn <= 15; cn++) sh.getRange(NR, cn+1).setValue(cn);

  // Style header area (B24:P26)
  sh.getRange(HR,2,3,15).setFontWeight("bold").setHorizontalAlignment("center")
    .setBorder(true,true,true,true,true,true)
    .setVerticalAlignment("middle").setWrap(true);

  // --- Data rows ---
  for (var s = 0; s < N; s++) {
    var sv = surveys[s];
    var pr = _parseSurveyAddress(sv);
    var nama = sv.pemohonNama || sv.namaKelompok || sv.namaLembaga || "-";
    // B-P = cols 2-16
    sh.getRange(DR+s, 2, 1, 15).setValues([[
      s+1, nama, pr.desa, pr.rt, pr.rw, pr.kecamatan,
      "", "", "", "", "", "", "", "", ""
    ]]);
  }
  if (N > 0) sh.getRange(DR,2,N,15).setBorder(true,true,true,true,true,true);

  // --- TOTAL row ---
  var TR = DR + N;
  sh.getRange(TR,2).setValue("TOTAL");
  sh.getRange(TR,2,1,15).setFontWeight("bold").setBorder(true,true,true,true,true,true);
  // SUM formulas: K(11)=Kelompok, L(12)=Orang, M(13)=ZAKAT, N(14)=ISTT, O(15)=IST, P(16)=JUMLAH
  if (N > 0) {
    var sumMap = {11:"K",12:"L",13:"M",14:"N",15:"O",16:"P"};
    for (var col in sumMap) {
      var c = parseInt(col);
      sh.getRange(TR,c).setFormula("=SUM("+sumMap[col]+DR+":"+sumMap[col]+(TR-1)+")");
    }
  }

  // --- Tanda tangan ---
  sh.getRange(TR+2,13).setValue("Purwokerto, " + tglSK);
  sh.getRange(TR+3,13).setValue("Badan Amil Zakat Nasional");
  sh.getRange(TR+4,13).setValue("Kabupaten Banyumas");
  sh.getRange(TR+5,13).setValue("Ketua,");
  sh.getRange(TR+9,13).setValue("Khasanatul Mufidah, S.H.");

  // --- Dropdown validations ---
  if (N > 0) {
    sh.getRange(DR,8,N,1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(rngBP,true).setAllowInvalid(true).build());
    sh.getRange(DR,9,N,1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(rngSP,true).setAllowInvalid(true).build());
    sh.getRange(DR,10,N,1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(rngAS,true).setAllowInvalid(true).build());
  }

  for (var c = 2; c <= 16; c++) sh.autoResizeColumn(c);
}


// ============================================================
// _buildTEMP2 — Sheet "Persetujuan per Program" (layout sesuai template TEMP2)
// Kolom A-Q (17 kolom).
// ============================================================
function _buildTEMP2(sh, surveys, tglRapat, rngBP, rngSP, rngAS) {
  var N = surveys.length;

  // --- Judul ---
  sh.getRange(6,1).setValue("DAFTAR PERMOHONAN PERSETUJUAN CALON PENERIMA");
  sh.getRange(7,1).setValue("PENTASHARUFAN BANTUAN DANA ZIS BAZNAS KABUPATEN BANYUMAS KEPADA MUSTAHIK");
  sh.getRange(8,1).setValue("TAHUN 2026");
  sh.getRange(6,1,3,1).setFontWeight("bold");

  // --- Label bidang & tanggal rapat ---
  sh.getRange(10,2).setValue("{isi bidang program}");
  sh.getRange(10,15).setValue("Persetujuan Rapat Pimpinan tanggal " + tglRapat);
  sh.getRange(10,2).setFontWeight("bold");
  sh.getRange(10,15).setFontWeight("bold");

  // --- Tabel header (row 11-13) ---
  var HR = 11, SR = 12, NR = 13, DR = 14;

  // Row 11: main headers
  sh.getRange(HR,1).setValue("NO");
  sh.getRange(HR,2).setValue("DATA MUSTAHIK");
  sh.getRange(HR,7).setValue("Bidang Program");
  sh.getRange(HR,8).setValue("Jenis Sub Program");
  sh.getRange(HR,9).setValue("Asnaf");
  sh.getRange(HR,10).setValue("Volume");
  sh.getRange(HR,12).setValue("RENCANA NOMINAL BANTUAN");
  sh.getRange(HR,13).setValue("SUMBER DANA");
  sh.getRange(HR,14).setValue("STATUS SURVEY");
  sh.getRange(HR,15).setValue("KETERANGAN");
  sh.getRange(HR,16).setValue("REKOMENDASI");
  sh.getRange(HR,17).setValue("PERSETUJUAN");

  // Merge spans
  sh.getRange(HR,2,1,5).merge();   // DATA MUSTAHIK: B-F
  sh.getRange(HR,10,1,2).merge();  // Volume: J-K

  // Merge vertikal (row 11-12)
  sh.getRange(HR,1,2,1).merge();   // NO
  sh.getRange(HR,7,2,1).merge();   // Bidang Program
  sh.getRange(HR,8,2,1).merge();   // Jenis Sub Program
  sh.getRange(HR,9,2,1).merge();   // Asnaf
  sh.getRange(HR,12,2,1).merge();  // RENCANA NOMINAL
  sh.getRange(HR,13,2,1).merge();  // SUMBER DANA
  sh.getRange(HR,14,2,1).merge();  // STATUS SURVEY
  sh.getRange(HR,15,2,1).merge();  // KETERANGAN
  sh.getRange(HR,16,2,1).merge();  // REKOMENDASI
  sh.getRange(HR,17,2,1).merge();  // PERSETUJUAN

  // Row 12: sub-headers
  sh.getRange(SR,2).setValue("NAMA");
  sh.getRange(SR,3).setValue("DESA");
  sh.getRange(SR,4).setValue("RT");
  sh.getRange(SR,5).setValue("RW");
  sh.getRange(SR,6).setValue("KECAMATAN");
  sh.getRange(SR,10).setValue("Kelompok");
  sh.getRange(SR,11).setValue("Orang");

  // Row 13: column numbers 1-17
  for (var cn = 1; cn <= 17; cn++) sh.getRange(NR,cn).setValue(cn);

  // Style header (A11:Q13)
  sh.getRange(HR,1,3,17).setFontWeight("bold").setHorizontalAlignment("center")
    .setBorder(true,true,true,true,true,true)
    .setVerticalAlignment("middle").setWrap(true);

  // --- Data rows ---
  for (var s = 0; s < N; s++) {
    var sv = surveys[s];
    var pr = _parseSurveyAddress(sv);
    var nama = sv.pemohonNama || sv.namaKelompok || sv.namaLembaga || "-";
    // A-Q = cols 1-17
    sh.getRange(DR+s, 1, 1, 17).setValues([[
      s+1, nama, pr.desa, pr.rt, pr.rw, pr.kecamatan,
      "", "", "", "", "", "", "", "", "", "", ""
    ]]);
  }
  if (N > 0) sh.getRange(DR,1,N,17).setBorder(true,true,true,true,true,true);

  // --- TOTAL row ---
  var TR = DR + N;
  sh.getRange(TR,1).setValue("TOTAL");
  sh.getRange(TR,1,1,17).setFontWeight("bold").setBorder(true,true,true,true,true,true);
  // SUM: J(10)=Kelompok, K(11)=Orang, L(12)=RENCANA NOMINAL
  if (N > 0) {
    var sumMap2 = {10:"J",11:"K",12:"L"};
    for (var col in sumMap2) {
      var c = parseInt(col);
      sh.getRange(TR,c).setFormula("=SUM("+sumMap2[col]+DR+":"+sumMap2[col]+(TR-1)+")");
    }
  }

  // --- Dropdown validations ---
  if (N > 0) {
    sh.getRange(DR,7,N,1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(rngBP,true).setAllowInvalid(true).build());
    sh.getRange(DR,8,N,1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(rngSP,true).setAllowInvalid(true).build());
    sh.getRange(DR,9,N,1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(rngAS,true).setAllowInvalid(true).build());
  }

  for (var c = 1; c <= 17; c++) sh.autoResizeColumn(c);
}


// ============================================================
// HELPER: Parse survey address fields (supports comma-separated & legacy " | ")
// ============================================================
function _parseSurveyAddress(sv) {
  var desa = "", rt = "", rw = "", kecamatan = "";
  var alamat = String(sv.pemohonAlamat || "").trim();

  if (sv.alamatDesa) desa = String(sv.alamatDesa);
  if (sv.alamatRT) rt = String(sv.alamatRT);
  if (sv.alamatRW) rw = String(sv.alamatRW);
  if (sv.alamatKecamatan) kecamatan = String(sv.alamatKecamatan);

  if (!desa && !rt && !rw && !kecamatan && alamat) {
    if (alamat.indexOf(" | ") >= 0) {
      var p = alamat.split(" | ");
      rt = p[1] || "";
      rw = p[2] || "";
      desa = p[3] || "";
      kecamatan = p[4] || "";
    } else {
      var parts = alamat.split(",");
      var fallbackDesa = "";
      for (var i = 0; i < parts.length; i++) {
        var seg = parts[i].trim();
        if (/^RT\b/i.test(seg)) rt = seg.replace(/^RT\.?\s*/i, "").trim();
        else if (/^RW\b/i.test(seg)) rw = seg.replace(/^RW\.?\s*/i, "").trim();
        else if (/^(Kel\/Desa|Kel\.?|Desa)\b/i.test(seg)) desa = seg.replace(/^(Kel\/Desa|Kel\.?|Desa)\s*/i, "").trim();
        else if (/^(Kec\.?|Kecamatan)\b/i.test(seg)) kecamatan = seg.replace(/^(Kec\.?|Kecamatan)\s*/i, "").trim();
        else if (!/^(Kab\.?|Kabupaten)\b/i.test(seg) && !fallbackDesa) fallbackDesa = seg;
      }
      if (!desa) desa = fallbackDesa || alamat;
    }
  }

  return { desa:desa, rt:rt, rw:rw, kecamatan:kecamatan };
}


// ============================================================
// HELPERS (jangan hapus — dipakai oleh generateSK & generateDokPersetujuan)
// ============================================================

function _skFormatRupiah(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function formatTanggalIndo(dateStr) {
  if (!dateStr) return "";
  var bulan = ["Januari","Februari","Maret","April","Mei","Juni",
               "Juli","Agustus","September","Oktober","November","Desember"];
  var parts = String(dateStr).split("-");
  if (parts.length !== 3) return String(dateStr);
  return parseInt(parts[2]) + " " + (bulan[parseInt(parts[1])-1] || "") + " " + parts[0];
}

function terbilang(angka) {
  var b = ["","satu","dua","tiga","empat","lima","enam","tujuh","delapan","sembilan","sepuluh","sebelas"];
  if (angka < 12) return b[angka];
  if (angka < 20) return terbilang(angka-10) + " belas";
  if (angka < 100) return terbilang(Math.floor(angka/10)) + " puluh" + (angka%10 ? " "+terbilang(angka%10) : "");
  if (angka < 200) return "seratus" + (angka%100 ? " "+terbilang(angka%100) : "");
  if (angka < 1000) return terbilang(Math.floor(angka/100)) + " ratus" + (angka%100 ? " "+terbilang(angka%100) : "");
  if (angka < 2000) return "seribu" + (angka%1000 ? " "+terbilang(angka%1000) : "");
  if (angka < 1e6) return terbilang(Math.floor(angka/1000)) + " ribu" + (angka%1000 ? " "+terbilang(angka%1000) : "");
  if (angka < 1e9) return terbilang(Math.floor(angka/1e6)) + " juta" + (angka%1e6 ? " "+terbilang(angka%1e6) : "");
  if (angka < 1e12) return terbilang(Math.floor(angka/1e9)) + " miliar" + (angka%1e9 ? " "+terbilang(angka%1e9) : "");
  return terbilang(Math.floor(angka/1e12)) + " triliun" + (angka%1e12 ? " "+terbilang(angka%1e12) : "");
}

function _skGetAGRoot() {
  var folders = DriveApp.getFoldersByName("ASNAF GUARDIAN - Documents");
  if (folders.hasNext()) return folders.next();
  return DriveApp.createFolder("ASNAF GUARDIAN - Documents");
}

function _skGetOrCreateFolder(parent, name) {
  var folders = parent.getFoldersByName(name);
  if (folders.hasNext()) return folders.next();
  return parent.createFolder(name);
}
