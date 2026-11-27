var SPREADSHEET_ID = "1iujAvkdXCDGD9u6cDrK9MNlIxGCORlvXdcJgiSwktRY";

// Workflow stage definitions
var STAGES = {
  1:{id:1,key:"survey_input",label:"Survey Input",role:"surveyor"},
  2:{id:2,key:"menunggu_review",label:"Menunggu Review",role:"admin1"},
  3:{id:3,key:"review_pic",label:"Review PIC",role:"admin1"},
  4:{id:4,key:"review_kabid",label:"Review Kabid",role:"admin2"},
  5:{id:5,key:"rapat_pimpinan",label:"Rapat Pimpinan",role:"admin1"},
  6:{id:6,key:"pembuatan_sk",label:"Pembuatan SK",role:"admin1"},
  7:{id:7,key:"pembuatan_spb",label:"Pembuatan SPB",role:"admin1"},
  8:{id:8,key:"pengajuan_pencairan",label:"Pengajuan Pencairan",role:"kasir"},
  9:{id:9,key:"pencairan",label:"Pencairan",role:"keuangan"},
  10:{id:10,key:"persiapan_pentasharufan",label:"Persiapan Pentasharufan",role:"kasir"},
  11:{id:11,key:"pentasharufan",label:"Pentasharufan",role:"kasir"}
};

function normFormCode_(code) {
  var s = String(code || "").trim();
  if (s.length === 1) s = "0" + s;
  return s;
}

function sanitizeFileName_(name) {
  return String(name || "file").replace(/[^a-zA-Z0-9._-]/g, "_").substring(0, 120);
}

// ===== SETUP =====
// Catatan: Akun pengguna (Users) sekarang dikelola sepenuhnya di Supabase Auth + tabel public.profiles.
function setupSheets_() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);

  var surveysSheet = ss.getSheetByName("Surveys");
  if (!surveysSheet) {
    surveysSheet = ss.insertSheet("Surveys");
    surveysSheet.appendRow([
      "id","timestamp","surveyor","formTypeCode","formTypeName",
      "workflowStage","status",
      "surveyDate","officerName",
      "pemohonNama","pemohonNIK","pemohonTempatTglLahir","pemohonJenisKelamin",
      "pemohonAlamat","pemohonPekerjaan","pemohonNoTelp","pemohonNamaPemilikTelp",
      "namaKelompok","namaKetuaKelompok","namaLembaga","jabatanDalamLembaga",
      "kronologi","kendala","usahaYangDilakukan",
      "mengenalBaznas","kelengkapanPersyaratan",
      "skoringData","totalScore","formSpecificData",
      "hasilAnalisis","rekomendasi",
      "signatureSurveyor","signaturePemohon",
      "latitude","longitude","locationAddress",
      "workflowData"
    ]);
  }

  var locSheet = ss.getSheetByName("Locations");
  if (!locSheet) {
    locSheet = ss.insertSheet("Locations");
    locSheet.appendRow(["timestamp","username","latitude","longitude","accuracy"]);
  }

  var assignSheet = ss.getSheetByName("Assignments");
  if (!assignSheet) {
    assignSheet = ss.insertSheet("Assignments");
    assignSheet.appendRow(["id","timestamp","surveyorUsername","address","notes","scheduledDate","status","latitude","longitude","assignedBy","completedAt"]);
  }

  var groupSheet = ss.getSheetByName("GroupMembers");
  if (!groupSheet) {
    groupSheet = ss.insertSheet("GroupMembers");
    groupSheet.appendRow(["surveyId","nama","alamat","pekerjaan","penghasilan","keterangan"]);
  }

  var filesSheet = ss.getSheetByName("Files");
  if (!filesSheet) {
    filesSheet = ss.insertSheet("Files");
    filesSheet.appendRow(["surveyId","fileName","fileType","mimeType","storagePath","fileUrl","timestamp"]);
  }

  var genDocsSheet = ss.getSheetByName("GeneratedDocs");
  if (!genDocsSheet) {
    genDocsSheet = ss.insertSheet("GeneratedDocs");
    genDocsSheet.appendRow(["id","generatedDate","docType","nomor","title","fileName","storagePath","surveyIds","createdBy","timestamp"]);
  }

  Logger.log("Setup complete! All sheets created (Users dikelola di Supabase).");
}

// ===== WEB APP & JSON API =====
function getApiAction_(action) {
  switch (action) {
    case "doLogin": return doLogin;
    case "refreshSession": return refreshSession;
    case "revokeSession": return revokeSession;
    case "getSurveys": return getSurveys;
    case "submitSurvey": return submitSurvey;
    case "updateSurvey": return updateSurvey;
    case "uploadFile": return uploadFile;
    case "uploadSignature": return uploadSignature;
    case "advanceWorkflow": return advanceWorkflow;
    case "rollbackWorkflow": return rollbackWorkflow;
    case "getSurveyMedia": return getSurveyMedia;
    case "getFilesBySurvey": return getFilesBySurvey;
    case "getGroupMembersBySurvey": return getGroupMembersBySurvey;
    case "generateSKDoc": return typeof generateSKDoc === "function" ? generateSKDoc : null;
    case "generateDokPersetujuanDoc": return typeof generateDokPersetujuanDoc === "function" ? generateDokPersetujuanDoc : null;
    case "generateSPBPDF": return typeof generateSPBPDF === "function" ? generateSPBPDF : null;
    case "generateLampiranSKExcel": return typeof generateLampiranSKExcel === "function" ? generateLampiranSKExcel : null;
    case "generateDPPExcel": return typeof generateDPPExcel === "function" ? generateDPPExcel : null;
    case "generateSPBExcel": return typeof generateSPBExcel === "function" ? generateSPBExcel : null;
    case "getGeneratedDocs": return typeof getGeneratedDocs === "function" ? getGeneratedDocs : null;
    case "deleteGeneratedDoc": return typeof deleteGeneratedDoc === "function" ? deleteGeneratedDoc : null;
    case "generateSurveyPDF": return generateSurveyPDF;
    case "deleteSurvey": return deleteSurvey;
    case "getLatestLocations": return getLatestLocations;
    case "updateLocation": return updateLocation;
    case "getUsers": return getUsers;
    case "getStats": return getStats;
    case "createAssignment": return createAssignment;
    case "getAssignments": return getAssignments;
    case "updateAssignmentStatus": return updateAssignmentStatus;
    default: return null;
  }
}

function jsonOutput_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var params = (e && e.parameter) || {};
  if (params.api === "1" || params.ping === "1") {
    return jsonOutput_({ ok: true, app: "ASNAF GUARDIAN API", status: "running", time: new Date().toISOString() });
  }
  // Jika file HTML masih ada di GAS ("Index" atau "index"), tampilkan; jika sudah dihapus, kembalikan status JSON API
  var htmlNames = ["Index", "index"];
  for (var i = 0; i < htmlNames.length; i++) {
    try {
      return HtmlService.createHtmlOutputFromFile(htmlNames[i])
        .setTitle("ASNAF GUARDIAN")
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
        .addMetaTag("viewport","width=device-width,initial-scale=1.0,maximum-scale=1.0,user-scalable=no");
    } catch (err) {}
  }
  return jsonOutput_({ ok: true, app: "ASNAF GUARDIAN API", status: "running", mode: "api-only", time: new Date().toISOString() });
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    var payload = JSON.parse(raw);
    var action = String(payload.action || "").trim();
    var args = Array.isArray(payload.args) ? payload.args : [];

    var fn = getApiAction_(action);
    if (typeof fn !== "function") {
      return jsonOutput_({ ok: false, error: "Action API tidak dikenal: " + action });
    }

    var result = fn.apply(null, args);
    return jsonOutput_({ ok: true, result: result });
  } catch (err) {
    Logger.log("doPost error: " + err.toString());
    return jsonOutput_({ ok: false, error: err.message || err.toString() });
  }
}

// ===== LOGIN & SESSION (SUPABASE AUTH — LOGIN VIA USERNAME) =====
function doLogin(usernameOrEmail, password) {
  var identifier = String(usernameOrEmail || "").trim();
  password = String(password || "");
  if (!identifier || !password) return {success:false,message:"Username dan password harus diisi."};

  try {
    var email = "";
    var profile = null;

    if (identifier.indexOf("@") > 0) {
      email = identifier.toLowerCase();
    } else {
      // Cari email internal dari tabel public.profiles berdasarkan username
      profile = sbGetProfileByUsername_(identifier);
      if (!profile || !profile.email) {
        return {success:false,message:"Username atau password salah."};
      }
      if (profile.is_active === false) {
        return {success:false,message:"Akun Anda sedang dinonaktifkan. Hubungi administrator."};
      }
      email = String(profile.email).trim().toLowerCase();
    }

    var authRes = sbSignInWithPassword_(email, password);
    if (!authRes.success) {
      var msg = String(authRes.message || "Username atau password salah.").replace(/Email/g, "Username");
      return {success:false,message:msg};
    }

    var userId = authRes.user && authRes.user.id;
    if (!userId) return {success:false,message:"Data akun Supabase tidak valid."};

    if (!profile) {
      profile = sbGetProfileById_(userId);
    }
    if (!profile) {
      return {success:false,message:"Profil akun tidak ditemukan di tabel profiles Supabase."};
    }
    if (profile.is_active === false) {
      sbSignOut_(authRes.accessToken);
      return {success:false,message:"Akun Anda sedang dinonaktifkan. Hubungi administrator."};
    }

    var role = String(profile.role || "surveyor").trim().toLowerCase();
    if (SB_VALID_ROLES_.indexOf(role) < 0) role = "surveyor";
    var username = String(profile.username || email.split("@")[0]).trim();
    var bidang = String(profile.bidang || "").trim();

    var sessionPayload = {
      id: userId,
      email: profile.email || email,
      username: username,
      bidang: bidang,
      role: role
    };
    CacheService.getScriptCache().put(
      sbTokenCacheKey_(authRes.accessToken),
      JSON.stringify(sessionPayload),
      SB_SESSION_CACHE_TTL_
    );

    return {
      success: true,
      token: authRes.accessToken,
      refreshToken: authRes.refreshToken,
      expiresAt: authRes.expiresAt,
      userId: userId,
      email: sessionPayload.email,
      username: username,
      bidang: bidang,
      role: role,
      displayName: bidang ? (username + "@" + bidang) : username,
      roleLabel: SB_ROLE_LABELS_[role] || role
    };
  } catch (e) {
    Logger.log("Login error: " + e.toString());
    return {success:false,message:"Gagal login: " + e.message};
  }
}

function refreshSession(refreshToken) {
  refreshToken = String(refreshToken || "").trim();
  if (!refreshToken) return {success:false,message:"Refresh token tidak tersedia."};

  try {
    var res = sbRefreshToken_(refreshToken);
    if (!res.success) return {success:false,message:res.message};

    var userId = res.user && res.user.id;
    if (!userId) {
      var authUser = sbGetAuthUser_(res.accessToken);
      userId = authUser && authUser.id;
    }
    if (!userId) return {success:false,message:"Sesi tidak valid."};

    var profile = sbGetProfileById_(userId);
    if (!profile || profile.is_active === false) {
      return {success:false,message:"Akun tidak aktif atau tidak ditemukan."};
    }

    var role = String(profile.role || "surveyor").trim().toLowerCase();
    if (SB_VALID_ROLES_.indexOf(role) < 0) role = "surveyor";
    var username = String(profile.username || (profile.email || "").split("@")[0]).trim();
    var bidang = String(profile.bidang || "").trim();

    var sessionPayload = {
      id: userId,
      email: profile.email || "",
      username: username,
      bidang: bidang,
      role: role
    };
    CacheService.getScriptCache().put(
      sbTokenCacheKey_(res.accessToken),
      JSON.stringify(sessionPayload),
      SB_SESSION_CACHE_TTL_
    );

    return {
      success: true,
      token: res.accessToken,
      refreshToken: res.refreshToken,
      expiresAt: res.expiresAt,
      userId: userId,
      email: sessionPayload.email,
      username: username,
      bidang: bidang,
      role: role,
      displayName: bidang ? (username + "@" + bidang) : username,
      roleLabel: SB_ROLE_LABELS_[role] || role
    };
  } catch (e) {
    Logger.log("Refresh session error: " + e.toString());
    return {success:false,message:"Gagal memperbarui sesi."};
  }
}

// Server-side session validation via Supabase Auth + profiles. Never trust a role sent by the browser.
function getSessionUser_(token) {
  token = String(token || "").trim();
  if (!token || token.length > 4096) return null;
  try {
    var cache = CacheService.getScriptCache();
    var cacheKey = sbTokenCacheKey_(token);
    var cached = cache.get(cacheKey);
    if (cached) {
      try {
        var parsed = JSON.parse(cached);
        if (parsed && parsed.username && parsed.role) return parsed;
      } catch (e) {}
    }

    var authUser = sbGetAuthUser_(token);
    if (!authUser || !authUser.id) return null;

    var profile = sbGetProfileById_(authUser.id);
    if (!profile || profile.is_active === false) return null;

    var role = String(profile.role || "surveyor").trim().toLowerCase();
    if (SB_VALID_ROLES_.indexOf(role) < 0) role = "surveyor";
    var sessionUser = {
      id: authUser.id,
      email: profile.email || authUser.email || "",
      username: String(profile.username || (authUser.email || "").split("@")[0]).trim(),
      bidang: String(profile.bidang || "").trim(),
      role: role
    };
    cache.put(cacheKey, JSON.stringify(sessionUser), SB_SESSION_CACHE_TTL_);
    return sessionUser;
  } catch (e) {
    Logger.log("Session validation error: " + e.toString());
  }
  return null;
}

function revokeSession(token) {
  token = String(token || "").trim();
  if (token) {
    try { CacheService.getScriptCache().remove(sbTokenCacheKey_(token)); } catch (e) {}
    sbSignOut_(token);
  }
  return { success:true };
}

function canAccessSurvey_(surveyId, auth) {
  if (!auth) return false;
  if (auth.role !== "surveyor") return true;
  var sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName("Surveys");
  if (!sheet || sheet.getLastRow() <= 1) return false;
  var data = sheet.getDataRange().getValues(), headers = data[0].map(function(h){return String(h).trim();});
  var idCol = headers.indexOf("id"), ownerCol = headers.indexOf("surveyor");
  if (idCol < 0 || ownerCol < 0) return false;
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][idCol]) === String(surveyId))
      return String(data[i][ownerCol]).toLowerCase() === auth.username.toLowerCase();
  }
  return false;
}

// ===== SURVEYS =====
function submitSurvey(surveyData, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || ["surveyor","superadmin"].indexOf(auth.role) < 0)
      return {success:false,message:"Sesi tidak valid atau role tidak berhak membuat survey."};
    surveyData = surveyData || {};
    surveyData.surveyor = auth.username;
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("Surveys");
    if (!sheet) return {success:false,message:"Sheet Surveys tidak ditemukan."};

    var id = "SRV-"+new Date().getTime();
    var now = new Date().toISOString();
    var wfData = JSON.stringify({history:[{stage:1,newStage:2,action:"submitted",by:surveyData.surveyor||"",at:now,data:{status:"Disubmit"}}]});
    var normCode = normFormCode_(surveyData.formTypeCode);
    // Jangan simpan raw base64 TTD ke cell Sheet (bisa melebihi limit 50k karakter);
    // uploadSignature() akan mengunggah ke Supabase Storage lalu mengisi kolom ini dengan sb://...
    var sigSurv = String(surveyData.signatureSurveyor || "");
    var sigPem = String(surveyData.signaturePemohon || "");
    if (sigSurv.indexOf("data:image") === 0) sigSurv = "";
    if (sigPem.indexOf("data:image") === 0) sigPem = "";

    // Header-based writing to prevent column shift bugs
    var headers = sheet.getRange(1,1,1,sheet.getLastColumn()).getValues()[0].map(function(h){return String(h).trim();});
    var valMap = {
      id:id, timestamp:now, surveyor:surveyData.surveyor||"", formTypeCode:"'"+normCode, formTypeName:surveyData.formTypeName||"",
      workflowStage:2, status:"submitted",
      surveyDate:surveyData.surveyDate||"", officerName:surveyData.officerName||"",
      pemohonNama:surveyData.pemohonNama||"", pemohonNIK:surveyData.pemohonNIK?"'"+String(surveyData.pemohonNIK):"",
      pemohonTempatTglLahir:surveyData.pemohonTempatTglLahir||"", pemohonJenisKelamin:surveyData.pemohonJenisKelamin||"",
      pemohonAlamat:surveyData.pemohonAlamat||"", pemohonPekerjaan:surveyData.pemohonPekerjaan||"",
      pemohonNoTelp:surveyData.pemohonNoTelp?"'"+String(surveyData.pemohonNoTelp):"", pemohonNamaPemilikTelp:surveyData.pemohonNamaPemilikTelp||"",
      namaKelompok:surveyData.namaKelompok||"", namaKetuaKelompok:surveyData.namaKetuaKelompok||"",
      namaLembaga:surveyData.namaLembaga||"", jabatanDalamLembaga:surveyData.jabatanDalamLembaga||"",
      kronologi:surveyData.kronologi||"", kendala:surveyData.kendala||"", usahaYangDilakukan:surveyData.usahaYangDilakukan||"",
      mengenalBaznas:JSON.stringify(surveyData.mengenalBaznas||[]),
      kelengkapanPersyaratan:JSON.stringify(surveyData.kelengkapanPersyaratan||[]),
      skoringData:JSON.stringify(surveyData.skoringData||{}),
      totalScore:surveyData.totalScore||0,
      formSpecificData:JSON.stringify(surveyData.formSpecificData||{}),
      hasilAnalisis:surveyData.hasilAnalisis||"", rekomendasi:surveyData.rekomendasi||"",
      signatureSurveyor:sigSurv, signaturePemohon:sigPem,
      latitude:parseFloat(surveyData.latitude)||"", longitude:parseFloat(surveyData.longitude)||"", locationAddress:surveyData.locationAddress||"",
      workflowData:wfData
    };
    var row = [];
    for (var c = 0; c < headers.length; c++) row.push(valMap[headers[c]] !== undefined ? valMap[headers[c]] : "");
    sheet.appendRow(row);

    // Save group members
    if (surveyData.groupMembers && surveyData.groupMembers.length > 0) {
      var gmSheet = ss.getSheetByName("GroupMembers");
      if (gmSheet) {
        for (var i = 0; i < surveyData.groupMembers.length; i++) {
          var m = surveyData.groupMembers[i];
          gmSheet.appendRow([id,m.nama||"",m.alamat||"",m.pekerjaan||"",m.penghasilan||"",m.keterangan||""]);
        }
      }
    }

    return {success:true,id:id,message:"Survey berhasil disubmit!"};
  } catch(e) {
    Logger.log("Submit error: "+e.toString());
    return {success:false,message:"Gagal: "+e.toString()};
  }
}

function updateSurvey(surveyData, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || ["surveyor","admin1","superadmin"].indexOf(auth.role) < 0)
      return {success:false,message:"Sesi tidak valid atau role tidak berhak mengubah survey."};
    surveyData = surveyData || {};
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("Surveys");
    if (!sheet) return {success:false,message:"Sheet Surveys tidak ditemukan."};

    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idCol = headers.indexOf("id");
    var targetRow = -1;

    for (var i = 1; i < data.length; i++) {
      if (String(data[i][idCol]) === String(surveyData.id)) { targetRow = i+1; break; }
    }
    if (targetRow === -1) return {success:false,message:"Survey tidak ditemukan."};
    var surveyorCol = headers.indexOf("surveyor");
    if (auth.role === "surveyor" && surveyorCol >= 0 && String(data[targetRow-1][surveyorCol]).toLowerCase() !== auth.username.toLowerCase())
      return {success:false,message:"Survey ini bukan milik akun Anda."};

    var normCode = normFormCode_(surveyData.formTypeCode);
    var updateMap = {
      formTypeCode:"'"+normCode, formTypeName:surveyData.formTypeName||"",
      surveyDate:surveyData.surveyDate||"", officerName:surveyData.officerName||"",
      pemohonNama:surveyData.pemohonNama||"", pemohonNIK:surveyData.pemohonNIK?"'"+String(surveyData.pemohonNIK):"",
      pemohonTempatTglLahir:surveyData.pemohonTempatTglLahir||"",
      pemohonJenisKelamin:surveyData.pemohonJenisKelamin||"",
      pemohonAlamat:surveyData.pemohonAlamat||"", pemohonPekerjaan:surveyData.pemohonPekerjaan||"",
      pemohonNoTelp:surveyData.pemohonNoTelp?"'"+String(surveyData.pemohonNoTelp):"", pemohonNamaPemilikTelp:surveyData.pemohonNamaPemilikTelp||"",
      namaKelompok:surveyData.namaKelompok||"", namaKetuaKelompok:surveyData.namaKetuaKelompok||"",
      namaLembaga:surveyData.namaLembaga||"", jabatanDalamLembaga:surveyData.jabatanDalamLembaga||"",
      kronologi:surveyData.kronologi||"", kendala:surveyData.kendala||"",
      usahaYangDilakukan:surveyData.usahaYangDilakukan||"",
      mengenalBaznas:JSON.stringify(surveyData.mengenalBaznas||[]),
      kelengkapanPersyaratan:JSON.stringify(surveyData.kelengkapanPersyaratan||[]),
      skoringData:JSON.stringify(surveyData.skoringData||{}),
      totalScore:surveyData.totalScore||0,
      formSpecificData:JSON.stringify(surveyData.formSpecificData||{}),
      hasilAnalisis:surveyData.hasilAnalisis||"", rekomendasi:surveyData.rekomendasi||"",
      latitude:parseFloat(surveyData.latitude)||"", longitude:parseFloat(surveyData.longitude)||"",
      locationAddress:surveyData.locationAddress||""
    };
    if (surveyData.signatureSurveyor && String(surveyData.signatureSurveyor).indexOf("data:image") !== 0) {
      updateMap.signatureSurveyor = surveyData.signatureSurveyor;
    }
    if (surveyData.signaturePemohon && String(surveyData.signaturePemohon).indexOf("data:image") !== 0) {
      updateMap.signaturePemohon = surveyData.signaturePemohon;
    }

    for (var col in updateMap) {
      var colIdx = headers.indexOf(col);
      if (colIdx >= 0) sheet.getRange(targetRow,colIdx+1).setValue(updateMap[col]);
    }

    // Update GroupMembers if provided
    if (Array.isArray(surveyData.groupMembers)) {
      var gmSheet = ss.getSheetByName("GroupMembers");
      if (gmSheet) {
        if (gmSheet.getLastRow() > 1) {
          var gmData = gmSheet.getDataRange().getValues();
          for (var g = gmData.length - 1; g >= 1; g--) {
            if (String(gmData[g][0]) === String(surveyData.id)) gmSheet.deleteRow(g + 1);
          }
        }
        for (var gmIdx = 0; gmIdx < surveyData.groupMembers.length; gmIdx++) {
          var m = surveyData.groupMembers[gmIdx];
          gmSheet.appendRow([surveyData.id, m.nama||"", m.alamat||"", m.pekerjaan||"", m.penghasilan||"", m.keterangan||""]);
        }
      }
    }

    return {success:true,id:surveyData.id,message:"Survey berhasil diupdate!"};
  } catch(e) {
    Logger.log("Update error: "+e.toString());
    return {success:false,message:"Gagal: "+e.toString()};
  }
}

function getGroupMembersBySurvey(surveyId, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || !canAccessSurvey_(surveyId, auth)) return [];
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("GroupMembers");
    if (!sheet || sheet.getLastRow() <= 1) return [];
    var data = sheet.getDataRange().getValues();
    var result = [];
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(surveyId)) {
        result.push({
          nama: String(data[i][1] || ""),
          alamat: String(data[i][2] || ""),
          pekerjaan: String(data[i][3] || ""),
          penghasilan: String(data[i][4] || ""),
          keterangan: String(data[i][5] || "")
        });
      }
    }
    return result;
  } catch (e) {
    return [];
  }
}

function getSurveys(username, role, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth) return [];
    var requestedMode = String(role || "").trim().toLowerCase();
    username = auth.username;
    role = auth.role;
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("Surveys");
    if (!sheet || sheet.getLastRow() <= 1) return [];

    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var surveys = [];

    for (var i = 1; i < data.length; i++) {
      var row = {};
      for (var j = 0; j < headers.length; j++) {
        var val = data[i][j];
        if (val instanceof Date) val = val.toISOString();
        row[String(headers[j])] = val;
      }
      row.formTypeCode = normFormCode_(row.formTypeCode);
      row.workflowStage = parseInt(row.workflowStage, 10) || 2;

      if (role === "surveyor" && requestedMode === "leaderboard") {
        // Kembalikan data statistik ter-sanitasi (tanpa PII pemohon) untuk leaderboard surveyor
        surveys.push({
          id: row.id,
          timestamp: row.timestamp,
          surveyDate: row.surveyDate,
          surveyor: row.surveyor,
          formTypeCode: row.formTypeCode,
          formTypeName: row.formTypeName,
          workflowStage: row.workflowStage,
          status: row.status
        });
      } else if (role === "surveyor") {
        if (String(row.surveyor||"").toLowerCase() === String(username||"").toLowerCase()) surveys.push(row);
      } else {
        surveys.push(row);
      }
    }
    return surveys;
  } catch(e) {
    Logger.log("Get surveys error: "+e.toString());
    return [];
  }
}

// ===== WORKFLOW ADVANCEMENT =====
function advanceWorkflow(surveyId, newStage, stageData, username, role, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth) return {success:false,message:"Sesi login tidak valid. Silakan login kembali."};
    username = auth.username;
    role = auth.role;
    newStage = parseInt(newStage, 10);
    stageData = stageData || {};
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("Surveys");
    if (!sheet) return {success:false,message:"Sheet tidak ditemukan."};

    var data = sheet.getDataRange().getValues();
    var headers = data[0].map(function(h){return String(h).trim();});
    var idCol = headers.indexOf("id");
    var stageCol = headers.indexOf("workflowStage");
    var statusCol = headers.indexOf("status");
    var wfDataCol = headers.indexOf("workflowData");
    var ownerCol = headers.indexOf("surveyor");

    // Auto-add missing columns
    var needed = [["workflowStage",stageCol],["status",statusCol],["workflowData",wfDataCol]];
    for (var nc=0;nc<needed.length;nc++){
      if(needed[nc][1]===-1){
        var newCol=headers.length+1;
        sheet.getRange(1,newCol).setValue(needed[nc][0]);
        headers.push(needed[nc][0]);
        if(needed[nc][0]==="workflowStage")stageCol=newCol-1;
        if(needed[nc][0]==="status")statusCol=newCol-1;
        if(needed[nc][0]==="workflowData")wfDataCol=newCol-1;
      }
    }
    var targetRow = -1;
    var currentStage = 0;
    var currentStatus = "";
    var currentWfData = "{}";
    var surveyOwner = "";

    for (var i = 1; i < data.length; i++) {
      if (String(data[i][idCol]) === String(surveyId)) {
        targetRow = i+1;
        currentStage = parseInt(data[i][stageCol], 10) || 2;
        currentStatus = String(data[i][statusCol] || "").trim().toLowerCase();
        currentWfData = String(data[i][wfDataCol] || "{}");
        surveyOwner = ownerCol >= 0 ? String(data[i][ownerCol] || "") : "";
        break;
      }
    }
    if (targetRow === -1) return {success:false,message:"Survey tidak ditemukan."};
    if (currentStatus === "ditolak") {
      return {success:false,message:"Survey sudah berstatus DITOLAK. Gunakan Rollback (Superadmin) untuk membuka kembali."};
    }
    if (currentStage >= 12) {
      return {success:false,message:"Survey sudah selesai."};
    }

    // Validate role can advance from current stage
    var stageInfo = STAGES[currentStage];
    if (!stageInfo) return {success:false,message:"Stage tidak valid."};
    if (role !== "superadmin" && stageInfo.role && stageInfo.role !== role) {
      return {success:false,message:"Role "+role+" tidak bisa memproses stage "+stageInfo.label};
    }
    if (role === "surveyor" && surveyOwner.toLowerCase() !== username.toLowerCase()) {
      return {success:false,message:"Survey ini bukan milik akun Anda."};
    }

    // Determine allowed next stage & status based on current stage and decision
    var decision = String(stageData.status || "").trim();
    var decisionLower = decision.toLowerCase();
    var allowedNextStage = currentStage + 1;
    var newStatus = "in_progress";

    if (currentStage === 1) {
      allowedNextStage = 2;
      newStatus = "submitted";
    } else if (currentStage === 4) {
      // Review Kabid: Disetujui -> 5, Revisi -> 3 (Review PIC), Tidak Disetujui -> tetap 4 (ditolak)
      if (decisionLower === "revisi") {
        allowedNextStage = 3;
        newStatus = "revisi";
      } else if (decisionLower === "tidak disetujui" || decisionLower === "ditolak") {
        allowedNextStage = 4;
        newStatus = "ditolak";
      } else {
        allowedNextStage = 5;
        newStatus = "in_progress";
      }
    } else if (currentStage === 5) {
      // Rapat Pimpinan: diterima -> 6, ditolak -> tetap 5 (ditolak), pending -> tetap 5 (pending)
      if (decisionLower === "ditolak") {
        allowedNextStage = 5;
        newStatus = "ditolak";
      } else if (decisionLower === "pending") {
        allowedNextStage = 5;
        newStatus = "pending";
      } else {
        allowedNextStage = 6;
        newStatus = "in_progress";
      }
    } else if (currentStage === 11) {
      allowedNextStage = 12;
      newStatus = "selesai";
    }

    if (newStage !== allowedNextStage) {
      return {success:false,message:"Perpindahan tahap tidak valid (dari tahap "+currentStage+" seharusnya ke tahap "+allowedNextStage+")."};
    }

    // Parse existing workflow data
    var wfObj = {};
    try { wfObj = JSON.parse(currentWfData); } catch(e) { wfObj = {}; }
    if (!wfObj.history) wfObj.history = [];

    var now = new Date().toISOString();
    var histEntry = {stage:currentStage,newStage:newStage,by:username,at:now,data:stageData||{}};
    wfObj.history.push(histEntry);

    // Store stage-specific data
    var stageKey = stageInfo.key;
    wfObj[stageKey] = {status:decision||"selesai",notes:stageData.notes||"",by:username,at:now};

    // Write updates
    sheet.getRange(targetRow, stageCol+1).setValue(newStage);
    sheet.getRange(targetRow, statusCol+1).setValue(newStatus);
    sheet.getRange(targetRow, wfDataCol+1).setValue(JSON.stringify(wfObj));

    var msg = "Berhasil diproses ke tahap berikutnya.";
    if (newStatus === "revisi") msg = "Survey dikembalikan ke Review PIC untuk revisi.";
    else if (newStatus === "ditolak") msg = "Survey ditandai DITOLAK.";
    else if (newStatus === "pending") msg = "Survey ditandai PENDING.";
    else if (newStatus === "selesai") msg = "Alur survey telah SELESAI!";

    return {success:true,message:msg};
  } catch(e) {
    Logger.log("Advance workflow error: "+e.toString());
    return {success:false,message:"Error: "+e.toString()};
  }
}

// ===== DELETE SURVEY (superadmin only) =====
function deleteSurvey(surveyId, username, role, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth) return {success:false,message:"Sesi login tidak valid. Silakan login kembali."};
    username = auth.username;
    role = auth.role;
    if (role !== "superadmin") return {success:false,message:"Hanya superadmin yang bisa menghapus survey."};
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("Surveys");
    if (!sheet) return {success:false,message:"Sheet tidak ditemukan."};

    var data = sheet.getDataRange().getValues();
    var headers = data[0].map(function(h){return String(h).trim();});
    var idCol = headers.indexOf("id");
    var sigSurvCol = headers.indexOf("signatureSurveyor");
    var sigPemCol = headers.indexOf("signaturePemohon");
    var targetRow = -1;
    var sbPathsToDelete = [];

    for (var i = 1; i < data.length; i++) {
      if (String(data[i][idCol]) === String(surveyId)) {
        targetRow = i+1;
        if (sigSurvCol >= 0 && sbIsStoragePath_(data[i][sigSurvCol])) sbPathsToDelete.push(sbStripPrefix_(data[i][sigSurvCol]));
        if (sigPemCol >= 0 && sbIsStoragePath_(data[i][sigPemCol])) sbPathsToDelete.push(sbStripPrefix_(data[i][sigPemCol]));
        break;
      }
    }
    if (targetRow === -1) return {success:false,message:"Survey tidak ditemukan."};

    sheet.deleteRow(targetRow);

    // Also delete group members
    var gmSheet = ss.getSheetByName("GroupMembers");
    if (gmSheet && gmSheet.getLastRow() > 1) {
      var gmData = gmSheet.getDataRange().getValues();
      for (var j = gmData.length-1; j >= 1; j--) {
        if (String(gmData[j][0]) === String(surveyId)) gmSheet.deleteRow(j+1);
      }
    }

    // Also delete file records & collect Supabase Storage paths
    var filesSheet = ss.getSheetByName("Files");
    if (filesSheet && filesSheet.getLastRow() > 1) {
      var fData = filesSheet.getDataRange().getValues();
      for (var k = fData.length-1; k >= 1; k--) {
        if (String(fData[k][0]) === String(surveyId)) {
          var pathColVal = String(fData[k][4] || "").trim();
          var urlColVal = String(fData[k][5] || "").trim();
          if (sbIsStoragePath_(urlColVal)) sbPathsToDelete.push(sbStripPrefix_(urlColVal));
          else if (sbIsStoragePath_(pathColVal)) sbPathsToDelete.push(sbStripPrefix_(pathColVal));
          else if (pathColVal && pathColVal.indexOf("surveys/") === 0) sbPathsToDelete.push(pathColVal);
          filesSheet.deleteRow(k+1);
        }
      }
    }

    // Delete files from Supabase Storage
    if (sbPathsToDelete.length > 0) {
      sbDeleteFiles_(sbPathsToDelete);
    }

    return {success:true,message:"Survey dan file terkait berhasil dihapus."};
  } catch(e) {
    Logger.log("Delete survey error: "+e.toString());
    return {success:false,message:"Gagal: "+e.toString()};
  }
}

// ===== STATS =====
function getStats(username, role, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth) return {total:0, byStage:{}, bySurveyor:{}, byFormType:{}};
    var surveys = getSurveys(auth.username, auth.role, token);
    var total = surveys.length;
    var byStage = {};
    var bySurveyor = {};
    var byFormType = {};

    for (var i = 0; i < surveys.length; i++) {
      var s = surveys[i];
      var st = parseInt(s.workflowStage) || 2;
      byStage[st] = (byStage[st]||0) + 1;
      var srv = String(s.surveyor);
      if (!bySurveyor[srv]) bySurveyor[srv] = {total:0,selesai:0};
      bySurveyor[srv].total++;
      if (st >= 12 || s.status === "selesai") bySurveyor[srv].selesai++;
      var fc = String(s.formTypeCode || "??");
      byFormType[fc] = (byFormType[fc]||0) + 1;
    }

    return {total:total, byStage:byStage, bySurveyor:bySurveyor, byFormType:byFormType};
  } catch(e) {
    return {total:0, byStage:{}, bySurveyor:{}, byFormType:{}};
  }
}

// ===== LOCATION TRACKING =====
function updateLocation(username, latitude, longitude, accuracy, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || (auth.role !== "surveyor" && auth.role !== "superadmin")) return { success:false };
    username = auth.username;
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("Locations");
    if (!sheet) return { success: false };

    sheet.appendRow([new Date().toISOString(), username, latitude, longitude, accuracy || ""]);

    // Auto-cleanup: hapus row lebih dari 5 menit
    var cutoff = Date.now() - 5 * 60 * 1000;
    var lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      var data = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      var rowsToDelete = [];
      for (var i = 0; i < data.length; i++) {
        var ts = new Date(data[i][0]).getTime();
        if (ts < cutoff) rowsToDelete.push(i + 2);
      }
      for (var j = rowsToDelete.length - 1; j >= 0; j--) {
        sheet.deleteRow(rowsToDelete[j]);
      }
    }
    return { success: true };
  } catch (e) {
    return { success: false };
  }
}

function getLatestLocations(token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || ["superadmin","admin1","admin2","pimpinan"].indexOf(auth.role) < 0) return [];
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("Locations");
    if (!sheet || sheet.getLastRow() <= 1) return [];

    var data = sheet.getDataRange().getValues();
    var latest = {};
    var cutoff = Date.now() - 5 * 60 * 1000;

    for (var i = 1; i < data.length; i++) {
      var username = String(data[i][1]);
      var ts = new Date(data[i][0]).getTime();
      if (ts < cutoff) continue;

      if (!latest[username] || ts > latest[username].timestamp) {
        latest[username] = {
          username: username,
          latitude: data[i][2],
          longitude: data[i][3],
          accuracy: data[i][4],
          timestamp: ts,
          timeStr: data[i][0]
        };
      }
    }

    var result = [];
    for (var key in latest) {
      result.push(latest[key]);
    }
    return result;
  } catch (e) {
    return [];
  }
}

// ===== ASSIGNMENTS =====
function createAssignment(data, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || ["admin1","superadmin"].indexOf(auth.role) < 0) return {success:false,message:"Akses ditolak."};
    data = data || {};
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("Assignments");
    if (!sheet) return {success:false};
    var id = "ASG-"+new Date().getTime();
    sheet.appendRow([id,new Date().toISOString(),data.surveyorUsername||"",data.address||"",data.notes||"",data.scheduledDate||"","pending",data.latitude||"",data.longitude||"",data.assignedBy||"",""]);
    return {success:true,id:id};
  } catch(e) { return {success:false}; }
}

function getAssignments(username, role, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth) return [];
    username = auth.username;
    role = auth.role;
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("Assignments");
    if (!sheet || sheet.getLastRow() <= 1) return [];
    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var result = [];
    for (var i = 1; i < data.length; i++) {
      var row = {};
      for (var j = 0; j < headers.length; j++) row[headers[j]] = data[i][j];
      if (role !== "surveyor" || String(row.surveyorUsername).toLowerCase() === username.toLowerCase()) result.push(row);
    }
    return result;
  } catch(e) { return []; }
}

function updateAssignmentStatus(assignmentId, status, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || ["surveyor","admin1","superadmin"].indexOf(auth.role) < 0) return {success:false,message:"Akses ditolak."};
    if (["pending","completed"].indexOf(status) < 0) return {success:false,message:"Status tidak valid."};
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("Assignments");
    if (!sheet) return {success:false};
    var data = sheet.getDataRange().getValues();
    var headers = data[0];
    var idCol = headers.indexOf("id");
    var statusCol = headers.indexOf("status");
    var completedCol = headers.indexOf("completedAt");
    for (var i = 1; i < data.length; i++) {
      if (data[i][idCol] === assignmentId) {
        var assignedToCol = headers.indexOf("surveyorUsername");
        if (auth.role === "surveyor" && assignedToCol >= 0 && String(data[i][assignedToCol]).toLowerCase() !== auth.username.toLowerCase())
          return {success:false,message:"Tugas ini bukan milik akun Anda."};
        sheet.getRange(i+1,statusCol+1).setValue(status);
        if (status === "completed") sheet.getRange(i+1,completedCol+1).setValue(new Date().toISOString());
        return {success:true};
      }
    }
    return {success:false};
  } catch(e) { return {success:false}; }
}

// ===== FILE UPLOAD (SUPABASE STORAGE) =====
function uploadFile(base64Data, fileName, mimeType, surveyId, fileType, surveyorName, pemohonName, surveyDate, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || ["surveyor","admin1","superadmin"].indexOf(auth.role) < 0) return {success:false,message:"Sesi tidak valid."};
    if (!canAccessSurvey_(surveyId, auth)) return {success:false,message:"Survey ini bukan milik akun Anda."};

    var safeMime = String(mimeType || "image/jpeg").trim();
    var safeName = sanitizeFileName_(fileName || "photo.jpg");
    var safeType = sanitizeFileName_(fileType || "doc");
    var storagePath = "surveys/" + sanitizeFileName_(surveyId) + "/photos/" + safeType + "_" + Date.now() + "_" + safeName;
    var bytes = Utilities.base64Decode(base64Data);

    var upRes = sbUploadFile_(storagePath, bytes, safeMime);
    if (!upRes.success) return upRes;

    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var filesSheet = ss.getSheetByName("Files");
    if (filesSheet) {
      filesSheet.appendRow([surveyId||"", fileName||safeName, fileType||"", safeMime, upRes.path, upRes.storageRef, new Date().toISOString()]);
    }
    var signedUrl = sbCreateSignedUrl_(upRes.path, 3600);
    return {success:true, fileId:upRes.path, storagePath:upRes.path, url:signedUrl};
  } catch(e) {
    Logger.log("Upload error: "+e.toString());
    return {success:false,message:e.toString()};
  }
}

function uploadSignature(base64DataUrl, surveyId, sigType, surveyorName, pemohonName, surveyDate, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || ["surveyor","admin1","superadmin"].indexOf(auth.role) < 0) return {success:false,message:"Sesi tidak valid."};
    if (!canAccessSurvey_(surveyId, auth)) return {success:false,message:"Survey ini bukan milik akun Anda."};

    var parts = String(base64DataUrl || "").split(",");
    var raw = parts.length > 1 ? parts[1] : parts[0];
    if (!raw) return {success:false,message:"Data tanda tangan kosong."};

    var safeSigType = sigType === "Surveyor" ? "Surveyor" : "Pemohon";
    var storagePath = "surveys/" + sanitizeFileName_(surveyId) + "/signatures/TTD_" + safeSigType + "_" + sanitizeFileName_(surveyId) + ".png";
    var bytes = Utilities.base64Decode(raw);

    var upRes = sbUploadFile_(storagePath, bytes, "image/png");
    if (!upRes.success) return upRes;

    // Simpan referensi sb://path di sheet Surveys (signed URL dibuat on-demand saat detail/PDF dibuka)
    try {
      var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      var sheet = ss.getSheetByName("Surveys");
      if (sheet && sheet.getLastRow() > 1) {
        var data = sheet.getDataRange().getValues();
        var headers = data[0].map(function(h){return String(h).trim();});
        var idCol = headers.indexOf("id");
        var colName = safeSigType === "Surveyor" ? "signatureSurveyor" : "signaturePemohon";
        var sigCol = headers.indexOf(colName);
        if (idCol >= 0 && sigCol >= 0) {
          for (var i = 1; i < data.length; i++) {
            if (String(data[i][idCol]) === String(surveyId)) {
              sheet.getRange(i+1, sigCol+1).setValue(upRes.storageRef);
              break;
            }
          }
        }
      }
    } catch(e2) { Logger.log("Sig update row error: "+e2.toString()); }

    var signedUrl = sbCreateSignedUrl_(upRes.path, 3600);
    return {success:true, storagePath:upRes.path, url:signedUrl};
  } catch(e) {
    Logger.log("Upload sig error: "+e.toString());
    return {success:false,message:e.toString()};
  }
}

function getSurveyMedia(surveyId, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth) return {success:false, files:[], signatureSurveyorUrl:"", signaturePemohonUrl:""};
    if (!canAccessSurvey_(surveyId, auth)) return {success:false, files:[], signatureSurveyorUrl:"", signaturePemohonUrl:""};

    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var pathsToSign = [];
    var sigSurvRaw = "", sigPemRaw = "";

    var surveySheet = ss.getSheetByName("Surveys");
    if (surveySheet && surveySheet.getLastRow() > 1) {
      var sData = surveySheet.getDataRange().getValues();
      var sHeaders = sData[0].map(function(h){return String(h).trim();});
      var idCol = sHeaders.indexOf("id");
      var sCol = sHeaders.indexOf("signatureSurveyor");
      var pCol = sHeaders.indexOf("signaturePemohon");
      for (var i = 1; i < sData.length; i++) {
        if (String(sData[i][idCol]) === String(surveyId)) {
          sigSurvRaw = sCol >= 0 ? String(sData[i][sCol] || "").trim() : "";
          sigPemRaw = pCol >= 0 ? String(sData[i][pCol] || "").trim() : "";
          break;
        }
      }
    }

    if (sbIsStoragePath_(sigSurvRaw)) pathsToSign.push(sbStripPrefix_(sigSurvRaw));
    if (sbIsStoragePath_(sigPemRaw)) pathsToSign.push(sbStripPrefix_(sigPemRaw));

    var rawFiles = [];
    var filesSheet = ss.getSheetByName("Files");
    if (filesSheet && filesSheet.getLastRow() > 1) {
      var fData = filesSheet.getDataRange().getValues();
      for (var k = 1; k < fData.length; k++) {
        if (String(fData[k][0]) === String(surveyId)) {
          var pathColVal = String(fData[k][4] || "").trim();
          var urlColVal = String(fData[k][5] || "").trim();
          var sbPath = "";
          if (sbIsStoragePath_(urlColVal)) sbPath = sbStripPrefix_(urlColVal);
          else if (sbIsStoragePath_(pathColVal)) sbPath = sbStripPrefix_(pathColVal);
          else if (pathColVal && pathColVal.indexOf("surveys/") === 0) sbPath = pathColVal;
          if (sbPath) pathsToSign.push(sbPath);
          rawFiles.push({
            fileName: String(fData[k][1] || ""),
            fileType: String(fData[k][2] || ""),
            mimeType: String(fData[k][3] || ""),
            storagePath: sbPath,
            legacyUrl: sbPath ? "" : urlColVal,
            timestamp: fData[k][6] instanceof Date ? fData[k][6].toISOString() : String(fData[k][6] || "")
          });
        }
      }
    }

    var signedMap = pathsToSign.length > 0 ? sbCreateSignedUrls_(pathsToSign, 3600) : {};

    var resolveImagePreview = function(rawVal) {
      if (!rawVal) return "";
      if (sbIsStoragePath_(rawVal)) return signedMap[sbStripPrefix_(rawVal)] || "";
      if (rawVal.indexOf("drive.google.com") >= 0) {
        var fid = rawVal.match(/[-\w]{25,}/);
        if (fid) return "https://drive.google.com/thumbnail?id=" + fid[0] + "&sz=w1000";
      }
      return rawVal;
    };

    var files = rawFiles.map(function(f) {
      var openUrl = f.storagePath ? (signedMap[f.storagePath] || "") : f.legacyUrl;
      var previewUrl = openUrl;
      if (!f.storagePath && String(f.mimeType || "").indexOf("image/") === 0 && f.legacyUrl) {
        previewUrl = resolveImagePreview(f.legacyUrl);
      }
      return {
        fileName: f.fileName,
        fileType: f.fileType,
        mimeType: f.mimeType,
        url: openUrl,
        previewUrl: previewUrl,
        timestamp: f.timestamp
      };
    });

    return {
      success: true,
      files: files,
      signatureSurveyorUrl: resolveImagePreview(sigSurvRaw),
      signaturePemohonUrl: resolveImagePreview(sigPemRaw)
    };
  } catch (e) {
    Logger.log("getSurveyMedia error: " + e.toString());
    return {success:false, files:[], signatureSurveyorUrl:"", signaturePemohonUrl:""};
  }
}

function getFilesBySurvey(surveyId, token) {
  var res = getSurveyMedia(surveyId, token);
  return res.success ? res.files : [];
}

// ===== PDF GENERATION (ALL 13 FORMS — TEMPLATE-ACCURATE HTML -> PDF -> SUPABASE STORAGE) =====
var PDF_FORM_META_ = {
  "01": { name: "Bedah Benah Rumah", permohonan: "Bedah / Benah Rumah", category: "individual", jenis: "Bantuan Konsumtif" },
  "02": { name: "Biaya Pengobatan", permohonan: "Biaya Pengobatan", category: "individual", jenis: "Bantuan Konsumtif" },
  "03": { name: "Pendidikan", permohonan: "Pendidikan", category: "individual", jenis: "Bantuan Konsumtif" },
  "04": { name: "Gharim", permohonan: "Gharim", category: "individual", jenis: "Bantuan Konsumtif" },
  "05": { name: "Modal Sarpras Usaha", permohonan: "Modal Usaha / Sarpras Usaha", category: "individual", jenis: "Bantuan Produktif" },
  "06": { name: "Respon Darurat", permohonan: "Respon Darurat", category: "emergency", jenis: "Respon Darurat" },
  "07": { name: "Biaya Hidup", permohonan: "Biaya Hidup", category: "individual", jenis: "Bantuan Konsumtif" },
  "08": { name: "Sarpras Kemaslahatan Umat", permohonan: "Sarpras Kemaslahatan Ummat", category: "organization", jenis: "Bantuan Lembaga" },
  "09": { name: "Syiar Islam", permohonan: "Syiar Islam", category: "organization", jenis: "Bantuan Lembaga" },
  "10": { name: "Ternak", permohonan: "Ternak", category: "group", jenis: "Bantuan Kelompok" },
  "11": { name: "Kelompok Modal Usaha", permohonan: "Modal Usaha Kelompok", category: "group", jenis: "Bantuan Kelompok" },
  "12": { name: "Alat Kesehatan", permohonan: "Alat Kesehatan", category: "individual", jenis: "Bantuan Konsumtif" },
  "13": { name: "Kelompok Sarpras Usaha", permohonan: "Sarpras Usaha Kelompok", category: "group", jenis: "Bantuan Kelompok" }
};

var PDF_KELENGKAPAN_ = {
  "01": ["Foto Copy KTP Pemohon","Foto Copy Kartu Keluarga Pemohon","Rekomendasi UPZ","FC SHM / SPPT","Rekomendasi Takmir Masjid","Surat Keterangan Tidak Mampu asli dari Desa/Kelurahan","Surat Permohonan","Foto Kondisi Rumah"],
  "02": ["Foto Copy KTP Pemohon","Foto Copy Kartu Keluarga Pemohon","Rekomendasi UPZ","Rekomendasi Takmir Masjid","Surat Keterangan Tidak Mampu asli dari Desa/Kelurahan","Surat Permohonan","Foto Kondisi Pasien"],
  "03": ["Foto Copy KTP Pemohon","Foto Copy Kartu Keluarga Pemohon","Rekomendasi UPZ","Rekomendasi Takmir Masjid","Surat Keterangan Tidak Mampu asli dari Desa/Kelurahan","Surat Permohonan","Surat Pemberitahuan dari Sekolah/ Perguruan Tinggi"],
  "04": ["Foto Copy KTP Pemohon","Foto Copy Kartu Keluarga Pemohon","Rekomendasi UPZ","Rekomendasi Takmir Masjid","Surat Keterangan Tidak Mampu asli dari Desa/Kelurahan","Surat Permohonan","Surat Perjanjian Hutang"],
  "05": ["Foto Copy KTP Pemohon","Foto Copy Kartu Keluarga Pemohon","Rekomendasi UPZ","Rekomendasi Takmir Masjid","Surat Keterangan Tidak Mampu asli dari Desa/Kelurahan","Surat Permohonan","Foto Usaha Terkini"],
  "06": ["Foto Copy KTP Pemohon","Foto Copy Kartu Keluarga Pemohon","Rekomendasi UPZ","Rekomendasi Takmir Masjid","Surat Keterangan Tidak Mampu asli dari Desa/Kelurahan","Surat Permohonan","Foto Kondisi Terkini"],
  "07": ["Foto Copy KTP Pemohon","Foto Copy Kartu Keluarga Pemohon","Rekomendasi UPZ","Rekomendasi Takmir Masjid","Surat Keterangan Tidak Mampu asli dari Desa/Kelurahan","Surat Permohonan"],
  "08": ["Foto Copy KTP Pemohon","Foto Copy Kartu Keluarga Pemohon","Rekomendasi UPZ","Surat Permohonan","Foto Kondisi Terkini"],
  "09": ["Foto Copy KTP Pemohon","Rekomendasi UPZ","Profil Lembaga / Organisasi (Visi, Misi, Struktur Kepengurusan, SK Pendirian)","Surat Permohonan","Foto Kegiatan Lembaga / Organisasi","RAB (Proposal Kegiatan/Proposal Bantuan Pembangunan)"],
  "10": ["Foto Copy KTP Pemohon","Rekomendasi UPZ","Daftar Nama Anggota Kelompok","Surat Permohonan","Foto Kegiatan Kelompok","RAB"],
  "11": ["Foto Copy KTP Pemohon","Rekomendasi UPZ","Daftar Nama Anggota Kelompok","Surat Permohonan","Foto Kegiatan Kelompok","FC KTP Anggota Kelompok","SKTM Anggota Kelompok"],
  "12": ["Foto Copy KTP Pemohon","Foto Copy Kartu Keluarga Pemohon","Rekomendasi UPZ","Rekomendasi Takmir Masjid","Surat Keterangan Tidak Mampu asli dari Desa/Kelurahan","Surat Permohonan","Foto Kondisi Pasien"],
  "13": ["Foto Copy KTP Pemohon","Rekomendasi UPZ","Daftar Nama Anggota Kelompok","Surat Permohonan","Foto Kegiatan Kelompok","FC KTP Anggota Kelompok","SKTM Anggota Kelompok"]
};

var PDF_SCORING_LABELS_ = {
  k: ["Pendidikan Terakhir","Pekerjaan","Usia Kepala Keluarga","Status Perkawinan","Kondisi Kepala Keluarga","Jumlah Tanggungan","Jumlah Anak yang Sekolah","Jumlah Anak Putus Sekolah","Memiliki Balita (< 5 tahun)","Status Penerima Manfaat"],
  r: ["Kepemilikan Rumah","Luas Rumah dan Lantai","Dinding Rumah","Lantai","Atap","Dapur","Kursi","Sumber Air","Tempat MCK","Penerangan / Listrik","Daya Listrik","Lokasi Rumah","Tata Letak Bangunan","Kondisi Bangunan"],
  b: ["Elektronik","Kendaraan","Alat Komunikasi","Ternak","Perhiasan / Emas","Tanah"],
  s: ["Kemampuan Berobat","Pola Penyakit / Bulan","Penyakit Parah / Biaya Besar","Berat Badan dibawah Standar","Imunisasi / Posyandu","Pola Makan Sehari-hari"],
  t: ["Biaya Listrik","Tanggungan Hutang","Bayar Tlp / HP","Transportasi","Biaya Pendidikan"],
  i: ["Intensitas ke Masjid/Mushola","Pola Sholat Keluarga","Rajin Mengikuti Pengajian","Istri/Anak Memakai Jilbab","Merokok"],
  u: ["Lokasi Usaha","Tipe Usaha","Lama Usaha","Jumlah Karyawan / Anggota","Margin Keuntungan","Pernah Mendapat Pinjaman / Bantuan","SKTM"],
  o: ["Keaktifan Lembaga / Organisasi","Kegiatan per Tahun","Kondisi Gedung","Fasilitas yang Dimiliki","Status Lembaga / Masjid"],
  g: ["Badan Hukum Kelompok","Lamanya Berdiri Kelompok","Jenis Kandang","Sarana Penunjang","Kondisi Kandang","Kebersihan Kandang","Fasilitas Kandang","Penampung Kotoran","Lokasi Kandang","Sumber Pakan"]
};

// ============================================================
// FUNGSI UTAMA: generateSurveyPDF(surveyId, token)
// Mendukung semua 13 formulir (01-13) sesuai template DOCX, simpan ke Supabase Storage
// ============================================================
function generateSurveyPDF(surveyId, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth) return {success:false,message:"Sesi login tidak valid. Silakan login kembali."};
    if (!canAccessSurvey_(surveyId, auth)) return {success:false,message:"Survey ini bukan milik akun Anda."};

    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("Surveys");
    if (!sheet || sheet.getLastRow() <= 1) {
      return { success: false, message: "Tidak ada data survey." };
    }

    var data = sheet.getDataRange().getValues();
    var headers = data[0].map(function(h){return String(h).trim();});
    var idCol = headers.indexOf("id");
    var sv = null;

    for (var i = 1; i < data.length; i++) {
      if (String(data[i][idCol]) === String(surveyId)) {
        sv = {};
        for (var j = 0; j < headers.length; j++) {
          var val = data[i][j];
          if (val instanceof Date) val = val.toISOString();
          sv[headers[j]] = val;
        }
        break;
      }
    }

    if (!sv) return { success: false, message: "Survey tidak ditemukan." };
    if (auth.role === "surveyor" && String(sv.surveyor || "").toLowerCase() !== auth.username.toLowerCase()) {
      return { success: false, message: "Survey ini bukan milik akun Anda." };
    }

    var formCode = normFormCode_(sv.formTypeCode);
    var meta = PDF_FORM_META_[formCode] || { name: sv.formTypeName || ("Form " + formCode), permohonan: sv.formTypeName || "-", category: "individual", jenis: "Bantuan" };

    // Ambil anggota kelompok jika form group
    var groupMembers = [];
    if (meta.category === "group") {
      var gmSheet = ss.getSheetByName("GroupMembers");
      if (gmSheet && gmSheet.getLastRow() > 1) {
        var gmData = gmSheet.getDataRange().getValues();
        for (var g = 1; g < gmData.length; g++) {
          if (String(gmData[g][0]) === String(surveyId)) {
            groupMembers.push({
              nama: String(gmData[g][1] || ""),
              alamat: String(gmData[g][2] || ""),
              pekerjaan: String(gmData[g][3] || ""),
              penghasilan: String(gmData[g][4] || ""),
              keterangan: String(gmData[g][5] || "")
            });
          }
        }
      }
    }

    // Ambil tanda tangan dari Supabase Storage sebagai data URI agar ter-embed di PDF
    var sigPemDataUri = blobToDataUri_(getImageBlob_(sv.signaturePemohon, "ttd_pemohon"));
    var sigSurvDataUri = blobToDataUri_(getImageBlob_(sv.signatureSurveyor, "ttd_surveyor"));

    var html = buildSurveyPdfHtml_(sv, formCode, meta, groupMembers, sigPemDataUri, sigSurvDataUri);
    var pemohonNama = String(sv.pemohonNama || sv.namaKelompok || sv.namaLembaga || "unknown");
    var pdfFileName = sanitizeFileName_("Survey_" + formCode + "_" + pemohonNama + "_" + surveyId) + ".pdf";
    var pdfBlob = Utilities.newBlob(html, "text/html", "survey.html").getAs("application/pdf").setName(pdfFileName);

    // Upload PDF ke Supabase Storage
    var storagePath = "surveys/" + sanitizeFileName_(surveyId) + "/pdf/" + pdfFileName;
    var upRes = sbUploadFile_(storagePath, pdfBlob.getBytes(), "application/pdf");
    if (!upRes.success) return { success: false, message: upRes.message };

    var filesSheet = ss.getSheetByName("Files");
    if (filesSheet) {
      filesSheet.appendRow([surveyId, pdfFileName, "survey_pdf", "application/pdf", upRes.path, upRes.storageRef, new Date().toISOString()]);
    }

    var signedUrl = sbCreateSignedUrl_(upRes.path, 3600);
    return {
      success: true,
      url: signedUrl,
      storagePath: upRes.path,
      message: "PDF Form " + formCode + " berhasil dibuat dan disimpan ke Supabase Storage!"
    };
  } catch (e) {
    Logger.log("Generate PDF error: " + e.toString());
    return { success: false, message: "Gagal membuat PDF: " + e.toString() };
  }
}

function blobToDataUri_(blob) {
  if (!blob) return "";
  try {
    var mime = blob.getContentType() || "image/png";
    return "data:" + mime + ";base64," + Utilities.base64Encode(blob.getBytes());
  } catch (e) {
    return "";
  }
}

function buildSurveyPdfHtml_(sv, code, meta, groupMembers, sigPemUri, sigSurvUri) {
  var esc = function(s) {
    return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  };
  var row2 = function(lbl, val) {
    return '<tr><td class="lbl">' + esc(lbl) + '</td><td class="sep">:</td><td>' + esc(val || "-") + '</td></tr>';
  };
  var fsd = {}; try { fsd = JSON.parse(sv.formSpecificData || "{}"); } catch (e) {}
  var scoring = {}; try { scoring = JSON.parse(sv.skoringData || "{}"); } catch (e) {}
  var mb = []; try { mb = JSON.parse(sv.mengenalBaznas || "[]"); } catch (e) {}
  var kel = []; try { kel = JSON.parse(sv.kelengkapanPersyaratan || "[]"); } catch (e) {}

  var tglStr = formatTanggal_(sv.surveyDate);
  var h = '<!DOCTYPE html><html><head><meta charset="UTF-8"><style>' +
    '@page{size:A4;margin:14mm 14mm 14mm 14mm;}' +
    'body{font-family:Arial,Helvetica,sans-serif;font-size:9.5pt;color:#111;line-height:1.38;}' +
    '.hdr{text-align:center;border-bottom:2.5px solid #1d7613;padding-bottom:8px;margin-bottom:10px;}' +
    '.hdr h1{margin:0;font-size:13pt;color:#1d7613;letter-spacing:.3px;}' +
    '.hdr p{margin:2px 0 0;font-size:8.5pt;color:#444;}' +
    '.sec{background:#e9f5e8;color:#145310;font-weight:bold;font-size:9.5pt;padding:4px 8px;border-left:4px solid #1d7613;margin:10px 0 6px;text-transform:uppercase;}' +
    'table{width:100%;border-collapse:collapse;margin-bottom:8px;}' +
    'th,td{border:1px solid #bbb;padding:4px 6px;vertical-align:top;font-size:8.8pt;}' +
    'th{background:#f3f6f3;font-weight:bold;text-align:left;}' +
    'table.kv td{border:1px solid #d5d5d5;}' +
    'table.kv td.lbl{width:30%;font-weight:bold;background:#fafafa;}' +
    'table.kv td.sep{width:14px;text-align:center;border-left:none;border-right:none;}' +
    '.chk-grid td{width:50%;border:1px solid #d5d5d5;}' +
    '.pb{page-break-before:always;}' +
    '.sig-img{max-height:58px;max-width:160px;display:block;margin:4px auto;}' +
    '.tot-box{background:#e9f5e8;border:1.5px solid #1d7613;padding:6px 10px;font-weight:bold;margin:6px 0;}' +
    '</style></head><body>';

  // === HALAMAN 1: FORMULIR SURVEY PERMOHONAN BANTUAN ===
  h += '<div class="hdr"><h1>FORMULIR SURVEY PERMOHONAN BANTUAN</h1><p>BADAN AMIL ZAKAT NASIONAL (BAZNAS) KABUPATEN BANYUMAS — FORM ' + esc(code) + '</p></div>';
  h += '<table class="kv">' +
    '<tr><td class="lbl">Hari, Tanggal</td><td class="sep">:</td><td>' + esc(tglStr) + '</td><td class="lbl" style="width:18%;">Petugas</td><td class="sep">:</td><td>' + esc(sv.officerName || sv.surveyor || "-") + '</td></tr>' +
    '<tr><td class="lbl">Permohonan</td><td class="sep">:</td><td colspan="4"><strong>' + esc(meta.permohonan) + '</strong> (ID: ' + esc(sv.id) + ')</td></tr>' +
    '</table>';

  // DATA PEMOHON
  h += '<div class="sec">DATA PEMOHON</div><table class="kv">';
  if (meta.category === "group") {
    h += row2("Nama Kelompok", sv.namaKelompok) + row2("Nama Ketua Kelompok", sv.namaKetuaKelompok);
  } else if (meta.category === "organization") {
    h += row2("Nama Lembaga / Organisasi", sv.namaLembaga) + row2("Nama Pemohon", sv.pemohonNama);
  } else {
    h += row2("Nama", sv.pemohonNama);
  }
  h += row2("NIK", sv.pemohonNIK) + row2("Tempat, Tanggal Lahir", sv.pemohonTempatTglLahir) +
       row2("Jenis Kelamin", sv.pemohonJenisKelamin) + row2("Alamat", sv.pemohonAlamat);
  if (meta.category === "organization") h += row2("Jabatan dalam Lembaga", sv.jabatanDalamLembaga);
  h += row2("Pekerjaan", sv.pemohonPekerjaan) +
       row2("No Telp / WA", (sv.pemohonNoTelp || "-") + (sv.pemohonNamaPemilikTelp ? " (a.n. " + sv.pemohonNamaPemilikTelp + ")" : ""));
  h += '</table>';

  // PERMASALAHAN (bukan darurat)
  if (meta.category !== "emergency") {
    h += '<div class="sec">PERMASALAHAN</div><table class="kv">' +
      row2("Kronologi", sv.kronologi) +
      row2("Kendala yang dihadapi", sv.kendala) +
      row2("Usaha yang telah dilakukan", sv.usahaYangDilakukan) + '</table>';
  }

  // MENGENAL BAZNAS
  var mbOpts = ["Radio","Televisi","Koran","Spanduk","Media Sosial","Lainnya"];
  h += '<div class="sec">MENGENAL BAZNAS KABUPATEN BANYUMAS</div><table class="chk-grid">';
  for (var mbi = 0; mbi < mbOpts.length; mbi += 2) {
    var c1 = mb.indexOf(mbOpts[mbi]) >= 0 ? "&#9745;" : "&#9744;";
    var c2 = mbOpts[mbi+1] ? (mb.indexOf(mbOpts[mbi+1]) >= 0 ? "&#9745;" : "&#9744;") : "";
    h += '<tr><td>' + c1 + ' ' + esc(mbOpts[mbi]) + '</td><td>' + (mbOpts[mbi+1] ? c2 + ' ' + esc(mbOpts[mbi+1]) : '') + '</td></tr>';
  }
  h += '</table>';

  // KELENGKAPAN PERSYARATAN (spesifik per form 01-13)
  var kelList = PDF_KELENGKAPAN_[code] || PDF_KELENGKAPAN_["01"];
  h += '<div class="sec">KELENGKAPAN PERSYARATAN</div><table class="chk-grid">';
  for (var ki = 0; ki < kelList.length; ki += 2) {
    var k1 = kel.indexOf(kelList[ki]) >= 0 ? "&#9745;" : "&#9744;";
    var k2 = kelList[ki+1] ? (kel.indexOf(kelList[ki+1]) >= 0 ? "&#9745;" : "&#9744;") : "";
    h += '<tr><td>' + k1 + ' ' + esc(kelList[ki]) + '</td><td>' + (kelList[ki+1] ? k2 + ' ' + esc(kelList[ki+1]) : '') + '</td></tr>';
  }
  h += '</table>';

  // TTD Pemohon
  h += '<table style="width:45%;margin-left:auto;margin-top:8px;"><tr><td style="text-align:center;border:1px solid #d5d5d5;">Pemohon<br>' +
    (sigPemUri ? '<img class="sig-img" src="' + sigPemUri + '"/>' : '<br><br><br>') +
    '<strong>' + esc(sv.pemohonNama || sv.namaKetuaKelompok || "___________________") + '</strong></td></tr></table>';

  // === HALAMAN 2: LEMBAR VERIFIKASI & SKORING ===
  if (meta.category === "individual") {
    h += '<div class="pb"></div>';
    h += '<div class="hdr"><h1>LEMBAR VERIFIKASI PENERIMA MANFAAT</h1><p>BAZNAS KABUPATEN BANYUMAS</p></div>';
    var inc = fsd.incomeData || {};
    var incRows = [
      ["Usaha Pokok Suami", "usahaPokokSuami"],
      ["Usaha Pokok Istri", "usahaPokokIstri"],
      ["Usaha Lainnya", "usahaLainnya"],
      ["Dari Orang Tua", "dariOrangTua"],
      ["Dari Anak / Menantu", "dariAnakMenantu"],
      ["Penghasilan Lainnya", "penghasilanLainnya"]
    ];
    var totH = 0, totB = 0;
    h += '<div class="sec">INFORMASI PENDAPATAN (KK: ' + esc(fsd.namaKK || "-") + ' | Jumlah Jiwa: ' + esc(fsd.jumlahJiwa || "-") + ')</div>';
    h += '<table><tr><th>PENDAPATAN KELUARGA</th><th style="width:26%;text-align:right;">Rp / Hari</th><th style="width:26%;text-align:right;">Rp / Bulan</th></tr>';
    for (var ir = 0; ir < incRows.length; ir++) {
      var item = inc[incRows[ir][1]] || {};
      var ph = parseFloat(item.perHari) || 0, pb = parseFloat(item.perBulan) || 0;
      totH += ph; totB += pb;
      h += '<tr><td>' + incRows[ir][0] + '</td><td style="text-align:right;">' + formatRupiah_(ph) + '</td><td style="text-align:right;">' + formatRupiah_(pb) + '</td></tr>';
    }
    h += '<tr style="font-weight:bold;background:#f3f6f3;"><td>TOTAL PENDAPATAN</td><td style="text-align:right;">' + formatRupiah_(totH) + '</td><td style="text-align:right;">' + formatRupiah_(totB) + '</td></tr>';
    h += '<tr style="font-weight:bold;"><td>TOTAL PENGELUARAN / BULAN</td><td colspan="2" style="text-align:right;">' + formatRupiah_(inc.totalPengeluaran || 0) + '</td></tr></table>';

    // Tabel Skoring 6 Kategori
    var scGroups = [
      ["k", "DATA KELUARGA PENERIMA MANFAAT"],
      ["r", "DATA KONDISI RUMAH"],
      ["b", "KEPEMILIKAN BARANG"],
      ["s", "KESEHATAN KELUARGA"],
      ["t", "TANGGUNGAN KEBUTUHAN HIDUP"],
      ["i", "INDIKATOR KEIMANAN"]
    ];
    var grandTotal = 0;
    for (var sg = 0; sg < scGroups.length; sg++) {
      var pf = scGroups[sg][0], labels = PDF_SCORING_LABELS_[pf];
      var subTot = 0;
      h += '<div class="sec">' + scGroups[sg][1] + '</div><table><tr><th style="width:26px;">No</th><th>Indikator</th><th>Jawaban</th><th style="width:55px;text-align:center;">Skor</th></tr>';
      for (var qi = 0; qi < labels.length; qi++) {
        var sItem = scoring[pf + (qi + 1)] || {};
        var scNum = parseInt(sItem.score, 10) || 0;
        subTot += scNum;
        h += '<tr><td style="text-align:center;">' + (qi + 1) + '</td><td>' + esc(labels[qi]) + '</td><td>' + esc(cleanScoringText_(sItem)) + '</td><td style="text-align:center;font-weight:bold;">' + scNum + '</td></tr>';
      }
      grandTotal += subTot;
      h += '<tr style="background:#f3f6f3;font-weight:bold;"><td colspan="3" style="text-align:right;">Sub-Total</td><td style="text-align:center;">' + subTot + '</td></tr></table>';
    }
    var finalTotal = parseInt(sv.totalScore, 10) || grandTotal;
    var rekSc = finalTotal >= 190 ? "Perhatian Khusus" : (finalTotal >= 143 ? "Layak dibantu" : (finalTotal >= 96 ? "Di Pertimbangkan" : "Tidak Layak"));
    h += '<div class="tot-box">TOTAL NILAI SKORING: ' + finalTotal + ' &nbsp;&nbsp;|&nbsp;&nbsp; REKOMENDASI SKORING: ' + rekSc + '</div>';
  } else if (meta.category === "organization") {
    h += '<div class="pb"></div><div class="hdr"><h1>LEMBAR VERIFIKASI LEMBAGA / ORGANISASI</h1><p>BAZNAS KABUPATEN BANYUMAS</p></div>';
    h += '<div class="sec">PROFIL LEMBAGA</div><table class="kv">' +
      row2("Nama Lembaga / Masjid / Mushola", fsd.namaLembagaProfil || sv.namaLembaga) +
      row2("Ketua Pengurus / Takmir", fsd.ketuaPengurus) +
      row2("Alamat Lembaga", fsd.alamatLembaga) +
      row2("Lamanya Berdiri", fsd.lamanyaBerdiri) +
      row2("No. SK Pendirian", fsd.noSK) +
      row2("Luas Bangunan", fsd.luasBangunan) +
      row2("Jumlah Santri / Jamaah / Anggota", fsd.jumlahAnggota) + '</table>';
    var oLabels = PDF_SCORING_LABELS_.o, oTot = 0;
    h += '<div class="sec">KONDISI TERKINI LEMBAGA / ORGANISASI</div><table><tr><th style="width:26px;">No</th><th>Indeks Penilaian</th><th>Kriteria</th><th style="width:55px;text-align:center;">Bobot</th></tr>';
    for (var oi = 0; oi < oLabels.length; oi++) {
      var oIt = scoring["o" + (oi + 1)] || {}, oSc = parseInt(oIt.score, 10) || 0; oTot += oSc;
      h += '<tr><td style="text-align:center;">' + (oi + 1) + '</td><td>' + esc(oLabels[oi]) + '</td><td>' + esc(cleanScoringText_(oIt)) + '</td><td style="text-align:center;font-weight:bold;">' + oSc + '</td></tr>';
    }
    var oKat = oTot >= 16 ? "Approve" : (oTot >= 6 ? "Komite" : "Reject");
    h += '</table><div class="tot-box">TOTAL SKORING: ' + oTot + ' &nbsp;&nbsp;|&nbsp;&nbsp; KUALIFIKASI: ' + oKat + '</div>';
  } else if (meta.category === "group") {
    h += '<div class="pb"></div><div class="hdr"><h1>LEMBAR VERIFIKASI KELOMPOK</h1><p>BAZNAS KABUPATEN BANYUMAS</p></div>';
    h += '<div class="sec">PROFIL KELOMPOK</div><table class="kv">' +
      row2("Nama Kelompok", fsd.namaKelompokProfil || sv.namaKelompok) +
      row2("Jenis Kelompok", fsd.jenisKelompok) +
      row2("Ketua Kelompok", fsd.ketuaKelompok || sv.namaKetuaKelompok) +
      row2("Alamat Kelompok", fsd.alamatKelompok) +
      row2("Lamanya Berdiri", fsd.lamanyaBerdiri) +
      row2("No. SK Pendirian", fsd.noSK) +
      row2("Jumlah Anggota", fsd.jumlahAnggota) + '</table>';
    h += '<div class="sec">DAFTAR ANGGOTA KELOMPOK (' + groupMembers.length + ')</div><table><tr><th style="width:24px;">No</th><th>Nama</th><th>Alamat</th><th>Pekerjaan / Usaha</th><th>Penghasilan / Untung</th><th>Keterangan</th></tr>';
    if (groupMembers.length === 0) {
      h += '<tr><td colspan="6" style="text-align:center;color:#666;">Belum ada data anggota</td></tr>';
    } else {
      for (var gm = 0; gm < groupMembers.length; gm++) {
        var m = groupMembers[gm];
        h += '<tr><td style="text-align:center;">' + (gm + 1) + '</td><td>' + esc(m.nama) + '</td><td>' + esc(m.alamat) + '</td><td>' + esc(m.pekerjaan) + '</td><td>' + esc(m.penghasilan) + '</td><td>' + esc(m.keterangan) + '</td></tr>';
      }
    }
    h += '</table>';
    if (code === "10") {
      var gLabels = PDF_SCORING_LABELS_.g, gTot = 0;
      h += '<div class="sec">VERIFIKASI KELOMPOK (TERNAK)</div><table><tr><th style="width:26px;">No</th><th>Indeks Penilaian</th><th>Kriteria</th><th style="width:55px;text-align:center;">Bobot</th></tr>';
      for (var gi = 0; gi < gLabels.length; gi++) {
        var gIt = scoring["g" + (gi + 1)] || {}, gSc = parseInt(gIt.score, 10) || 0; gTot += gSc;
        h += '<tr><td style="text-align:center;">' + (gi + 1) + '</td><td>' + esc(gLabels[gi]) + '</td><td>' + esc(cleanScoringText_(gIt)) + '</td><td style="text-align:center;font-weight:bold;">' + gSc + '</td></tr>';
      }
      var gKat = gTot >= 28 ? "Approve" : (gTot >= 14 ? "Komite" : "Reject");
      h += '</table><div class="tot-box">TOTAL SKORING: ' + gTot + ' &nbsp;&nbsp;|&nbsp;&nbsp; KUALIFIKASI: ' + gKat + '</div>';
    }
  }

  // === HASIL ANALISIS SPESIFIK PER FORM (01-13) ===
  h += '<div class="sec">HASIL ANALISIS (' + esc(meta.jenis) + ' — ' + esc(meta.permohonan) + ')</div><table class="kv">';
  if (code === "01") {
    h += row2("Kelayakan Pemohon", fsd.kelayakan) + row2("Asnaf", fsd.asnaf) +
         row2("Dokumen Kepemilikan / FC SHM", fsd.dokumenSHM) + row2("Atas Nama Kepemilikan Rumah", fsd.atasNamaRumah) + '</table>';
    var irMap = fsd.indeksRumah || {};
    var irList = [["ukuran","Ukuran Rumah"],["dinding","Dinding Rumah"],["lantai","Lantai"],["atap","Atap"],["sanitasi","Sanitasi"],["listrik","Listrik"],["kepemilikan","Kepemilikan Rumah"]];
    h += '<table><tr><th style="width:24px;">No</th><th>Indeks Rumah</th><th>Jenis Bangunan</th><th>Kondisi</th><th>Catatan</th></tr>';
    for (var ri = 0; ri < irList.length; ri++) {
      var rObj = irMap[irList[ri][0]] || {};
      h += '<tr><td style="text-align:center;">' + (ri + 1) + '</td><td>' + irList[ri][1] + '</td><td>' + esc(rObj.jenis || "-") + '</td><td>' + esc(rObj.kondisi || "-") + '</td><td>' + esc(rObj.catatan || "-") + '</td></tr>';
    }
    h += '</table>';
  } else if (code === "02") {
    h += row2("Nama Pasien", fsd.namaPasien) + row2("Diagnosa Penyakit", fsd.diagnosaPenyakit) +
         row2("BPJS / KIS", fsd.bpjs) + row2("Surat Pemberitahuan Tunggakan", fsd.suratTunggakan) +
         row2("Kelayakan Pemohon", fsd.kelayakan) + row2("Asnaf", fsd.asnaf) +
         row2("Riwayat Penyakit", fsd.riwayatPenyakit) + row2("Pengobatan", fsd.jenisPengobatan) +
         row2("Layanan Kesehatan", fsd.layananKesehatan) + row2("Total Biaya Pengobatan", formatRupiah_(fsd.totalBiayaPengobatan || 0)) +
         row2("Kendala Pengobatan", fsd.kendalaPengobatan) + row2("Bantuan yang Dibutuhkan", fsd.bantuanDibutuhkan) + '</table>';
  } else if (code === "03") {
    h += row2("Nama Siswa", fsd.namaSiswa) + row2("Asal Sekolah", fsd.asalSekolah) +
         row2("Surat Tunggakan Pendidikan", fsd.suratTunggakan) + row2("Kelayakan Pemohon", fsd.kelayakan) + row2("Asnaf", fsd.asnaf) + '</table>';
    var ipMap = fsd.indeksPendidikan || {};
    var ipList = [["spp","SPP"],["seragam","Seragam"],["ukt","UKT / Daftar Ulang"],["infak","Infak"],["lainnya","Lainnya"]];
    var totPend = 0;
    h += '<table><tr><th style="width:24px;">No</th><th>Indeks Biaya Pendidikan</th><th>Status / Jenis</th><th style="text-align:right;">Nominal</th><th>Catatan</th></tr>';
    for (var pi = 0; pi < ipList.length; pi++) {
      var pObj = ipMap[ipList[pi][0]] || {}, pNom = parseFloat(pObj.nominal) || 0; totPend += pNom;
      h += '<tr><td style="text-align:center;">' + (pi + 1) + '</td><td>' + ipList[pi][1] + '</td><td>' + esc(pObj.jenis || "-") + '</td><td style="text-align:right;">' + formatRupiah_(pNom) + '</td><td>' + esc(pObj.catatan || "-") + '</td></tr>';
    }
    h += '<tr style="font-weight:bold;background:#f3f6f3;"><td colspan="3" style="text-align:right;">TOTAL</td><td style="text-align:right;">' + formatRupiah_(totPend) + '</td><td></td></tr></table>';
  } else if (code === "04") {
    h += row2("Surat Perjanjian Hutang", fsd.suratHutang) + row2("Kelayakan Pemohon", fsd.kelayakan) + row2("Asnaf", fsd.asnaf) +
         row2("Keperluan Berhutang", fsd.keperluanHutang) + row2("Nominal Hutang", formatRupiah_(fsd.nominalHutang || 0)) + row2("Peminjam", fsd.peminjam) + '</table>';
  } else if (code === "05") {
    h += row2("Jenis Usaha", fsd.jenisUsaha) + row2("Bantuan yang Dibutuhkan", fsd.bantuanDibutuhkan) + row2("Asnaf", fsd.asnaf) + '</table>';
    var uLabels = PDF_SCORING_LABELS_.u, uTot = 0;
    h += '<table><tr><th style="width:24px;">No</th><th>Indeks Penilaian Usaha Produktif</th><th>Kriteria</th><th style="width:55px;text-align:center;">Bobot</th></tr>';
    for (var ui = 0; ui < uLabels.length; ui++) {
      var uIt = scoring["u" + (ui + 1)] || {}, uSc = parseInt(uIt.score, 10) || 0; uTot += uSc;
      h += '<tr><td style="text-align:center;">' + (ui + 1) + '</td><td>' + esc(uLabels[ui]) + '</td><td>' + esc(cleanScoringText_(uIt)) + '</td><td style="text-align:center;font-weight:bold;">' + uSc + '</td></tr>';
    }
    var uKat = uTot >= 22 ? "Approve" : (uTot >= 9 ? "Komite" : "Reject");
    h += '</table><div class="tot-box">HASIL SCORING USAHA: ' + uTot + ' &nbsp;&nbsp;|&nbsp;&nbsp; KATEGORI: ' + uKat + '</div>';
  } else if (code === "06") {
    h += row2("Korban Jiwa", fsd.korbanJiwa) + row2("Asnaf", fsd.asnaf) +
         row2("Tanggal / Waktu Kejadian", (fsd.tglKejadian || "-") + " " + (fsd.waktuKejadian || "")) +
         row2("Jenis Bencana", fsd.jenisBencana) + row2("Lokasi Kejadian", fsd.lokasiKejadian) +
         row2("Penyebab", fsd.penyebab) + row2("Kerusakan", fsd.kerusakan) +
         row2("Kerugian", fsd.kerugian) + row2("Penanganan yang Sudah Dilakukan", fsd.penanganan) + '</table>';
  } else if (code === "07") {
    h += row2("Kelayakan Pemohon", fsd.kelayakan) + row2("Asnaf", fsd.asnaf) +
         row2("Kegiatan Sehari-hari", fsd.kegiatanSehariHari) + row2("Nama Pendamping", fsd.namaPendamping) +
         row2("Status Pendamping", fsd.statusPendamping) + row2("Bantuan yang Pernah Diterima", fsd.bantuanPernahDiterima) + '</table>';
  } else if (code === "08") {
    h += row2("Jenis Permohonan Bantuan", fsd.jenisPermohonanBantuan) + row2("Bantuan yang Dimohon", fsd.bantuanDimohon) +
         row2("Sertifikat Wakaf (Masjid/Mushola)", fsd.sertifikatWakaf) + row2("RAB dalam Proposal", fsd.rabProposal) +
         row2("Fungsi & Tujuan Permohonan", fsd.fungsiTujuan) + '</table>';
  } else if (code === "09") {
    h += row2("Tanggal Pelaksanaan Kegiatan", fsd.tglKegiatan) + row2("Tempat Pelaksanaan Kegiatan", fsd.tempatKegiatan) +
         row2("Jenis Kegiatan", fsd.jenisKegiatan) + row2("Permohonan Bantuan Berupa", fsd.permohonanBerupa) + '</table>';
  } else if (code === "10") {
    h += row2("Kelayakan Kelompok", fsd.kelayakan) + row2("Jenis Permohonan Ternak", fsd.jenisTernak) +
         row2("Jumlah Permohonan Bantuan", fsd.jumlahPermohonanBantuan) + '</table>';
  } else if (code === "11" || code === "13") {
    h += row2("Nama Kelompok", sv.namaKelompok) + row2("Jenis Permohonan Bantuan", fsd.jenisPermohonanBantuan) +
         row2("Jumlah Permohonan Bantuan", fsd.jumlahPermohonanBantuan) + '</table>';
  } else if (code === "12") {
    h += row2("Nama Pasien", fsd.namaPasien) + row2("Diagnosa Penyakit", fsd.diagnosaPenyakit) +
         row2("BPJS / KIS", fsd.bpjs) + row2("Surat Pemberitahuan Tunggakan", fsd.suratTunggakan) +
         row2("Kelayakan Pemohon", fsd.kelayakan) + row2("Asnaf", fsd.asnaf) +
         row2("Kondisi Terkini Pasien", fsd.kondisiPasien) + row2("Alat Kesehatan yang Dibutuhkan", fsd.alatKesehatan) +
         row2("Kegunaan Alat Kesehatan", fsd.kegunaanAlkes) + '</table>';
  } else {
    h += '</table>';
  }

  // Catatan Analisis & Rekomendasi Bantuan
  h += '<table class="kv">' +
    row2("Catatan Analisis Surveyor", sv.hasilAnalisis) +
    row2("Bentuk Bantuan", (fsd.bentukBantuan || "-") + (fsd.nilaiBantuan ? " — " + fsd.nilaiBantuan : "")) +
    row2("Sifat Bantuan", fsd.sifatBantuan) +
    row2("Tindak Lanjut", fsd.tindakLanjut) +
    row2("Catatan Rekomendasi", sv.rekomendasi) + '</table>';

  // Tanda Tangan Surveyor, Kabag, WK II
  h += '<table style="margin-top:10px;"><tr>' +
    '<td style="width:33%;text-align:center;">Surveyor<br>Tanggal: ' + esc(tglStr) + '<br>' +
    (sigSurvUri ? '<img class="sig-img" src="' + sigSurvUri + '"/>' : '<br><br><br>') +
    '<strong>' + esc(sv.surveyor || "___________________") + '</strong></td>' +
    '<td style="width:34%;text-align:center;">Kabag Pendistribusian &amp; Pendayagunaan<br>Tanggal: _______________<br><br><br><br><strong>Mitha Prawitha, S.TP.</strong></td>' +
    '<td style="width:33%;text-align:center;">WK II Bag. Pendistribusian &amp; Pendayagunaan<br>Tanggal: _______________<br><br><br><br><strong>Drs. H. Abdul Munir</strong></td>' +
    '</tr></table>';

  h += '</body></html>';
  return h;
}

// ============================================================
// STAGE 7: GENERATE SPB PDF (Surat Perintah Bayar) -> Supabase Storage
// ============================================================
function generateSPBPDF(surveyId, spbNama, spbNominal, payMethod, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || ["admin1", "superadmin"].indexOf(auth.role) < 0) {
      return { success: false, message: "Sesi tidak valid atau role tidak berhak membuat SPB." };
    }
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("Surveys");
    if (!sheet || sheet.getLastRow() <= 1) return { success: false, message: "Data survey tidak ditemukan." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0].map(function(h){return String(h).trim();});
    var idCol = headers.indexOf("id");
    var sv = null;
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][idCol]) === String(surveyId)) {
        sv = {};
        for (var j = 0; j < headers.length; j++) sv[headers[j]] = data[i][j];
        break;
      }
    }
    if (!sv) return { success: false, message: "Survey tidak ditemukan." };

    var penerima = String(spbNama || sv.pemohonNama || sv.namaKelompok || sv.namaLembaga || "-").trim();
    var nominalNum = parseInt(spbNominal, 10) || 0;
    var metode = String(payMethod || "Transfer").trim();
    var tglCetak = Utilities.formatDate(new Date(), "Asia/Jakarta", "dd MMMM yyyy");
    var escHtml = function(s) {
      return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
    };

    var html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><style>' +
      'body{font-family:Arial,sans-serif;padding:32px;color:#111;font-size:12pt;line-height:1.5;}' +
      '.header{text-align:center;border-bottom:2px solid #1d7613;padding-bottom:12px;margin-bottom:20px;}' +
      '.header h2{margin:0;color:#1d7613;font-size:15pt;}' +
      '.header p{margin:4px 0 0;font-size:10pt;color:#444;}' +
      'h3{text-align:center;text-decoration:underline;margin:16px 0 20px;font-size:13pt;}' +
      'table{width:100%;border-collapse:collapse;margin:12px 0 24px;}' +
      'td{padding:8px 10px;border:1px solid #ccc;vertical-align:top;}' +
      'td.lbl{width:34%;font-weight:bold;background:#f4f7f4;}' +
      '.ttd{margin-top:40px;width:100%;border:none;}' +
      '.ttd td{border:none;text-align:center;width:50%;padding-top:12px;}' +
      '</style></head><body>' +
      '<div class="header"><h2>BAZNAS KABUPATEN BANYUMAS</h2><p>SURAT PERINTAH BAYAR (SPB) — ASNAF GUARDIAN</p></div>' +
      '<h3>SURAT PERINTAH BAYAR</h3>' +
      '<table>' +
      '<tr><td class="lbl">ID Survey</td><td>' + escHtml(surveyId) + '</td></tr>' +
      '<tr><td class="lbl">Tanggal Terbit</td><td>' + escHtml(tglCetak) + '</td></tr>' +
      '<tr><td class="lbl">Jenis Bantuan</td><td>' + escHtml(normFormCode_(sv.formTypeCode) + " - " + (sv.formTypeName || "-")) + '</td></tr>' +
      '<tr><td class="lbl">Nama Penerima</td><td><strong>' + escHtml(penerima) + '</strong></td></tr>' +
      '<tr><td class="lbl">Alamat</td><td>' + escHtml(sv.pemohonAlamat || "-") + '</td></tr>' +
      '<tr><td class="lbl">Nominal Bantuan</td><td><strong>' + escHtml(formatRupiah_(nominalNum)) + '</strong></td></tr>' +
      '<tr><td class="lbl">Metode Pembayaran</td><td>' + escHtml(metode) + '</td></tr>' +
      '<tr><td class="lbl">Dibuat Oleh</td><td>' + escHtml(auth.username) + '</td></tr>' +
      '</table>' +
      '<table class="ttd"><tr><td>Disetujui Oleh,<br><br><br><br>_______________________<br>Pimpinan / Kabid</td>' +
      '<td>Purwokerto, ' + escHtml(tglCetak) + '<br>PIC / Admin,<br><br><br><br>_______________________<br>' + escHtml(auth.username) + '</td></tr></table>' +
      '</body></html>';

    var pdfBlob = Utilities.newBlob(html, "text/html", "spb.html").getAs("application/pdf");
    var fileName = "SPB_" + sanitizeFileName_(surveyId) + "_" + Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyyMMdd_HHmmss") + ".pdf";
    var storagePath = "surveys/" + sanitizeFileName_(surveyId) + "/spb/" + fileName;

    var upRes = sbUploadFile_(storagePath, pdfBlob.getBytes(), "application/pdf");
    if (!upRes.success) return { success: false, message: upRes.message };

    var filesSheet = ss.getSheetByName("Files");
    if (filesSheet) {
      filesSheet.appendRow([surveyId, fileName, "spb_pdf", "application/pdf", upRes.path, upRes.storageRef, new Date().toISOString()]);
    }

    var signedUrl = sbCreateSignedUrl_(upRes.path, 3600);
    return { success: true, url: signedUrl, storagePath: upRes.path, message: "SPB PDF berhasil dibuat!" };
  } catch (e) {
    Logger.log("generateSPBPDF error: " + e.toString());
    return { success: false, message: "Gagal membuat SPB PDF: " + e.toString() };
  }
}


// ============================================================
// INSERT GAMBAR TANDA TANGAN KE DOKUMEN
// ============================================================

/**
 * Cari {{tagName}} di dokumen, hapus teks tag, lalu insert gambar di posisi itu.
 * Bisa handle: base64 data URL, Google Drive URL, atau Google Drive file ID.
 */
function insertImageAtTag_(body, tagName, imageData) {
  if (!imageData || String(imageData).trim() === "") {
    // Tidak ada data gambar → hapus placeholder saja
    body.replaceText("\\{\\{" + tagName + "\\}\\}", "");
    return;
  }

  // Siapkan image blob
  var blob = getImageBlob_(imageData, tagName);
  if (!blob) {
    Logger.log("insertImageAtTag: gagal ambil blob untuk " + tagName);
    body.replaceText("\\{\\{" + tagName + "\\}\\}", "");
    return;
  }

  // Cari posisi tag di dokumen
  var pattern = "\\{\\{" + tagName + "\\}\\}";
  var found = body.findText(pattern);
  if (!found) {
    Logger.log("insertImageAtTag: tag {{" + tagName + "}} tidak ditemukan di template");
    return;
  }

  // Ambil paragraph induk
  var element = found.getElement();
  var parent  = element.getParent();

  // Hapus teks tag
  body.replaceText(pattern, "");

  // Insert inline image di paragraph
  try {
    var para = null;
    if (parent.getType() === DocumentApp.ElementType.PARAGRAPH) {
      para = parent.asParagraph();
    } else if (parent.getType() === DocumentApp.ElementType.TABLE_CELL) {
      // Kalau tag ada di dalam tabel, ambil paragraph pertama di cell
      para = parent.asTableCell().getChild(0);
      if (para.getType() !== DocumentApp.ElementType.PARAGRAPH) para = null;
    }

    if (para) {
      var img = para.appendInlineImage(blob);
      img.setWidth(SIG_WIDTH);
      img.setHeight(SIG_HEIGHT);
      Logger.log("insertImageAtTag: berhasil insert " + tagName + " (" + SIG_WIDTH + "x" + SIG_HEIGHT + "pt)");
    }
  } catch (e) {
    Logger.log("insertImageAtTag error " + tagName + ": " + e);
  }
}

/**
 * Konversi imageData (Supabase sb:// path / base64 / Drive URL / file ID) → Blob
 */
function getImageBlob_(imageData, name) {
  try {
    var str = String(imageData).trim();

    // 0. Supabase Storage path (sb://surveys/...)
    if (sbIsStoragePath_(str)) {
      return sbDownloadBlob_(str, name + ".png");
    }

    // 1. Base64 data URL (dari canvas.toDataURL)
    if (str.indexOf("data:image") === 0) {
      var raw = str.split(",")[1];
      if (!raw) return null;
      return Utilities.newBlob(Utilities.base64Decode(raw), "image/png", name + ".png");
    }

    // 2. Google Drive URL (legacy fallback)
    if (str.indexOf("drive.google.com") >= 0 || str.indexOf("/d/") >= 0) {
      var match = str.match(/[-\w]{25,}/);
      if (match) {
        return DriveApp.getFileById(match[0]).getBlob();
      }
    }

    // 3. Langsung file ID (legacy fallback)
    if (/^[-\w]{25,}$/.test(str)) {
      return DriveApp.getFileById(str).getBlob();
    }

  } catch (e) {
    Logger.log("getImageBlob error for " + name + ": " + e);
  }
  return null;
}

/**
 * Debug: log semua {{TAG}} yang masih tersisa di dokumen setelah replacement
 */
function logUnreplacedTags_(body) {
  var text = body.getText();
  var matches = text.match(/\{\{[A-Z_0-9]+\}\}/g);
  if (matches && matches.length > 0) {
    Logger.log("⚠️ Tag yang BELUM ter-replace: " + matches.join(", "));
  } else {
    Logger.log("✅ Semua tag berhasil di-replace");
  }
}


// ============================================================
// FUNGSI PEMBANTU: buildReplacementMap
// ============================================================
function buildReplacementMap_(sv, ss) {
  var m = {};

  // --- A. Data Umum ---
  m["HARI_TANGGAL"]       = formatTanggal_(sv.surveyDate);
  m["TANGGAL_SURVEY"]     = formatTanggal_(sv.surveyDate);
  m["TANGGAL_MASUK"]      = formatTanggal_(sv.createdAt || sv.surveyDate);
  m["PETUGAS"]            = sv.officerName || sv.surveyor || "-";
  m["PETUGAS_SURVEY"]     = sv.surveyor || "-";
  m["PENERIMA_BERKAS"]    = sv.officerName || "-";
  m["SURVEY_ID"]          = sv.id || "-";
  m["FORM_CODE"]          = sv.formTypeCode || "-";
  m["FORM_NAME"]          = sv.formTypeName || "-";

  // --- B. Data Pemohon ---
  m["NAMA"]               = sv.pemohonNama || "-";
  m["NIK"]                = sv.pemohonNIK || "-";
  m["TTL"]                = sv.pemohonTempatTglLahir || "-";
  m["JENIS_KELAMIN"]      = sv.pemohonJenisKelamin || "-";
  m["ALAMAT"]             = sv.pemohonAlamat || "-";
  m["PEKERJAAN"]          = sv.pemohonPekerjaan || "-";
  m["NO_TELP"]            = sv.pemohonNoTelp || "-";
  m["NAMA_PEMILIK_TELP"]  = sv.pemohonNamaPemilikTelp || "-";

  // --- C. Data Kelompok ---
  m["NAMA_KELOMPOK"]      = sv.namaKelompok || "-";
  m["KETUA_KELOMPOK"]     = sv.namaKetuaKelompok || "-";

  // --- D. Data Lembaga ---
  m["NAMA_LEMBAGA"]       = sv.namaLembaga || "-";
  m["JABATAN_LEMBAGA"]    = sv.jabatanDalamLembaga || "-";

  // --- E. Permasalahan ---
  m["KRONOLOGI"]          = sv.kronologi || "-";
  m["KENDALA"]            = sv.kendala || "-";
  m["USAHA"]              = sv.usahaYangDilakukan || "-";

  // --- F. Hasil Analisis & Catatan ---
  m["HASIL_ANALISIS"]     = sv.hasilAnalisis || "-";
  m["CATATAN_ANALISIS"]   = sv.hasilAnalisis || "-";  // alias
  m["CATATAN"]            = sv.hasilAnalisis || "-";   // alias
  m["REKOMENDASI"]        = sv.rekomendasi || "-";
  m["REVIEW_NOTES"]       = sv.reviewNotes || "";
  m["TOTAL_NILAI"]        = String(sv.totalScore || 0);

  // --- G. Form-Specific Data ---
  var fsd = {};
  try { fsd = JSON.parse(sv.formSpecificData || "{}"); } catch (e) { fsd = {}; }

  m["NAMA_KK"]            = fsd.namaKK || "-";
  m["JUMLAH_JIWA"]        = fsd.jumlahJiwa || "-";
  m["ASNAF"]              = fsd.asnaf || "-";
  m["KELAYAKAN"]          = fsd.kelayakan || "-";
  m["DOKUMEN_SHM"]        = fsd.dokumenSHM || "-";
  m["ATAS_NAMA_RUMAH"]    = fsd.atasNamaRumah || "-";

  // Income data
  var inc = fsd.incomeData || {};
  var incomeKeys = [
    "usahaPokokSuami", "usahaPokokIstri", "usahaLainnya",
    "dariOrangTua", "dariAnakMenantu", "penghasilanLainnya"
  ];
  var incomeLabels = [
    "INCOME_SUAMI", "INCOME_ISTRI", "INCOME_LAINNYA",
    "INCOME_ORTU", "INCOME_ANAK", "INCOME_LAIN"
  ];
  var totalHari = 0, totalBulan = 0;
  for (var ii = 0; ii < incomeKeys.length; ii++) {
    var incItem = inc[incomeKeys[ii]] || {};
    var perHari = parseFloat(incItem.perHari) || 0;
    var perBulan = parseFloat(incItem.perBulan) || 0;
    m[incomeLabels[ii] + "_HARI"]  = formatRupiah_(perHari);
    m[incomeLabels[ii] + "_BULAN"] = formatRupiah_(perBulan);
    totalHari += perHari;
    totalBulan += perBulan;
  }
  m["TOTAL_INCOME_HARI"]  = formatRupiah_(totalHari);
  m["TOTAL_INCOME_BULAN"] = formatRupiah_(totalBulan);
  m["TOTAL_PENGELUARAN"]  = formatRupiah_(inc.totalPengeluaran || 0);

  // Group-specific
  m["NAMA_KELOMPOK_PROFIL"] = fsd.namaKelompokProfil || "-";
  m["JENIS_KELOMPOK"]       = fsd.jenisKelompok || "-";
  m["KETUA_KELOMPOK_PROFIL"]= fsd.ketuaKelompok || "-";
  m["ALAMAT_KELOMPOK"]      = fsd.alamatKelompok || "-";
  m["LAMANYA_BERDIRI"]      = fsd.lamanyaBerdiri || "-";
  m["NO_SK"]                = fsd.noSK || "-";
  m["JUMLAH_ANGGOTA"]       = fsd.jumlahAnggota || "-";

  // Organization-specific
  m["NAMA_LEMBAGA_PROFIL"]  = fsd.namaLembagaProfil || "-";
  m["KETUA_PENGURUS"]       = fsd.ketuaPengurus || "-";
  m["ALAMAT_LEMBAGA"]       = fsd.alamatLembaga || "-";
  m["LUAS_BANGUNAN"]        = fsd.luasBangunan || "-";

  // Emergency-specific
  m["TGL_KEJADIAN"]         = fsd.tglKejadian || "-";
  m["WAKTU_KEJADIAN"]       = fsd.waktuKejadian || "-";
  m["JENIS_BENCANA"]        = fsd.jenisBencana || "-";
  m["LOKASI_KEJADIAN"]      = fsd.lokasiKejadian || "-";
  m["PENYEBAB"]             = fsd.penyebab || "-";
  m["KERUSAKAN"]            = fsd.kerusakan || "-";
  m["KERUGIAN"]             = fsd.kerugian || "-";
  m["PENANGANAN"]           = fsd.penanganan || "-";
  m["KORBAN_JIWA"]          = fsd.korbanJiwa || "-";
  m["ASNAF_DARURAT"]        = fsd.asnaf || "-";

  // --- H. Scoring Data ---
  var scoring = {};
  try { scoring = JSON.parse(sv.skoringData || "{}"); } catch (e) { scoring = {}; }

  for (var ki = 1; ki <= 10; ki++) {
    var kItem = scoring["k" + ki] || {};
    m["K" + ki] = cleanScoringText_(kItem);
    m["K" + ki + "_SCORE"] = String(kItem.score || 0);
  }

  for (var ri = 1; ri <= 14; ri++) {
    var rItem = scoring["r" + ri] || {};
    m["R" + ri] = cleanScoringText_(rItem);
    m["R" + ri + "_SCORE"] = String(rItem.score || 0);
  }

  for (var bi = 1; bi <= 6; bi++) {
    var bItem = scoring["b" + bi] || {};
    m["B" + bi] = cleanScoringText_(bItem);
    m["B" + bi + "_SCORE"] = String(bItem.score || 0);
  }

  for (var si = 1; si <= 6; si++) {
    var sItem = scoring["s" + si] || {};
    m["S" + si] = cleanScoringText_(sItem);
    m["S" + si + "_SCORE"] = String(sItem.score || 0);
  }

  for (var ti = 1; ti <= 5; ti++) {
    var tItem = scoring["t" + ti] || {};
    m["T" + ti] = cleanScoringText_(tItem);
    m["T" + ti + "_SCORE"] = String(tItem.score || 0);
  }

  for (var imi = 1; imi <= 5; imi++) {
    var iItem = scoring["i" + imi] || {};
    m["I" + imi] = cleanScoringText_(iItem);
    m["I" + imi + "_SCORE"] = String(iItem.score || 0);
  }

  for (var oi = 1; oi <= 5; oi++) {
    var oItem = scoring["o" + oi] || {};
    m["O" + oi] = cleanScoringText_(oItem);
    m["O" + oi + "_SCORE"] = String(oItem.score || 0);
  }

  for (var gi = 1; gi <= 10; gi++) {
    var gItem = scoring["g" + gi] || {};
    m["G" + gi] = cleanScoringText_(gItem);
    m["G" + gi + "_SCORE"] = String(gItem.score || 0);
  }

  for (var gui = 1; gui <= 5; gui++) {
    var guItem = scoring["gu" + gui] || {};
    m["GU" + gui] = cleanScoringText_(guItem);
    m["GU" + gui + "_SCORE"] = String(guItem.score || 0);
  }

  // Sub-total per kategori
  var subK = calcSubScore_(scoring, "k", 10);
  var subR = calcSubScore_(scoring, "r", 14);
  var subB = calcSubScore_(scoring, "b", 6);
  var subS = calcSubScore_(scoring, "s", 6);
  var subT = calcSubScore_(scoring, "t", 5);
  var subI = calcSubScore_(scoring, "i", 5);

  m["SCORE_KELUARGA"]   = String(subK);
  m["SCORE_RUMAH"]      = String(subR);
  m["SCORE_BARANG"]     = String(subB);
  m["SCORE_KESEHATAN"]  = String(subS);
  m["SCORE_TANGGUNGAN"] = String(subT);
  m["SCORE_KEIMANAN"]   = String(subI);

  // Auto-sum total
  var autoTotal = subK + subR + subB + subS + subT + subI;
  if (!sv.totalScore || parseInt(sv.totalScore) === 0) {
    m["TOTAL_NILAI"] = String(autoTotal);
  }

  // --- I. Kelengkapan Persyaratan ---
  var kel = [];
  try { kel = JSON.parse(sv.kelengkapanPersyaratan || "[]"); } catch (e) { kel = []; }
  m["KELENGKAPAN"] = kel.length > 0 ? kel.join(", ") : "-";
  for (var kli = 0; kli < 10; kli++) {
    m["KEL_" + (kli + 1)] = kli < kel.length ? kel[kli] : "";
  }
  var kelMap = {
    "CEK_KTP":    "Foto Copy KTP Pemohon",
    "CEK_KK":     "Foto Copy Kartu Keluarga Pemohon",
    "CEK_UPZ":    "Rekomendasi UPZ",
    "CEK_SHM":    "FC SHM / SPPT",
    "CEK_TAKMIR": "Rekomendasi Takmir Masjid",
    "CEK_SKTM":   "Surat Keterangan Tidak Mampu asli dari Desa/Kelurahan",
    "CEK_SURAT":  "Surat Permohonan",
    "CEK_FOTO":   "Foto Kondisi Rumah"
  };
  for (var cekTag in kelMap) {
    m[cekTag] = kel.indexOf(kelMap[cekTag]) >= 0 ? "✓" : "";
  }

  // --- J. Mengenal BAZNAS ---
  var mb = [];
  try { mb = JSON.parse(sv.mengenalBaznas || "[]"); } catch (e) { mb = []; }
  m["MENGENAL_BAZNAS"] = mb.length > 0 ? mb.join(", ") : "-";
  var mbMap = {
    "CEK_RADIO":      "Radio",
    "CEK_TV":         "Televisi",
    "CEK_KORAN":      "Koran",
    "CEK_SPANDUK":    "Spanduk",
    "CEK_SOSMED":     "Media Sosial",
    "CEK_LAINNYA_MB": "Lainnya"
  };
  for (var mbTag in mbMap) {
    m[mbTag] = mb.indexOf(mbMap[mbTag]) >= 0 ? "✓" : "";
  }

  // --- K. Lokasi ---
  m["LATITUDE"]   = sv.latitude || "-";
  m["LONGITUDE"]  = sv.longitude || "-";
  m["KOORDINAT"]  = (sv.latitude && sv.longitude) ? sv.latitude + ", " + sv.longitude : "-";
  m["GOOGLE_MAPS"] = (sv.latitude && sv.longitude)
    ? "https://maps.google.com/?q=" + sv.latitude + "," + sv.longitude
    : "-";

  // --- L. Rekomendasi Skoring ---
  var ts = parseInt(sv.totalScore) || autoTotal;
  var rekScore = "-";
  if (ts >= 190) rekScore = "Perhatian Khusus";
  else if (ts >= 143) rekScore = "Layak dibantu";
  else if (ts >= 96) rekScore = "Di Pertimbangkan";
  else if (ts >= 50) rekScore = "Tidak Layak";
  m["REKOMENDASI_SKORING"] = rekScore;

  // NOTE: TANDA_TANGAN_PEMOHON dan TANDA_TANGAN_SURVEYOR TIDAK di sini
  // karena di-handle sebagai IMAGE (bukan teks) di insertImageAtTag_()

  return m;
}


// ============================================================
// HELPER FUNCTIONS
// ============================================================

function getPdfFolder_() {
  if (PDF_FOLDER_ID) {
    return DriveApp.getFolderById(PDF_FOLDER_ID);
  }
  var folderName = "ASNAF GUARDIAN - PDF Surveys";
  var folders = DriveApp.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(folderName);
}

function formatTanggal_(dateVal) {
  if (!dateVal) return "-";
  try {
    var d = new Date(dateVal);
    if (isNaN(d.getTime())) return String(dateVal);
    var hariNama = ["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];
    var bulanNama = ["Januari","Februari","Maret","April","Mei","Juni",
                     "Juli","Agustus","September","Oktober","November","Desember"];
    return hariNama[d.getDay()] + ", " + d.getDate() + " " + bulanNama[d.getMonth()] + " " + d.getFullYear();
  } catch (e) {
    return String(dateVal);
  }
}

function formatRupiah_(num) {
  if (!num || num === 0) return "-";
  var n = Number(num);
  var intPart = Math.floor(n).toString();
  var result = "";
  var count = 0;
  for (var i = intPart.length - 1; i >= 0; i--) {
    result = intPart[i] + result;
    count++;
    if (count % 3 === 0 && i > 0) result = "." + result;
  }
  return "Rp " + result;
}

function cleanScoringText_(item) {
  if (!item) return "-";
  var text = String(item.text || item || "-");
  return text.replace(/\s*\(\d+\)\s*$/, "") || "-";
}

function calcSubScore_(scoring, prefix, count) {
  var total = 0;
  for (var n = 1; n <= count; n++) {
    var item = scoring[prefix + n] || {};
    total += parseInt(item.score) || 0;
  }
  return total;
}


// ===== GET USERS (SUPABASE PROFILES) =====
function getUsers(token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || ["admin1","admin2","superadmin"].indexOf(auth.role) < 0) return [];
    return sbListProfiles_();
  } catch(e) { return []; }
}

// ===== CLEAN OLD LOCATIONS =====
function cleanOldLocations() {
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("Locations");
    if (!sheet || sheet.getLastRow() <= 1) return;
    var data = sheet.getDataRange().getValues();
    var threeDaysAgo = new Date(Date.now()-3*24*60*60*1000);
    var rowsToDelete = [];
    for (var i = 1; i < data.length; i++) { if (new Date(data[i][0]) < threeDaysAgo) rowsToDelete.push(i+1); }
    for (var j = rowsToDelete.length-1; j >= 0; j--) sheet.deleteRow(rowsToDelete[j]);
  } catch(e) { Logger.log("Clean error: "+e.toString()); }
}

// ===== TEST =====
function testSetup_() { setupSheets_(); }


// ============================================================
// ROLLBACK WORKFLOW — Superadmin Only
// ============================================================
// Kembalikan survey ke tahap sebelumnya (atau buka kembali survey yang ditolak).
// Hanya bisa dipanggil oleh superadmin (diverifikasi via Supabase Auth + profiles).

function rollbackWorkflow(surveyId, targetStage, reason, username, token) {
  try {
    var auth = getSessionUser_(token);
    if (!auth || auth.role !== "superadmin") return { success:false, message:"Hanya Superadmin yang bisa rollback workflow." };
    username = auth.username;
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = ss.getSheetByName("Surveys");
    if (!sheet) return { success: false, message: "Sheet tidak ditemukan." };

    var data = sheet.getDataRange().getValues();
    var headers = data[0].map(function(h) { return String(h).trim(); });
    var idCol = headers.indexOf("id");
    var stageCol = headers.indexOf("workflowStage");
    var statusCol = headers.indexOf("status");
    var wfDataCol = headers.indexOf("workflowData");

    if (idCol === -1 || stageCol === -1) {
      return { success: false, message: "Kolom id/workflowStage tidak ditemukan." };
    }

    // Find the survey
    var targetRow = -1;
    var currentStage = 0;
    var currentStatus = "";
    var currentWfData = "{}";

    for (var i = 1; i < data.length; i++) {
      if (String(data[i][idCol]) === String(surveyId)) {
        targetRow = i + 1;
        currentStage = parseInt(data[i][stageCol], 10) || 2;
        currentStatus = statusCol >= 0 ? String(data[i][statusCol] || "").trim().toLowerCase() : "";
        currentWfData = String(data[i][wfDataCol] || "{}");
        break;
      }
    }

    if (targetRow === -1) return { success: false, message: "Survey tidak ditemukan." };

    // Validate target stage (if ditolak, allow resetting at currentStage or earlier)
    targetStage = parseInt(targetStage, 10);
    var maxAllowedTarget = currentStatus === "ditolak" ? currentStage : (currentStage - 1);
    if (isNaN(targetStage) || targetStage < 1 || targetStage > maxAllowedTarget) {
      return { success: false, message: "Target tahap tidak valid (tahap saat ini: " + currentStage + ")." };
    }

    // Parse existing workflow data
    var wfObj = {};
    try { wfObj = JSON.parse(currentWfData); } catch (e) { wfObj = {}; }
    if (!wfObj.history) wfObj.history = [];

    // Add rollback entry to history
    var now = new Date().toISOString();
    wfObj.history.push({
      stage: currentStage,
      newStage: targetStage,
      by: username,
      at: now,
      action: "rollback",
      data: {
        status: "rollback",
        notes: "ROLLBACK oleh " + username + " dari Tahap " + currentStage + " ke Tahap " + targetStage + (reason ? " — Alasan: " + reason : "")
      }
    });

    // Update status
    var newStatus = "in_progress";
    if (targetStage === 1) newStatus = "draft";
    if (targetStage === 2) newStatus = "submitted";

    // Write updates
    sheet.getRange(targetRow, stageCol + 1).setValue(targetStage);
    if (statusCol >= 0) sheet.getRange(targetRow, statusCol + 1).setValue(newStatus);
    if (wfDataCol >= 0) sheet.getRange(targetRow, wfDataCol + 1).setValue(JSON.stringify(wfObj));

    Logger.log("ROLLBACK: Survey " + surveyId + " dari Tahap " + currentStage + " ke Tahap " + targetStage + " oleh " + username);

    return {
      success: true,
      message: "Berhasil dikembalikan ke Tahap " + targetStage + "."
    };
  } catch (e) {
    Logger.log("rollbackWorkflow error: " + e.toString());
    return { success: false, message: "Error: " + e.toString() };
  }
}
