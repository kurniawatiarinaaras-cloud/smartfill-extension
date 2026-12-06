const TARGET_URL = "https://aplikasi.atrbpn.go.id/layananinternal/pencatatan";
const RUN_STATE_MAX_AGE_MS = 2 * 60 * 1000; // 2 menit: cegah state lama aktif kembali saat refresh
const REMOTE_SHEETS_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTiPuhvI1AeMBURnwHTp47RVPaZkI5TacI5r55vI647o-v8vGP-VqTJGccybHE7GeWoDs1LB3jN_VWK/pubhtml";
const REMOTE_ALARM_NAME = "remoteControlPoll";
const REMOTE_MIN_FETCH_GAP_MS = 20 * 1000;
const REMOTE_OFFLINE_GRACE_MS = 48 * 60 * 60 * 1000;
const CACHE_KEYS_TO_CLEAR = [
  "desaSheetsList",
  "desaCacheByGid",
  "desaCache",
  "desaCacheUpdatedAt",
  "nibLog_pnbp",
  "nibLog_nonpnbp",
  "nibLog_k4"
];

const DEFAULT_CONFIG = {
  nomorBerkas: "",
  nomorBerkasMode: "read",
  autoToday: true,
  tanggalBaprbt: "",
  jenisBA: "Bidang Terdampak",
  delayMs: 600,
  timeoutSec: 15,
  prosedurRow: 1,
  dokumenRow: 1,
  showFloatingPanel: true
};

function createInitialStepStatuses() {
  return {
    1: "pending",
    2: "pending",
    3: "pending",
    4: "pending",
    5: "pending",
    6: "pending",
    7: "pending",
    8: "pending",
    9: "pending"
  };
}

function getTodayFormatted() {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

async function getStorageData() {
  const data = await chrome.storage.local.get(["config", "runState", "history", "lastFrmData"]);
  return {
    config: { ...DEFAULT_CONFIG, ...(data.config || {}) },
    runState: data.runState || null,
    history: Array.isArray(data.history) ? data.history : [],
    lastFrmData: data.lastFrmData || null
  };
}

async function setRunState(runState) {
  await chrome.storage.local.set({ runState });
}

async function ensureContentScript(tabId) {
  try {
    await chrome.tabs.sendMessage(tabId, { type: "PING" });
    return true;
  } catch {
    try {
      await chrome.scripting.insertCSS({
        target: { tabId },
        files: ["berkas-content.css"]
      });
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ["berkas-content.js"]
      });
      return true;
    } catch (err) {
      console.error("Gagal menyuntikkan content script:", err);
      return false;
    }
  }
}

async function navigateAndWaitComplete(tabId, url, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let sawLoading = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        chrome.tabs.onUpdated.removeListener(listener);
        reject(new Error("Waktu tunggu pemuatan halaman habis."));
      }
    }, timeoutMs);

    function listener(updatedTabId, changeInfo) {
      if (updatedTabId !== tabId) return;
      if (changeInfo.status === "loading") {
        sawLoading = true;
      } else if (changeInfo.status === "complete" && sawLoading) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          chrome.tabs.onUpdated.removeListener(listener);
          resolve();
        }
      }
    }

    // Pasang listener SEBELUM tabs.update agar event loading/complete tidak terlewat atau prematur
    chrome.tabs.onUpdated.addListener(listener);
    chrome.tabs.update(tabId, { url }).catch((err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        chrome.tabs.onUpdated.removeListener(listener);
        reject(err);
      }
    });
  });
}

async function startAutomation({ tabId }) {
  const controlRes = await checkRemoteControl({ force: false });
  if (controlRes.locked) {
    return {
      ok: false,
      locked: true,
      message: controlRes.lockReason || "Ekstensi sedang dinonaktifkan dari jarak jauh."
    };
  }
  if (Array.isArray(controlRes.disabledModules) && controlRes.disabledModules.includes("berkas")) {
    return {
      ok: false,
      message: "Fitur Buat Berkas sedang dinonaktifkan oleh admin."
    };
  }

  const { config, runState: existingRun } = await getStorageData();
  if (existingRun?.active && Date.now() - (existingRun.updatedAt || 0) < RUN_STATE_MAX_AGE_MS) {
    return { ok: false, message: "Otomatisasi sedang berjalan. Hentikan dulu jika ingin mengulang." };
  }

  const effectiveConfig = {
    ...config,
    nomorBerkasMode: "read",
    autoToday: true,
    tanggalBaprbt: getTodayFormatted()
  };
  await chrome.storage.local.set({ config: effectiveConfig });

  const tab = await chrome.tabs.get(tabId);
  const currentUrl = tab.url || "";
  const isOnTarget = currentUrl.startsWith(TARGET_URL);
  const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const runState = {
    runId,
    active: true,
    tabId,
    awaitingInitialDispatch: true,
    currentStep: 1,
    status: "running",
    message: "Membuka halaman pencatatan...",
    error: null,
    stepStatuses: createInitialStepStatuses(),
    startedAt: Date.now(),
    updatedAt: Date.now()
  };

  runState.stepStatuses[1] = "running";
  await setRunState(runState);

  if (!isOnTarget) {
    await navigateAndWaitComplete(tabId, TARGET_URL);
  }

  const latest = (await getStorageData()).runState;
  if (!latest || !latest.active || latest.runId !== runId) {
    return { ok: false, message: "Otomatisasi dihentikan." };
  }

  const updatedTab = await chrome.tabs.get(tabId);
  if (!(updatedTab.url || "").startsWith("https://aplikasi.atrbpn.go.id/")) {
    runState.active = false;
    runState.awaitingInitialDispatch = false;
    runState.status = "error";
    runState.stepStatuses[1] = "error";
    runState.message = "Halaman gagal diarahkan ke aplikasi.atrbpn.go.id";
    runState.updatedAt = Date.now();
    await setRunState(runState);
    return { ok: false, message: runState.message };
  }

  runState.stepStatuses[1] = "done";
  runState.currentStep = 2;
  runState.awaitingInitialDispatch = false;
  runState.message = "Halaman pencatatan terbuka. Menjalankan langkah 2...";
  runState.updatedAt = Date.now();
  await setRunState(runState);

  const injected = await ensureContentScript(tabId);
  if (!injected) {
    runState.active = false;
    runState.status = "error";
    runState.message = "Gagal terhubung dengan content script di halaman.";
    runState.updatedAt = Date.now();
    await setRunState(runState);
    return { ok: false, message: runState.message };
  }

  await chrome.tabs.sendMessage(tabId, {
    type: "START_FROM_STEP",
    runId,
    step: 2,
    config: effectiveConfig
  });
  return { ok: true };
}

async function stopAutomation(reason = "Otomatisasi dihentikan oleh pengguna.") {
  const { runState } = await getStorageData();
  if (runState) {
    runState.active = false;
    runState.awaitingInitialDispatch = false;
    runState.status = "stopped";
    runState.message = reason;
    runState.updatedAt = Date.now();
    await setRunState(runState);

    if (runState.tabId) {
      chrome.tabs.sendMessage(runState.tabId, { type: "STOP_AUTOMATION" }).catch(() => {});
    }
  }
}

// Helper di MAIN world agar Select2 & Bootstrap Datepicker sinkron penuh
async function executeMainWorldAction(tabId, action, payload) {
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    world: "MAIN",
    args: [action, payload],
    func: (act, data) => {
      try {
        const $ = window.jQuery || window.$;

        if (act === "SET_DATEPICKER") {
          const el =
            document.querySelector('form#frmEntriData input[name="tanggalbaprbt"]') ||
            document.getElementById("tanggalbaprbt");
          if (!el) return { ok: false, error: "Input tanggalbaprbt tidak ditemukan." };

          const nativeSetter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            "value"
          )?.set;
          if (nativeSetter) {
            nativeSetter.call(el, data.dateStr);
          } else {
            el.value = data.dateStr;
          }

          if ($ && $(el).length) {
            try {
              if ($(el).data("datepicker")) {
                $(el).datepicker("update", data.dateStr);
                $(el).datepicker("hide");
              }
            } catch (_) {}
            $(el).trigger("input").trigger("change");
          } else {
            el.dispatchEvent(new Event("input", { bubbles: true }));
            el.dispatchEvent(new Event("change", { bubbles: true }));
          }

          return { ok: true, value: el.value };
        }

        if (act === "SET_SELECT2") {
          const selectEl =
            document.querySelector('form#frmEntriData select#ComboJenisBA') ||
            document.getElementById("ComboJenisBA") ||
            document.querySelector('select[name="ComboJenisBA"]');
          if (!selectEl) return { ok: false, error: "Elemen select ComboJenisBA tidak ditemukan." };

          const targetLower = (data.targetText || "").trim().toLowerCase();
          const options = Array.from(selectEl.options || []);
          let matched =
            options.find((opt) => opt.text.trim().toLowerCase() === targetLower) ||
            options.find((opt) => opt.text.trim().toLowerCase().includes(targetLower)) ||
            options.find((opt) => opt.value.trim().toLowerCase() === targetLower);

          if (!matched) {
            return {
              ok: false,
              error: `Opsi "${data.targetText}" tidak ditemukan di ComboJenisBA.`,
              available: options.map((o) => o.text.trim())
            };
          }

          selectEl.value = matched.value;
          if ($ && $(selectEl).length) {
            $(selectEl).val(matched.value).trigger("change");
            try {
              $(selectEl).trigger({
                type: "select2:select",
                params: { data: { id: matched.value, text: matched.text.trim() } }
              });
              $(selectEl).select2("close");
            } catch (_) {}
          } else {
            selectEl.dispatchEvent(new Event("change", { bubbles: true }));
          }

          return { ok: true, selectedText: matched.text.trim(), selectedValue: matched.value };
        }

        return { ok: false, error: "Action tidak dikenal." };
      } catch (err) {
        return { ok: false, error: err?.message || String(err) };
      }
    }
  });

  return results?.[0]?.result || { ok: false, error: "Tidak ada hasil dari MAIN world." };
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    try {
      if (msg.type === "START_AUTOMATION") {
        const res = await startAutomation({ tabId: msg.tabId });
        sendResponse(res);
        return;
      }

      if (msg.type === "STOP_AUTOMATION") {
        await stopAutomation();
        sendResponse({ ok: true });
        return;
      }

      if (msg.type === "CHECK_RESUME") {
        const { runState, config } = await getStorageData();
        const senderTabId = sender.tab?.id;
        const isFresh =
          runState && Date.now() - (runState.updatedAt || 0) < RUN_STATE_MAX_AGE_MS;

        if (
          runState &&
          runState.active &&
          !runState.awaitingInitialDispatch &&
          isFresh &&
          senderTabId &&
          runState.tabId === senderTabId &&
          runState.currentStep >= 2 &&
          runState.currentStep <= 9 &&
          runState.stepStatuses?.[runState.currentStep] !== "done"
        ) {
          sendResponse({
            resume: true,
            runId: runState.runId,
            step: runState.currentStep,
            runState,
            config
          });
        } else {
          if (runState?.active && !isFresh) {
            runState.active = false;
            runState.status = "stopped";
            runState.message = "Sesi otomatisasi sebelumnya kedaluwarsa.";
            await setRunState(runState);
          }
          sendResponse({ resume: false });
        }
        return;
      }

      if (msg.type === "MAIN_WORLD_ACTION") {
        const tabId = sender.tab?.id || msg.tabId;
        if (!tabId) {
          sendResponse({ ok: false, error: "Tab ID tidak ditemukan." });
          return;
        }
        const res = await executeMainWorldAction(tabId, msg.action, msg.payload || {});
        sendResponse(res);
        return;
      }

      if (msg.type === "ADD_HISTORY") {
        const { history } = await getStorageData();
        const entry = {
          nomorBerkas: msg.nomorBerkas,
          jenisBA: msg.jenisBA || "",
          tanggal: msg.tanggal || getTodayFormatted(),
          createdAt: new Date().toISOString()
        };
        const deduped = history.filter(
          (h) => !(h.nomorBerkas === entry.nomorBerkas && h.tanggal === entry.tanggal)
        );
        const updated = [entry, ...deduped].slice(0, 30);
        await chrome.storage.local.set({ history: updated });
        sendResponse({ ok: true, history: updated });
        return;
      }

      if (msg.type === "CHECK_REMOTE_CONTROL") {
        const res = await checkRemoteControl({ force: Boolean(msg.force) });
        sendResponse({ ok: true, state: res });
        return;
      }

      if (msg.type === "DISMISS_REMOTE_NOTIF") {
        if (msg.notifKey) {
          await chrome.storage.local.set({ dismissedNotifKey: msg.notifKey });
        }
        const stored = await chrome.storage.local.get(["remoteControlState", "dismissedNotifKey"]);
        await updateActionBadge(stored.remoteControlState, stored.dismissedNotifKey);
        sendResponse({ ok: true });
        return;
      }

      sendResponse({ ok: false, error: "Pesan tidak dikenal." });
    } catch (err) {
      console.error("Background error:", err);
      sendResponse({ ok: false, error: err?.message || String(err) });
    }
  })();

  return true;
});

// =========================================================
// === Remote Control & Notifikasi via Google Sheets CSV ===
// =========================================================

function toPubHtmlUrl(rawUrl) {
  try {
    const parsed = new URL((rawUrl || "").trim());
    if (parsed.hostname.includes("docs.google.com") && /\/pub(html)?$/i.test(parsed.pathname)) {
      parsed.pathname = parsed.pathname.replace(/\/pub$/i, "/pubhtml");
      parsed.searchParams.delete("output");
      parsed.searchParams.delete("gid");
      parsed.searchParams.delete("single");
      return parsed.toString();
    }
  } catch (_) {}
  return null;
}

function toControlCsvUrl(rawUrl, gid) {
  const parsed = new URL(rawUrl.trim());
  parsed.pathname = parsed.pathname.replace(/\/pubhtml$/i, "/pub");
  parsed.searchParams.set("output", "csv");
  if (gid !== null && gid !== undefined && gid !== "") {
    parsed.searchParams.set("gid", String(gid));
    parsed.searchParams.set("single", "true");
  }
  parsed.searchParams.set("_t", Date.now().toString());
  return parsed.toString();
}

function findControlSheetInPubHtml(html) {
  const regex = /items\.push\(\{name:\s*"((?:[^"\\]|\\.)*)"\s*,\s*pageUrl:\s*"[^"]*"\s*,\s*gid:\s*"([^"]+)"/g;
  let match;
  while ((match = regex.exec(html)) !== null) {
    let name = match[1];
    try {
      name = JSON.parse(`"${name}"`);
    } catch (_) {}
    name = name.trim();
    const gid = match[2].trim();
    if (/^_(control|config)$/i.test(name) && gid) {
      return { name, gid };
    }
  }
  return null;
}

function parseCsvRows(text) {
  const lines = String(text || "")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim() !== "");
  if (lines.length === 0) return [];

  const first = lines[0];
  const commaCount = (first.match(/,/g) || []).length;
  const semiCount = (first.match(/;/g) || []).length;
  const delimiter = semiCount > commaCount ? ";" : ",";

  return lines.map((line) => {
    const cols = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cols.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    cols.push(cur.trim());
    return cols;
  });
}

function simpleTextHash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  }
  return h.toString(36);
}

function compareVersions(a, b) {
  const pa = String(a || "0").replace(/,/g, ".").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b || "0").replace(/,/g, ".").split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va < vb) return -1;
    if (va > vb) return 1;
  }
  return 0;
}

function parseControlSheetCsv(text) {
  const rows = parseCsvRows(text);
  const map = {};
  for (let i = 0; i < rows.length; i++) {
    const rawKey = (rows[i][0] || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
    const rawVal = (rows[i][1] || "").trim();
    if (!rawKey) continue;
    if (i === 0 && /^(key|kunci|parameter|setting|nama)$/.test(rawKey)) continue;
    map[rawKey] = rawVal;
  }

  const activeRaw = (map.active ?? map.aktif ?? map.status ?? "TRUE").trim();
  const isDisabledFlag = /^(false|0|no|tidak|nonaktif|off|mati|lock|locked|disabled?)$/i.test(activeRaw);

  const curVersion = chrome.runtime.getManifest().version || "1.0";
  const minVersion = (map.min_version || map.versi_min || "").trim();
  const versionOutdated = Boolean(minVersion) && compareVersions(curVersion, minVersion) < 0;

  const disabledModules = (map.disabled_modules || map.fitur_nonaktif || "")
    .split(/[\s,;]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const lockMessageCustom = (map.lock_message || map.pesan_nonaktif || map.pesan_kunci || "").trim();
  const isLocked = isDisabledFlag || versionOutdated || disabledModules.includes("all");
  let lockReason = "";
  if (versionOutdated) {
    lockReason = lockMessageCustom ||
      `Versi ekstensi (${curVersion}) sudah tidak didukung. Perbarui ke minimal versi ${minVersion}.`;
  } else if (isDisabledFlag || disabledModules.includes("all")) {
    lockReason = lockMessageCustom ||
      "Ekstensi sedang dinonaktifkan oleh admin melalui Google Spreadsheets.";
  }

  const notifMessage = (map.notif_message || map.pesan_notif || map.notifikasi || "").trim();
  const notifTitle = (map.notif_title || map.judul_notif || "").trim() || "Informasi Ekstensi";
  const rawType = (map.notif_type || map.jenis_notif || "info").trim().toLowerCase();
  const notifType = ["info", "warning", "error", "success"].includes(rawType) ? rawType : "info";
  const rawLink = (map.notif_link || map.link_notif || "").trim();
  const notifLink = /^https?:\/\//i.test(rawLink) ? rawLink : "";

  const explicitNotifId = (map.notif_id || map.id_notif || "").trim();
  const notifKey = notifMessage
    ? (explicitNotifId || `auto_${simpleTextHash(`${notifType}|${notifTitle}|${notifMessage}|${notifLink}`)}`)
    : "";

  const clearCacheRaw = (map.clear_cache || map.hapus_cache || "").trim();
  const shouldClearCache = /^(true|1|yes|ya|hapus)$/i.test(clearCacheRaw);
  const clearCacheKey = shouldClearCache
    ? ((map.clear_cache_id || "").trim() || `cc_${simpleTextHash(clearCacheRaw + "|" + activeRaw)}`)
    : "";

  return {
    active: !isLocked,
    locked: isLocked,
    lockReason,
    minVersion,
    versionOutdated,
    disabledModules,
    notifKey,
    notifType,
    notifTitle,
    notifMessage,
    notifLink,
    shouldClearCache,
    clearCacheKey
  };
}

function applyOfflineGraceEvaluation(state) {
  if (!state || !state.hasControlSheet) {
    return {
      hasControlSheet: false,
      active: true,
      locked: false,
      lockReason: "",
      disabledModules: [],
      notifMessage: "",
      notifKey: "",
      lastFetchFailed: Boolean(state?.lastFetchFailed),
      checkedAt: state?.checkedAt || 0
    };
  }

  if (state.locked) {
    return state;
  }

  if (state.lastFetchFailed && state.lastSuccessAt && (Date.now() - state.lastSuccessAt > REMOTE_OFFLINE_GRACE_MS)) {
    return {
      ...state,
      active: false,
      locked: true,
      offlineExpired: true,
      lockReason: "Tidak dapat terhubung ke Google Spreadsheets lebih dari 48 jam. Hubungkan internet lalu klik Cek Ulang."
    };
  }

  return state;
}

async function updateActionBadge(state, dismissedNotifKey = "") {
  try {
    if (state?.locked) {
      await chrome.action.setBadgeText({ text: "OFF" });
      await chrome.action.setBadgeBackgroundColor({ color: "#dc2626" });
      return;
    }
    if (state?.notifMessage && state?.notifKey && state.notifKey !== dismissedNotifKey) {
      await chrome.action.setBadgeText({ text: "!" });
      await chrome.action.setBadgeBackgroundColor({ color: "#0284c7" });
      return;
    }
    await chrome.action.setBadgeText({ text: "" });
  } catch (_) {}
}

let inFlightRemoteCheck = null;

async function checkRemoteControl({ force = false } = {}) {
  if (inFlightRemoteCheck) return inFlightRemoteCheck;

  inFlightRemoteCheck = (async () => {
    const stored = await chrome.storage.local.get([
      "remoteControlState",
      "dismissedNotifKey",
      "lastDesktopNotifKey",
      "lastClearCacheKey"
    ]);
    const prev = stored.remoteControlState || null;

    if (!force && prev?.checkedAt && (Date.now() - prev.checkedAt < REMOTE_MIN_FETCH_GAP_MS)) {
      return applyOfflineGraceEvaluation(prev);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    try {
      let controlSheet = (prev?.hasControlSheet && prev?.controlGid)
        ? { name: prev.controlSheetName || "_CONTROL", gid: prev.controlGid }
        : null;

      // Jika gid _CONTROL belum diketahui, cari lewat pubhtml
      if (!controlSheet) {
        const pubHtmlUrl = toPubHtmlUrl(REMOTE_SHEETS_URL);
        if (!pubHtmlUrl) throw new Error("URL pubhtml tidak valid.");

        const pubUrl = new URL(pubHtmlUrl);
        pubUrl.searchParams.set("_t", Date.now().toString());
        const pubRes = await fetch(pubUrl.toString(), {
          method: "GET",
          cache: "no-store",
          signal: controller.signal
        });
        if (!pubRes.ok) throw new Error(`HTTP ${pubRes.status} saat baca pubhtml`);
        const html = await pubRes.text();
        controlSheet = findControlSheetInPubHtml(html);
      }

      const now = Date.now();

      if (!controlSheet) {
        // Jangan pernah membuka kunci jika sebelumnya sedang terkunci!
        if (prev?.locked) {
          const keptState = { ...prev, checkedAt: now, lastFetchFailed: true };
          await chrome.storage.local.set({ remoteControlState: keptState });
          await updateActionBadge(keptState, stored.dismissedNotifKey);
          return keptState;
        }
        const nextState = {
          hasControlSheet: false,
          active: true,
          locked: false,
          lockReason: "",
          disabledModules: [],
          notifKey: "",
          notifType: "info",
          notifTitle: "",
          notifMessage: "",
          notifLink: "",
          checkedAt: now,
          lastSuccessAt: now,
          lastFetchFailed: false
        };
        await chrome.storage.local.set({ remoteControlState: nextState });
        await updateActionBadge(nextState, stored.dismissedNotifKey);
        return nextState;
      }

      let csvUrl = toControlCsvUrl(REMOTE_SHEETS_URL, controlSheet.gid);
      let csvRes = await fetch(csvUrl, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal
      });
      // Jika gid tersimpan berubah/gagal, segarkan ulang daftar gid dari pubhtml sekali
      if ((!csvRes.ok || /^<!doctype|^<html/i.test((await csvRes.clone().text()).trim())) && prev?.controlGid) {
        const pubHtmlUrl = toPubHtmlUrl(REMOTE_SHEETS_URL);
        if (pubHtmlUrl) {
          const pubUrl = new URL(pubHtmlUrl);
          pubUrl.searchParams.set("_t", Date.now().toString());
          const pubRes = await fetch(pubUrl.toString(), {
            method: "GET",
            cache: "no-store",
            signal: controller.signal
          });
          if (pubRes.ok) {
            const rediscovered = findControlSheetInPubHtml(await pubRes.text());
            if (rediscovered && rediscovered.gid !== controlSheet.gid) {
              controlSheet = rediscovered;
              csvUrl = toControlCsvUrl(REMOTE_SHEETS_URL, controlSheet.gid);
              csvRes = await fetch(csvUrl, {
                method: "GET",
                cache: "no-store",
                signal: controller.signal
              });
            }
          }
        }
      }
      if (!csvRes.ok) throw new Error(`HTTP ${csvRes.status} saat baca ${controlSheet.name}`);
      const csvText = await csvRes.text();
      if (/^<!doctype|^<html/i.test(csvText.trim())) {
        throw new Error("Respons _CONTROL bukan CSV.");
      }

      const parsed = parseControlSheetCsv(csvText);
      const nextState = {
        hasControlSheet: true,
        controlSheetName: controlSheet.name,
        controlGid: controlSheet.gid,
        active: parsed.active,
        locked: parsed.locked,
        lockReason: parsed.lockReason,
        minVersion: parsed.minVersion,
        versionOutdated: parsed.versionOutdated,
        disabledModules: parsed.disabledModules,
        notifKey: parsed.notifKey,
        notifType: parsed.notifType,
        notifTitle: parsed.notifTitle,
        notifMessage: parsed.notifMessage,
        notifLink: parsed.notifLink,
        checkedAt: now,
        lastSuccessAt: now,
        lastFetchFailed: false
      };

      const storageUpdates = { remoteControlState: nextState };

      if (parsed.shouldClearCache && parsed.clearCacheKey && parsed.clearCacheKey !== stored.lastClearCacheKey) {
        await chrome.storage.local.remove(CACHE_KEYS_TO_CLEAR);
        storageUpdates.lastClearCacheKey = parsed.clearCacheKey;
      }

      if (parsed.notifMessage && parsed.notifKey && parsed.notifKey !== stored.lastDesktopNotifKey) {
        try {
          await chrome.notifications.create(`bpn-remote::${parsed.notifKey}`, {
            type: "basic",
            iconUrl: chrome.runtime.getURL("icon128.png"),
            title: parsed.notifTitle,
            message: parsed.notifMessage,
            priority: (parsed.notifType === "error" || parsed.notifType === "warning") ? 2 : 1
          });
          storageUpdates.lastDesktopNotifKey = parsed.notifKey;
          if (parsed.notifLink) {
            storageUpdates.lastDesktopNotifLink = parsed.notifLink;
          }
        } catch (notifErr) {
          console.warn("Gagal membuat notifikasi desktop:", notifErr);
        }
      }

      await chrome.storage.local.set(storageUpdates);
      await updateActionBadge(nextState, stored.dismissedNotifKey);

      if (nextState.locked) {
        await stopAutomation(nextState.lockReason);
      }

      return nextState;
    } catch (err) {
      const now = Date.now();
      const fallbackState = prev
        ? { ...prev, checkedAt: now, lastFetchFailed: true }
        : {
            hasControlSheet: false,
            active: true,
            locked: false,
            lockReason: "",
            disabledModules: [],
            notifMessage: "",
            notifKey: "",
            checkedAt: now,
            lastSuccessAt: 0,
            lastFetchFailed: true
          };
      const evaluated = applyOfflineGraceEvaluation(fallbackState);
      await chrome.storage.local.set({ remoteControlState: evaluated });
      await updateActionBadge(evaluated, stored.dismissedNotifKey);
      return evaluated;
    } finally {
      clearTimeout(timer);
      inFlightRemoteCheck = null;
    }
  })();

  return inFlightRemoteCheck;
}

function ensureRemoteControlAlarm() {
  chrome.alarms.get(REMOTE_ALARM_NAME, (alarm) => {
    if (!alarm) {
      chrome.alarms.create(REMOTE_ALARM_NAME, { periodInMinutes: 5 });
    }
  });
}

chrome.runtime.onInstalled.addListener(() => {
  ensureRemoteControlAlarm();
  checkRemoteControl({ force: true });
});

chrome.runtime.onStartup.addListener(() => {
  ensureRemoteControlAlarm();
  checkRemoteControl({ force: true });
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === REMOTE_ALARM_NAME) {
    checkRemoteControl({ force: true });
  }
});

chrome.notifications.onClicked.addListener(async (notifId) => {
  if (!notifId.startsWith("bpn-remote::")) return;
  const { lastDesktopNotifLink } = await chrome.storage.local.get(["lastDesktopNotifLink"]);
  if (lastDesktopNotifLink && /^https?:\/\//i.test(lastDesktopNotifLink)) {
    chrome.tabs.create({ url: lastDesktopNotifLink });
  }
  chrome.notifications.clear(notifId);
});

ensureRemoteControlAlarm();

