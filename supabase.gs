var SB_VALID_ROLES_ = ["superadmin", "surveyor", "admin1", "admin2", "kasir", "keuangan", "pimpinan"];
var SB_ROLE_LABELS_ = {
  superadmin: "Super Admin",
  surveyor: "Surveyor",
  admin1: "PIC / Admin",
  admin2: "Kabid",
  kasir: "Kasir",
  keuangan: "Keuangan",
  pimpinan: "Pimpinan"
};
var SB_SESSION_CACHE_TTL_ = 300; // 5 menit

/**
 * Helper opsional: isi nilai di bawah lalu jalankan sekali di Apps Script Editor,
 * kemudian hapus key dari source code (nilai sudah tersimpan aman di Script Properties).
 */
function setupSupabaseConfig() {
  var props = PropertiesService.getScriptProperties();
  props.setProperties({
    SUPABASE_URL: "https://uvspsdqnpztcbbwmfrvp.supabase.co",
    SUPABASE_ANON_KEY: "YOUR_SUPABASE_ANON_KEY",
    SUPABASE_SERVICE_ROLE_KEY: "YOUR_SUPABASE_SERVICE_ROLE_KEY",
    SUPABASE_STORAGE_BUCKET: "asnaf-files"
  });
  Logger.log("Supabase Script Properties berhasil disimpan.");
}

/**
 * Jalankan fungsi ini SEKALI dari Apps Script Editor untuk:
 * 1. Memicu popup otorisasi izin UrlFetchApp (script.external_request), dan
 * 2. Mengecek koneksi ke Supabase REST & profiles.
 * Setelah klik Allow, wajib Deploy ulang Web App (New version).
 */
function testSupabaseConnection() {
  var cfg = getSupabaseConfig_();
  var profiles = sbListProfiles_();
  Logger.log("Koneksi Supabase OK! URL: " + cfg.url + " | Jumlah profil aktif: " + profiles.length);
  return { ok: true, count: profiles.length };
}

function getSupabaseConfig_() {
  var props = PropertiesService.getScriptProperties();
  var url = String(props.getProperty("SUPABASE_URL") || "").trim().replace(/\/+$/, "");
  var anonKey = String(props.getProperty("SUPABASE_ANON_KEY") || "").trim();
  var serviceKey = String(props.getProperty("SUPABASE_SERVICE_ROLE_KEY") || "").trim();
  var bucket = String(props.getProperty("SUPABASE_STORAGE_BUCKET") || "asnaf-files").trim();

  if (!url || !anonKey || !serviceKey || url.indexOf("YOUR_PROJECT_REF") >= 0) {
    throw new Error("Konfigurasi Supabase belum diisi di Script Properties (SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY).");
  }
  return {
    url: url,
    anonKey: anonKey,
    serviceKey: serviceKey,
    bucket: bucket || "asnaf-files"
  };
}

function sbTokenCacheKey_(token) {
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(token || ""));
  var hex = digest.map(function(b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? "0" + v : v;
  }).join("");
  return "SB_SESS_" + hex;
}

function sbEncodeStoragePath_(path) {
  return String(path || "").replace(/^\/+/, "").split("/").map(function(seg) {
    return encodeURIComponent(seg);
  }).join("/");
}

function sbStripPrefix_(val) {
  var s = String(val || "").trim();
  if (s.indexOf("sb://") === 0) return s.substring(5);
  return s;
}

function sbIsStoragePath_(val) {
  return String(val || "").trim().indexOf("sb://") === 0;
}

function sbServiceHeaders_(extra) {
  var cfg = getSupabaseConfig_();
  var h = { apikey: cfg.serviceKey };
  if (cfg.serviceKey.indexOf("eyJ") === 0) {
    h.Authorization = "Bearer " + cfg.serviceKey;
  }
  if (extra) {
    for (var k in extra) h[k] = extra[k];
  }
  return h;
}

function sbAnonHeaders_(accessToken) {
  var cfg = getSupabaseConfig_();
  var h = { apikey: cfg.anonKey };
  if (accessToken) {
    h.Authorization = "Bearer " + accessToken;
  } else if (cfg.anonKey.indexOf("eyJ") === 0) {
    h.Authorization = "Bearer " + cfg.anonKey;
  }
  return h;
}

// ============================================================
// SUPABASE AUTH
// ============================================================

function sbSignInWithPassword_(email, password) {
  var cfg = getSupabaseConfig_();
  var resp = UrlFetchApp.fetch(cfg.url + "/auth/v1/token?grant_type=password", {
    method: "post",
    contentType: "application/json",
    headers: sbAnonHeaders_(),
    payload: JSON.stringify({ email: email, password: password }),
    muteHttpExceptions: true
  });

  var code = resp.getResponseCode();
  var body = {};
  try { body = JSON.parse(resp.getContentText() || "{}"); } catch (e) {}

  if (code < 200 || code >= 300) {
    var msg = body.error_description || body.msg || body.message || "Email atau password salah.";
    if (String(msg).toLowerCase().indexOf("invalid login credentials") >= 0) {
      msg = "Email atau password salah.";
    } else if (String(msg).toLowerCase().indexOf("email not confirmed") >= 0) {
      msg = "Email belum dikonfirmasi di Supabase Auth.";
    }
    return { success: false, message: msg };
  }

  return {
    success: true,
    accessToken: body.access_token,
    refreshToken: body.refresh_token,
    expiresIn: body.expires_in || 3600,
    expiresAt: body.expires_at ? body.expires_at * 1000 : (Date.now() + (body.expires_in || 3600) * 1000),
    user: body.user || {}
  };
}

function sbRefreshToken_(refreshToken) {
  var cfg = getSupabaseConfig_();
  var resp = UrlFetchApp.fetch(cfg.url + "/auth/v1/token?grant_type=refresh_token", {
    method: "post",
    contentType: "application/json",
    headers: sbAnonHeaders_(),
    payload: JSON.stringify({ refresh_token: refreshToken }),
    muteHttpExceptions: true
  });

  var code = resp.getResponseCode();
  var body = {};
  try { body = JSON.parse(resp.getContentText() || "{}"); } catch (e) {}

  if (code < 200 || code >= 300 || !body.access_token) {
    return { success: false, message: "Sesi telah berakhir. Silakan login kembali." };
  }

  return {
    success: true,
    accessToken: body.access_token,
    refreshToken: body.refresh_token || refreshToken,
    expiresIn: body.expires_in || 3600,
    expiresAt: body.expires_at ? body.expires_at * 1000 : (Date.now() + (body.expires_in || 3600) * 1000),
    user: body.user || {}
  };
}

function sbGetAuthUser_(accessToken) {
  var cfg = getSupabaseConfig_();
  var resp = UrlFetchApp.fetch(cfg.url + "/auth/v1/user", {
    method: "get",
    headers: sbAnonHeaders_(accessToken),
    muteHttpExceptions: true
  });
  if (resp.getResponseCode() !== 200) return null;
  try {
    var user = JSON.parse(resp.getContentText() || "{}");
    return user && user.id ? user : null;
  } catch (e) {
    return null;
  }
}

function sbSignOut_(accessToken) {
  try {
    var cfg = getSupabaseConfig_();
    UrlFetchApp.fetch(cfg.url + "/auth/v1/logout", {
      method: "post",
      headers: sbAnonHeaders_(accessToken),
      muteHttpExceptions: true
    });
  } catch (e) {
    Logger.log("sbSignOut_ error: " + e.toString());
  }
}

// ============================================================
// SUPABASE PROFILES (public.profiles)
// ============================================================

function sbGetProfileById_(userId) {
  var cfg = getSupabaseConfig_();
  var url = cfg.url + "/rest/v1/profiles?id=eq." + encodeURIComponent(userId) +
            "&select=id,email,username,bidang,role,is_active&limit=1";
  var resp = UrlFetchApp.fetch(url, {
    method: "get",
    headers: sbServiceHeaders_({ Accept: "application/json" }),
    muteHttpExceptions: true
  });
  if (resp.getResponseCode() !== 200) {
    Logger.log("sbGetProfileById_ HTTP " + resp.getResponseCode() + ": " + resp.getContentText());
    return null;
  }
  try {
    var rows = JSON.parse(resp.getContentText() || "[]");
    return rows.length > 0 ? rows[0] : null;
  } catch (e) {
    return null;
  }
}

function sbGetProfileByUsername_(username) {
  var clean = String(username || "").trim();
  if (!clean) return null;
  var cfg = getSupabaseConfig_();
  var url = cfg.url + "/rest/v1/profiles?username=ilike." + encodeURIComponent(clean) +
            "&select=id,email,username,bidang,role,is_active&limit=5";
  var resp = UrlFetchApp.fetch(url, {
    method: "get",
    headers: sbServiceHeaders_({ Accept: "application/json" }),
    muteHttpExceptions: true
  });
  if (resp.getResponseCode() !== 200) {
    Logger.log("sbGetProfileByUsername_ HTTP " + resp.getResponseCode() + ": " + resp.getContentText());
    return null;
  }
  try {
    var rows = JSON.parse(resp.getContentText() || "[]");
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i].username || "").trim().toLowerCase() === clean.toLowerCase()) {
        return rows[i];
      }
    }
    return null;
  } catch (e) {
    return null;
  }
}

function sbListProfiles_() {
  var cfg = getSupabaseConfig_();
  var url = cfg.url + "/rest/v1/profiles?is_active=eq.true&select=id,email,username,bidang,role&order=username.asc";
  var resp = UrlFetchApp.fetch(url, {
    method: "get",
    headers: sbServiceHeaders_({ Accept: "application/json" }),
    muteHttpExceptions: true
  });
  if (resp.getResponseCode() !== 200) {
    Logger.log("sbListProfiles_ HTTP " + resp.getResponseCode() + ": " + resp.getContentText());
    return [];
  }
  try {
    var rows = JSON.parse(resp.getContentText() || "[]");
    return rows.map(function(r) {
      var role = String(r.role || "surveyor").trim().toLowerCase();
      if (SB_VALID_ROLES_.indexOf(role) < 0) role = "surveyor";
      return {
        id: r.id,
        email: r.email || "",
        username: String(r.username || r.email || "").trim(),
        bidang: String(r.bidang || "").trim(),
        role: role
      };
    });
  } catch (e) {
    return [];
  }
}

// ============================================================
// SUPABASE STORAGE (Private bucket + Signed URLs)
// ============================================================

function sbUploadFile_(storagePath, bytes, mimeType) {
  var cfg = getSupabaseConfig_();
  var cleanPath = sbStripPrefix_(storagePath).replace(/^\/+/, "");
  var url = cfg.url + "/storage/v1/object/" + encodeURIComponent(cfg.bucket) + "/" + sbEncodeStoragePath_(cleanPath);

  var resp = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: mimeType || "application/octet-stream",
    headers: sbServiceHeaders_({ "x-upsert": "true" }),
    payload: bytes,
    muteHttpExceptions: true
  });

  var code = resp.getResponseCode();
  if (code < 200 || code >= 300) {
    Logger.log("sbUploadFile_ HTTP " + code + ": " + resp.getContentText());
    return { success: false, message: "Gagal upload ke Supabase Storage (HTTP " + code + ")." };
  }

  return {
    success: true,
    path: cleanPath,
    storageRef: "sb://" + cleanPath
  };
}

function sbNormalizeSignedUrl_(cfg, signed) {
  if (!signed) return "";
  if (signed.indexOf("http") === 0) return signed;
  if (signed.indexOf("/storage/v1/") === 0) return cfg.url + signed;
  return cfg.url + "/storage/v1" + (signed.charAt(0) === "/" ? signed : "/" + signed);
}

function sbCreateSignedUrl_(storagePath, expiresInSeconds) {
  var cfg = getSupabaseConfig_();
  var cleanPath = sbStripPrefix_(storagePath).replace(/^\/+/, "");
  if (!cleanPath) return "";

  var url = cfg.url + "/storage/v1/object/sign/" + encodeURIComponent(cfg.bucket) + "/" + sbEncodeStoragePath_(cleanPath);
  var resp = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: sbServiceHeaders_(),
    payload: JSON.stringify({ expiresIn: expiresInSeconds || 3600 }),
    muteHttpExceptions: true
  });

  if (resp.getResponseCode() !== 200) {
    Logger.log("sbCreateSignedUrl_ HTTP " + resp.getResponseCode() + ": " + resp.getContentText());
    return "";
  }
  try {
    var data = JSON.parse(resp.getContentText() || "{}");
    var signed = data.signedURL || data.signedUrl || "";
    return sbNormalizeSignedUrl_(cfg, signed);
  } catch (e) {
    return "";
  }
}

function sbCreateSignedUrls_(paths, expiresInSeconds) {
  var result = {};
  if (!paths || !paths.length) return result;

  var cleanPaths = [];
  for (var i = 0; i < paths.length; i++) {
    var cp = sbStripPrefix_(paths[i]).replace(/^\/+/, "");
    if (cp && cleanPaths.indexOf(cp) < 0) cleanPaths.push(cp);
  }
  if (!cleanPaths.length) return result;

  var cfg = getSupabaseConfig_();
  var url = cfg.url + "/storage/v1/object/sign/" + encodeURIComponent(cfg.bucket);
  var resp = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: sbServiceHeaders_(),
    payload: JSON.stringify({
      expiresIn: expiresInSeconds || 3600,
      paths: cleanPaths
    }),
    muteHttpExceptions: true
  });

  if (resp.getResponseCode() !== 200) {
    Logger.log("sbCreateSignedUrls_ HTTP " + resp.getResponseCode() + ": " + resp.getContentText());
    return result;
  }

  try {
    var arr = JSON.parse(resp.getContentText() || "[]");
    for (var j = 0; j < arr.length; j++) {
      var item = arr[j] || {};
      var signed = item.signedURL || item.signedUrl || "";
      if (!signed) continue;
      var fullUrl = sbNormalizeSignedUrl_(cfg, signed);
      var key1 = String(item.path || "").replace(/^\/+/, "");
      var key2 = cleanPaths[j] || "";
      if (key1) {
        result[key1] = fullUrl;
        result["sb://" + key1] = fullUrl;
        try {
          var dec = decodeURIComponent(key1);
          result[dec] = fullUrl;
          result["sb://" + dec] = fullUrl;
        } catch (de) {}
      }
      if (key2) {
        result[key2] = fullUrl;
        result["sb://" + key2] = fullUrl;
      }
    }
  } catch (e) {
    Logger.log("sbCreateSignedUrls_ parse error: " + e.toString());
  }
  return result;
}

function sbDownloadBlob_(storagePath, fileName) {
  var cfg = getSupabaseConfig_();
  var cleanPath = sbStripPrefix_(storagePath).replace(/^\/+/, "");
  if (!cleanPath) return null;

  var url = cfg.url + "/storage/v1/object/authenticated/" + encodeURIComponent(cfg.bucket) + "/" + sbEncodeStoragePath_(cleanPath);
  var resp = UrlFetchApp.fetch(url, {
    method: "get",
    headers: sbServiceHeaders_(),
    muteHttpExceptions: true
  });

  if (resp.getResponseCode() !== 200) {
    Logger.log("sbDownloadBlob_ HTTP " + resp.getResponseCode() + " for " + cleanPath);
    return null;
  }

  var blob = resp.getBlob();
  if (fileName) blob.setName(fileName);
  return blob;
}

function sbDeleteFiles_(paths) {
  if (!paths || !paths.length) return { success: true };
  var cleanPaths = [];
  for (var i = 0; i < paths.length; i++) {
    var cp = sbStripPrefix_(paths[i]).replace(/^\/+/, "");
    if (cp && cleanPaths.indexOf(cp) < 0) cleanPaths.push(cp);
  }
  if (!cleanPaths.length) return { success: true };

  try {
    var cfg = getSupabaseConfig_();
    var url = cfg.url + "/storage/v1/object/" + encodeURIComponent(cfg.bucket);
    var resp = UrlFetchApp.fetch(url, {
      method: "delete",
      contentType: "application/json",
      headers: sbServiceHeaders_(),
      payload: JSON.stringify({ prefixes: cleanPaths }),
      muteHttpExceptions: true
    });
    var code = resp.getResponseCode();
    if (code < 200 || code >= 300) {
      Logger.log("sbDeleteFiles_ HTTP " + code + ": " + resp.getContentText());
      return { success: false };
    }
    return { success: true };
  } catch (e) {
    Logger.log("sbDeleteFiles_ error: " + e.toString());
    return { success: false };
  }
}

// ============================================================
// ONE-CLICK MIGRATION: Sheet "Users" -> Supabase Auth + profiles
// ============================================================
// Cara pakai:
// 1. Pastikan supabase_schema.sql sudah dijalankan di Supabase SQL Editor.
// 2. Pastikan Script Properties (SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY) sudah terisi.
// 3. Jalankan fungsi migrateUsersToSupabase_() sekali dari Apps Script Editor.
// 4. Cek Execution Log untuk daftar email & password akun yang dibuat.
function migrateUsersToSupabase() {
  var DEFAULT_EMAIL_DOMAIN = "baznas-bms.id"; // dipakai jika sheet Users belum punya kolom email
  var cfg = getSupabaseConfig_();

  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName("Users");
  if (!sheet || sheet.getLastRow() <= 1) {
    Logger.log("Sheet 'Users' tidak ditemukan atau kosong.");
    return;
  }

  var data = sheet.getDataRange().getValues();
  var headers = data[0].map(function(h) { return String(h).trim().toLowerCase(); });
  var colUser = headers.indexOf("username");
  var colPass = headers.indexOf("password");
  var colBidang = headers.indexOf("bidang");
  var colRole = headers.indexOf("role");
  var colEmail = headers.indexOf("email");

  if (colUser < 0) {
    Logger.log("Kolom 'username' tidak ditemukan di sheet Users.");
    return;
  }

  var created = 0, skipped = 0, failed = 0;
  var summary = [];

  for (var i = 1; i < data.length; i++) {
    var username = String(data[i][colUser] || "").trim().toLowerCase();
    if (!username) continue;

    var rawEmail = colEmail >= 0 ? String(data[i][colEmail] || "").trim().toLowerCase() : "";
    var email = (rawEmail && rawEmail.indexOf("@") > 0)
      ? rawEmail
      : (username.replace(/[^a-z0-9._-]/g, "") + "@" + DEFAULT_EMAIL_DOMAIN);

    var rawPass = colPass >= 0 ? String(data[i][colPass] || "").trim() : "";
    var password = rawPass || username;
    var passAdjusted = false;
    // Supabase Auth mewajibkan password minimal 6 karakter
    if (password.length < 6) {
      password = password + "123";
      passAdjusted = true;
    }

    var bidang = colBidang >= 0 ? String(data[i][colBidang] || "").trim() : "umum";
    var role = colRole >= 0 ? String(data[i][colRole] || "").trim().toLowerCase() : "surveyor";
    if (SB_VALID_ROLES_.indexOf(role) < 0) role = "surveyor";

    var resp = UrlFetchApp.fetch(cfg.url + "/auth/v1/admin/users", {
      method: "post",
      contentType: "application/json",
      headers: {
        apikey: cfg.serviceKey,
        Authorization: "Bearer " + cfg.serviceKey
      },
      payload: JSON.stringify({
        email: email,
        password: password,
        email_confirm: true,
        user_metadata: {
          username: username,
          bidang: bidang,
          role: role
        }
      }),
      muteHttpExceptions: true
    });

    var code = resp.getResponseCode();
    var bodyText = resp.getContentText() || "{}";
    var body = {};
    try { body = JSON.parse(bodyText); } catch (e) {}

    if (code >= 200 && code < 300) {
      created++;
      summary.push("[CREATED] " + email + " | pass: " + password + (passAdjusted ? " (ditambah 123 krn <6 char)" : "") + " | role: " + role + " | bidang: " + bidang);
    } else if (code === 422 || String(body.msg || body.message || "").toLowerCase().indexOf("already") >= 0) {
      skipped++;
      summary.push("[SKIPPED - sudah ada] " + email + " | username: " + username + " | role: " + role);
    } else {
      failed++;
      summary.push("[FAILED HTTP " + code + "] " + email + " -> " + bodyText);
    }
  }

  Logger.log("=== HASIL MIGRASI USERS KE SUPABASE ===");
  Logger.log("Berhasil dibuat: " + created + " | Dilewati (sudah ada): " + skipped + " | Gagal: " + failed);
  for (var s = 0; s < summary.length; s++) {
    Logger.log(summary[s]);
  }
}
