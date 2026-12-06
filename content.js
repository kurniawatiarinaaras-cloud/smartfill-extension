// Guard: Cegah content script didaftarkan lebih dari sekali
if (!window._contentScriptLoaded) {
  window._contentScriptLoaded = true;
  window._activeEntryPanels = window._activeEntryPanels || new Set();
  window._activeRunIds = window._activeRunIds || {};

  function runPanelProcess(panelKey, runId, processFn, rows, sendResponse) {
    if (window._activeEntryPanels.has(panelKey)) {
      sendResponse({ status: 'busy', message: 'Proses entry sedang berjalan di halaman ini!' });
      return;
    }
    window._activeEntryPanels.add(panelKey);
    window._activeRunIds[panelKey] = runId || '';
    sendResponse({ status: 'received', count: rows.length, runId: window._activeRunIds[panelKey] });

    // Beri jeda singkat agar popup menyelesaikan startRun(runId) sebelum log #1 dikirim
    setTimeout(() => {
      Promise.resolve()
        .then(() => processFn(rows))
        .catch((err) => {
          console.error(`[${panelKey}] Error tak terduga:`, err);
        })
        .finally(() => {
          window._activeEntryPanels.delete(panelKey);
        });
    }, 20);
  }

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'start') {
      runPanelProcess('pnbp', request.runId, processDataPNBP, request.data, sendResponse);
    } else if (request.action === 'startNonpnbp') {
      runPanelProcess('nonpnbp', request.runId, processDataNonPNBP, request.data, sendResponse);
    } else if (request.action === 'startK4') {
      runPanelProcess('k4', request.runId, processDataK4, request.data, sendResponse);
    }
    return true;
  });

  console.log('[Bidang Terdampak] Content script loaded.');
}

// =============================================
// === Utilitas Kirim Log ke Popup ===
// =============================================
function sendLog(panel, num, total, nib, status, message) {
  try {
    const runId = (window._activeRunIds && window._activeRunIds[panel]) || '';
    chrome.runtime.sendMessage({
      type: 'nibLog',
      panel: panel,
      runId: runId,
      num: num,
      total: total,
      nib: nib,
      status: status,     // 'processing', 'ok', 'error', 'skip'
      message: message || ''
    });
  } catch (e) {
    console.warn('[Log] Gagal kirim log ke popup:', e.message);
  }
}

function sendDone(panel, totalOk, totalErr, totalSkip) {
  try {
    const runId = (window._activeRunIds && window._activeRunIds[panel]) || '';
    chrome.runtime.sendMessage({
      type: 'nibDone',
      panel: panel,
      runId: runId,
      totalOk: totalOk,
      totalErr: totalErr,
      totalSkip: totalSkip
    });
  } catch (e) {
    console.warn('[Log] Gagal kirim status selesai ke popup:', e.message);
  }
}

// =============================================
// === Deteksi & Tutup SweetAlert2 Error ===
// =============================================

/**
 * Tunggu SweetAlert2 muncul (maks `timeout` ms).
 * Mengembalikan teks pesan error jika muncul, atau null jika tidak.
 * Otomatis menutup dialog SweetAlert2.
 */
function getVisibleSwal2Content(swalPopup = document) {
  const candidates = swalPopup.querySelectorAll('.swal2-content #swal2-content, .swal2-html-container, #swal2-content');
  for (const el of candidates) {
    if (isElementVisible(el) && el.textContent.trim()) {
      return el;
    }
  }
  return null;
}

function waitForSwal2(timeout) {
  return new Promise((resolve) => {
    const startTime = Date.now();

    const check = () => {
      // Gunakan getSwal2State agar //div[@id='swal2-content'] & error SweetAlert2 terdeteksi konsisten
      const swal = getSwal2State();
      if (swal && !swal.isSuccess) {
        console.warn('[SweetAlert2] Terdeteksi error:', swal.msg);
        dismissSwal2();
        resolve(swal.msg);
        return;
      }

      // Fallback untuk container SweetAlert2 lain yang tampil non-loading
      const swalPopup = document.querySelector('.swal2-popup');
      const swalContent = swalPopup ? getVisibleSwal2Content(swalPopup) : null;

      if (swalPopup && isElementVisible(swalPopup) && swalContent && !hasVisibleChild(swalPopup, '.swal2-loading') && (!swal || !swal.isSuccess)) {
        const errorMsg = swalContent.textContent.trim();
        console.warn('[SweetAlert2] Terdeteksi:', errorMsg);

        // Tutup dialog otomatis — klik tombol OK/Confirm
        dismissSwal2();

        resolve(errorMsg);
        return;
      }

      if (Date.now() - startTime >= timeout) {
        resolve(null); // Tidak ada SweetAlert2 error muncul = kemungkinan sukses
        return;
      }

      setTimeout(check, 200);
    };

    check();
  });
}

/**
 * Menutup SweetAlert2 dialog secara otomatis.
 */
function dismissSwal2() {
  // Coba klik tombol konfirmasi (OK / Confirm)
  const confirmBtn = document.querySelector('.swal2-confirm');
  if (confirmBtn) {
    confirmBtn.click();
    return;
  }

  // Fallback: klik tombol apa saja di dalam popup
  const anyBtn = document.querySelector('.swal2-actions button');
  if (anyBtn) {
    anyBtn.click();
    return;
  }

  // Fallback terakhir: klik backdrop untuk menutup
  const backdrop = document.querySelector('.swal2-container');
  if (backdrop) {
    backdrop.click();
  }
}

// =============================================
// === PROSES 1: Bidang Terdampak (PNBP) ===
// =============================================
async function processDataPNBP(rows) {
  const totalRows = rows.length;
  let countOk = 0;
  let countErr = 0;
  let countSkip = 0;

  for (let i = 0; i < totalRows; i++) {
    const nib = rows[i].split(',')[0].trim();
    if (!nib) continue;

    const num = i + 1;
    console.log(`[PNBP] Proses ${num}/${totalRows} | NIB: ${nib}`);

    sendLog('pnbp', num, totalRows, nib, 'processing', 'Memproses...');

    // 1. Input NIB ke field
    const inputField = document.getElementById('txtnomorbidang');
    if (!inputField) {
      const msg = 'Field txtnomorbidang tidak ditemukan';
      console.error('[PNBP]', msg);
      sendLog('pnbp', num, totalRows, nib, 'error', msg);
      countErr++;
      alert(`Error: Elemen input 'txtnomorbidang' tidak ditemukan!\nPastikan Anda berada di halaman yang benar.\nProses dihentikan pada baris ${num}.`);
      sendDone('pnbp', countOk, countErr, countSkip);
      return;
    }

    inputField.value = nib;
    inputField.dispatchEvent(new Event('input', { bubbles: true }));
    inputField.dispatchEvent(new Event('change', { bubbles: true }));

    // 2. Sembunyikan tombol tambah lama
    const oldBtnTambah = document.getElementById('btntambahpersil');
    if (oldBtnTambah) {
      oldBtnTambah.style.display = 'none';
    }

    // 3. Klik tombol Cari
    const btnCari = document.getElementById('btninfopersil');
    if (!btnCari) {
      const msg = 'Tombol btninfopersil tidak ditemukan';
      console.error('[PNBP]', msg);
      sendLog('pnbp', num, totalRows, nib, 'error', msg);
      countErr++;
      alert(`Error: Tombol cari 'btninfopersil' tidak ditemukan!\nProses dihentikan pada baris ${num}.`);
      sendDone('pnbp', countOk, countErr, countSkip);
      return;
    }
    btnCari.click();

    // 4. Tunggu tombol tambah ATAU SweetAlert2 error (race)
    const result = await Promise.race([
      waitForElement('btntambahpersil', 3000).then(el => ({ type: 'button', el })),
      waitForSwal2(3000).then(msg => msg ? { type: 'swal2', msg } : null)
    ]);

    if (result && result.type === 'swal2') {
      // SweetAlert2 error muncul
      const shortMsg = result.msg.length > 40
        ? result.msg.substring(0, 40) + '...'
        : result.msg;
      console.error(`[PNBP] SweetAlert2 error untuk NIB ${nib}: ${result.msg}`);
      sendLog('pnbp', num, totalRows, nib, 'error', shortMsg);
      countErr++;
      await sleep(500); // Jeda setelah tutup dialog
      continue; // Lanjut ke NIB berikutnya otomatis
    }

    if (result && result.type === 'button' && result.el) {
      result.el.style.display = '';
      result.el.click();
      await sleep(300);

      // Cek apakah SweetAlert2 muncul setelah klik tambah
      const swalMsg = await waitForSwal2(1500);
      if (swalMsg) {
        const shortMsg = swalMsg.length > 40
          ? swalMsg.substring(0, 40) + '...'
          : swalMsg;
        console.error(`[PNBP] SweetAlert2 error setelah tambah NIB ${nib}: ${swalMsg}`);
        sendLog('pnbp', num, totalRows, nib, 'error', shortMsg);
        countErr++;
        await sleep(500);
        continue;
      }

      sendLog('pnbp', num, totalRows, nib, 'ok', 'Berhasil');
      countOk++;
    } else {
      // Tidak ada tombol maupun swal2
      console.warn(`[PNBP] Tombol tambah tidak muncul untuk NIB ${nib}`);

      const lanjut = confirm(
        `⚠ Tombol tambah untuk NIB "${nib}" tidak muncul setelah 3 detik.\n\n` +
        `Baris: ${num} dari ${totalRows}\n\n` +
        `OK = Lanjut ke NIB berikutnya\n` +
        `Cancel = Hentikan proses`
      );
      if (!lanjut) {
        sendLog('pnbp', num, totalRows, nib, 'error', 'Tombol tambah timeout');
        countErr++;
        console.log('[PNBP] Proses dihentikan oleh pengguna.');
        alert('Proses dihentikan oleh pengguna.');
        sendDone('pnbp', countOk, countErr, countSkip);
        return;
      }
      sendLog('pnbp', num, totalRows, nib, 'skip', 'Dilewati (timeout)');
      countSkip++;
    }
  }

  console.log(
    '%c[PNBP] Semua NIB selesai diproses!',
    'color: green; font-size: 14px; font-weight: bold;'
  );
  sendDone('pnbp', countOk, countErr, countSkip);
  alert(`✅ Proses PNBP Selesai!\n${countOk} berhasil, ${countErr} error, ${countSkip} dilewati.`);
}

// =============================================
// === PROSES 2: Bidang Terdampak NonPNBP ===
// =============================================
async function processDataNonPNBP(rows) {
  const totalRows = rows.length;
  let countOk = 0;
  let countErr = 0;
  let countSkip = 0;

  for (let i = 0; i < totalRows; i++) {
    const nib = rows[i].split(',')[0].trim();
    if (!nib) continue;

    const num = i + 1;
    console.log(`[NonPNBP] Proses ${num}/${totalRows} | NIB: ${nib}`);

    sendLog('nonpnbp', num, totalRows, nib, 'processing', 'Memproses...');

    // Bersihkan sisa dialog SweetAlert2 dari baris sebelumnya jika masih menutup
    const leftoverSwal = getSwal2State();
    if (leftoverSwal) {
      dismissSwal2();
      await sleep(200);
    }

    // 1. Tentukan field berdasarkan panjang NIB
    //    - 14 digit → field #nibelbaprbt (EL / El Baprbt)
    //    - Selain 14 digit → field #nibbaprbt (standar)
    const isEL = nib.length === 14;
    const fieldId = isEL ? 'nibelbaprbt' : 'nibbaprbt';
    const otherFieldId = isEL ? 'nibbaprbt' : 'nibelbaprbt';
    const inputField = document.getElementById(fieldId);
    const otherField = document.getElementById(otherFieldId);

    if (!inputField) {
      const msg = `Field ${fieldId} tidak ditemukan`;
      console.error('[NonPNBP]', msg);
      sendLog('nonpnbp', num, totalRows, nib, 'error', msg);
      countErr++;
      alert(`Error: Elemen input '${fieldId}' tidak ditemukan!\nPastikan Anda berada di halaman NonPNBP yang benar.\nProses dihentikan pada baris ${num}.`);
      sendDone('nonpnbp', countOk, countErr, countSkip);
      return;
    }

    // Kosongkan kolom pasangan terlebih dahulu agar tidak bentrok/error saat entry
    if (otherField && otherField.value !== '') {
      console.log(`[NonPNBP] Menghapus isi #${otherFieldId} sebelum mengisi #${fieldId}`);
      otherField.value = '';
      otherField.dispatchEvent(new Event('input', { bubbles: true }));
      otherField.dispatchEvent(new Event('change', { bubbles: true }));
    }

    console.log(`[NonPNBP] NIB "${nib}" (${nib.length} digit) → field: #${fieldId}`);
    inputField.click();
    inputField.focus();
    inputField.value = nib;
    inputField.dispatchEvent(new Event('input', { bubbles: true }));
    inputField.dispatchEvent(new Event('change', { bubbles: true }));

    // 2. Klik tombol Simpan
    const btnSimpan = document.getElementById('btnsimpanbadetail');
    if (!btnSimpan) {
      const msg = 'Tombol btnsimpanbadetail tidak ditemukan';
      console.error('[NonPNBP]', msg);
      sendLog('nonpnbp', num, totalRows, nib, 'error', msg);
      countErr++;
      alert(`Error: Tombol simpan 'btnsimpanbadetail' tidak ditemukan!\nProses dihentikan pada baris ${num}.`);
      sendDone('nonpnbp', countOk, countErr, countSkip);
      return;
    }

    const baselineAlerts = snapshotVisibleAlerts();
    const nibValueBefore = inputField.value;
    const tableRowsBefore = getK4TableSignature();
    btnSimpan.click();

    // 3. Race: polling multi-sinyal dengan konfirmasi simpan nyata
    const raceResult = await raceNonPNBP(3500, inputField, nibValueBefore, btnSimpan, baselineAlerts, tableRowsBefore);

    if (raceResult.isError) {
      const shortMsg = raceResult.msg.length > 40
        ? raceResult.msg.substring(0, 40) + '...'
        : raceResult.msg;
      console.error(`[NonPNBP] Error NIB ${nib}: ${raceResult.msg}`);
      sendLog('nonpnbp', num, totalRows, nib, 'error', shortMsg);
      countErr++;
      await sleep(200);
    } else {
      const label = raceResult.how
        ? `${isEL ? 'EL - ' : ''}Tersimpan (${raceResult.how})`
        : (isEL ? 'EL - Tersimpan' : 'Tersimpan');
      sendLog('nonpnbp', num, totalRows, nib, 'ok', label);
      countOk++;
      await sleep(100); // Jeda minimal antar-NIB sukses
    }

    console.log(`[NonPNBP] NIB ${nib} selesai. (${num}/${totalRows})`);
  }

  console.log(
    '%c[NonPNBP] Semua NIB selesai diproses!',
    'color: orange; font-size: 14px; font-weight: bold;'
  );
  sendDone('nonpnbp', countOk, countErr, countSkip);
  alert(`✅ Proses NonPNBP Selesai!\n${countOk} berhasil, ${countErr} error, ${countSkip} dilewati.`);
}

/**
 * Race untuk NonPNBP: polling cepat (setiap 100ms) untuk notifikasi error/sukses,
 * pengosongan field, maupun indikator loading agar error lambat tidak dianggap sukses.
 */
function raceNonPNBP(timeout, inputField, nibValueBefore, btnSimpan, baselineAlerts = new Set(), tableRowsBefore = 0) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    const maxTimeout = Math.max(timeout, 5000);
    let sawBusy = !!(btnSimpan && btnSimpan.disabled) || isLoadingOverlayVisible();
    let positiveSeenAt = 0;
    let positiveReason = '';

    const check = () => {
      const elapsed = Date.now() - startTime;

      const swal = getSwal2State();
      if (swal) {
        dismissSwal2();
        resolve({ isError: !swal.isSuccess, msg: swal.msg });
        return;
      }

      const otherAlert = getOtherNotificationState(baselineAlerts);
      if (otherAlert) {
        resolve({ isError: !otherAlert.isSuccess, msg: otherAlert.msg });
        return;
      }

      const busyNow = !!(btnSimpan && btnSimpan.disabled) || isLoadingOverlayVisible();
      if (busyNow) sawBusy = true;

      const inputCleared = !!(inputField && nibValueBefore && inputField.value.trim() === '');
      const tableAdded = getK4TableSignature() > tableRowsBefore;

      if ((inputCleared || tableAdded) && !busyNow) {
        if (!positiveSeenAt) {
          positiveSeenAt = elapsed;
          positiveReason = inputCleared ? 'field reset' : 'tabel bertambah';
        }
        // Tunggu 250ms setelah sinyal positif untuk memastikan tidak ada error popup susulan
        if (elapsed - positiveSeenAt >= 250) {
          resolve({ isError: false, how: positiveReason });
          return;
        }
      }

      // Jika server sempat memproses (sawBusy=true) lalu selesai tanpa error setelah jeda 800ms
      if (sawBusy && !busyNow && elapsed >= 800) {
        if (!positiveSeenAt) positiveSeenAt = elapsed;
        if (elapsed - positiveSeenAt >= 300) {
          resolve({ isError: false });
          return;
        }
      }

      // Jika masih loading/disabled, terus tunggu hingga maxTimeout (5 detik)
      const effectiveLimit = (sawBusy && busyNow) ? maxTimeout : timeout;
      if (elapsed >= effectiveLimit) {
        resolve({
          isError: true,
          msg: busyNow
            ? 'Timeout: proses simpan terlalu lama'
            : 'Gagal: tidak ada konfirmasi tersimpan'
        });
        return;
      }

      setTimeout(check, 100);
    };

    check();
  });
}

// =============================================
// === PROSES 3: Entry Data K4 ===
// =============================================
function isElementVisible(el) {
  return !!(el && el.getClientRects && el.getClientRects().length > 0);
}

function findByXPath(xpath) {
  const snap = document.evaluate(
    xpath,
    document,
    null,
    XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
    null
  );
  for (let i = 0; i < snap.snapshotLength; i++) {
    const node = snap.snapshotItem(i);
    if (isElementVisible(node)) return node;
  }
  return snap.snapshotLength > 0 ? snap.snapshotItem(0) : null;
}

function waitForXPath(xpath, timeout) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    const check = () => {
      const el = findByXPath(xpath);
      if (el && isElementVisible(el)) {
        resolve(el);
        return;
      }
      if (Date.now() - startTime >= timeout) {
        resolve(el || null);
        return;
      }
      setTimeout(check, 100);
    };
    check();
  });
}

function isLoadingOverlayVisible() {
  const selectors = [
    '.swal2-loading',
    '.blockUI.blockOverlay',
    '.blockUI.blockMsg',
    '.loading-overlay',
    '.pace-active',
    '#loading:not([style*="display: none"])'
  ];
  return selectors.some((sel) => {
    const el = document.querySelector(sel);
    return el && isElementVisible(el);
  });
}

function hasVisibleChild(parent, selector) {
  for (const el of parent.querySelectorAll(selector)) {
    if (isElementVisible(el)) return true;
  }
  return false;
}

const SWAL2_SHOW_ERROR_PATTERNS = [
  /Bidang Tanah tersebut tidak dapat\s+(?:di)?simpan karena terkait dengan Berita Acara yang masih dalam proses\.?/i,
  /Nomor Bidang Tanah tersebut tidak ditemukan\.?/i,
  /Silah?kan masukkan 13 Digit NIB\.?/i
];

function getSwal2State() {
  const swalPopup = document.querySelector('.swal2-popup');
  const popupVisible = !!(swalPopup && isElementVisible(swalPopup));

  // Cek langsung //div[@id='swal2-content'] dan //div[contains(concat(' ', normalize-space(@class), ' '), ' swal2-show ')]
  const swal2ContentEl = findByXPath("//div[@id='swal2-content']");
  const swal2ContentVisible = !!(swal2ContentEl && isElementVisible(swal2ContentEl));
  const swal2ContentText = swal2ContentVisible ? swal2ContentEl.textContent.trim() : '';

  const swal2ShowEl = findByXPath("//div[contains(concat(' ', normalize-space(@class), ' '), ' swal2-show ')]");
  const swal2ShowVisible = !!(swal2ShowEl && isElementVisible(swal2ShowEl));
  const swal2ShowRawText = swal2ShowVisible ? swal2ShowEl.textContent.replace(/\s+/g, ' ').trim() : '';

  if (!popupVisible && !swal2ContentText && !swal2ShowRawText) return null;

  const rootEl = popupVisible
    ? swalPopup
    : (swal2ShowVisible ? swal2ShowEl : (swal2ContentEl.closest('.swal2-popup, .swal2-container') || document));

  // Abaikan dialog loading ("Mohon tunggu...") agar tidak dianggap error saat AJAX masih berjalan
  const hasLoadingSpinner = hasVisibleChild(rootEl, '.swal2-loading');
  const confirmBtn = rootEl.querySelector('.swal2-confirm');
  const confirmVisible = isElementVisible(confirmBtn);

  const swalContent = swal2ContentVisible ? swal2ContentEl : getVisibleSwal2Content(rootEl);
  const swalTitle = rootEl.querySelector('.swal2-title');
  const titleText = (swalTitle && isElementVisible(swalTitle)) ? swalTitle.textContent.trim() : '';
  const msg = (swal2ContentText || swalContent?.textContent || titleText || '').replace(/\s+/g, ' ').trim();

  if (hasLoadingSpinner || (!confirmVisible && /mohon tunggu|loading|memproses|sedang/i.test(msg || swal2ShowRawText))) {
    return null;
  }

  // Tambahan: jika muncul //div[@id='swal2-content'] saat proses entry, masukkan ke kategori error
  if (swal2ContentVisible && (swal2ContentText || confirmVisible)) {
    return { msg: msg || 'Terjadi kesalahan', isSuccess: false };
  }

  // Tambahan: jika muncul //div[...swal2-show...] dengan salah satu pesan error khusus entry
  if (swal2ShowVisible) {
    for (const pattern of SWAL2_SHOW_ERROR_PATTERNS) {
      const mMsg = msg ? msg.match(pattern) : null;
      const mRaw = swal2ShowRawText ? swal2ShowRawText.match(pattern) : null;
      if (mMsg || mRaw) {
        return { msg: (mMsg ? msg : mRaw[0]), isSuccess: false };
      }
    }
  }

  // Cek ikon error / warning yang BENAR-BENAR TAMPIL (jangan terkecoh ikon tersembunyi display:none)
  const hasErrorOrWarnIcon = hasVisibleChild(
    rootEl,
    '.swal2-icon-error, .swal2-error, .swal2-icon-warning, .swal2-warning, .swal2-icon-question, .swal2-info'
  );
  if (hasErrorOrWarnIcon) {
    return { msg: msg || 'Terjadi kesalahan', isSuccess: false };
  }

  const hasVisibleSuccessIcon = hasVisibleChild(rootEl, '.swal2-icon-success, .swal2-success');
  const hasNegation = /gagal|error|tidak|belum|bukan|sudah|duplikat|pernah|exist|invalid|kosong|wajib|harus|peringatan|warning|maaf|salah|ditolak|silah?kan masukkan|terkait dengan berita acara|masih dalam proses/i.test(msg);

  if (hasVisibleSuccessIcon && !hasNegation) {
    return { msg: msg || 'Berhasil', isSuccess: true };
  }

  const isSuccessText = /berhasil|sukses|success|tersimpan|disimpan/i.test(msg) && !hasNegation;
  return {
    msg: msg || 'Notifikasi muncul',
    isSuccess: isSuccessText
  };
}

function getOtherNotificationState(baselineAlerts = new Set()) {
  // 1. SweetAlert v1 (.sweet-alert)
  const sa1 = document.querySelector('.sweet-alert.visible, .sweet-alert.showSweetAlert');
  if (sa1 && isElementVisible(sa1)) {
    const title = sa1.querySelector('h2')?.textContent?.trim() || '';
    const body = sa1.querySelector('p')?.textContent?.trim() || '';
    const msg = [title, body].filter(Boolean).join(': ') || 'Notifikasi muncul';
    const isErr = !!sa1.querySelector('.sa-error, .sa-warning') ||
      /gagal|error|tidak|belum|sudah|wajib|peringatan|salah/i.test(msg);
    const isOk = !isErr && (!!sa1.querySelector('.sa-success') || /berhasil|sukses|tersimpan|disimpan/i.test(msg));
    const btn = sa1.querySelector('button.confirm');
    if (btn) btn.click();
    return { msg, isSuccess: isOk };
  }

  // 2. Toastr (.toast-error / .toast-warning / .toast-success)
  const toastErr = document.querySelector('.toast-error, .toast-warning');
  if (toastErr && isElementVisible(toastErr)) {
    const msg = toastErr.textContent.trim();
    if (msg && !baselineAlerts.has(msg)) {
      return { msg, isSuccess: false };
    }
  }
  const toastOk = document.querySelector('.toast-success');
  if (toastOk && isElementVisible(toastOk)) {
    const msg = toastOk.textContent.trim();
    if (msg && !baselineAlerts.has(msg)) {
      return { msg, isSuccess: true };
    }
  }

  // 3. Inline Bootstrap / ASP.NET validation error baru
  const inlineSelectors = '.alert-danger, .alert-warning, .validation-summary-errors, .field-validation-error';
  for (const el of document.querySelectorAll(inlineSelectors)) {
    if (!isElementVisible(el)) continue;
    const msg = el.textContent.trim();
    if (msg && !baselineAlerts.has(msg)) {
      return { msg, isSuccess: false };
    }
  }

  return null;
}

function snapshotVisibleAlerts() {
  const set = new Set();
  const sels = '.toast-error, .toast-warning, .toast-success, .alert-danger, .alert-warning, .validation-summary-errors, .field-validation-error';
  for (const el of document.querySelectorAll(sels)) {
    if (isElementVisible(el)) {
      const t = el.textContent.trim();
      if (t) set.add(t);
    }
  }
  return set;
}

function getK4TableSignature() {
  // Catat jumlah baris tabel di halaman untuk mendeteksi jika entri berhasil ditambahkan ke daftar
  let total = 0;
  document.querySelectorAll('table tbody tr').forEach((tr) => {
    if (isElementVisible(tr) && !tr.querySelector('.dataTables_empty')) {
      total++;
    }
  });
  return total;
}

function waitAfterCariK4(xpathTarget, btnCari, hadTargetBefore, baselineAlerts, timeout = 6000) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    let sawCariDisabled = !!(btnCari && btnCari.disabled);

    const check = () => {
      const swal = getSwal2State();
      if (swal) {
        dismissSwal2();
        if (!swal.isSuccess) {
          resolve({ isError: true, msg: swal.msg });
          return;
        }
      }

      const otherAlert = getOtherNotificationState(baselineAlerts);
      if (otherAlert && !otherAlert.isSuccess) {
        resolve({ isError: true, msg: otherAlert.msg });
        return;
      }

      if (btnCari && btnCari.disabled) {
        sawCariDisabled = true;
      }

      const elapsed = Date.now() - startTime;
      const loading = isLoadingOverlayVisible();
      const targetEl = findByXPath(xpathTarget);
      const targetVisible = isElementVisible(targetEl);
      const penggunaanSelect = document.getElementById('ComboPenggunaanTanah');
      const selectReady = !penggunaanSelect || !penggunaanSelect.disabled;

      if (!loading && selectReady && targetVisible) {
        if (!hadTargetBefore && elapsed >= 300) {
          resolve({ isError: false, el: targetEl });
          return;
        }
        if (hadTargetBefore && ((sawCariDisabled && btnCari && !btnCari.disabled && elapsed >= 300) || elapsed >= 800)) {
          resolve({ isError: false, el: targetEl });
          return;
        }
      }

      if (elapsed >= timeout) {
        resolve({ isError: false, el: targetEl });
        return;
      }

      setTimeout(check, 100);
    };

    check();
  });
}

function dispatchMouseSequence(el, types = ['mousedown', 'mouseup', 'click']) {
  if (!el) return;
  for (const type of types) {
    el.dispatchEvent(new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      view: window
    }));
  }
}

function findMatchingSelect2Result(targetLower) {
  const options = document.querySelectorAll('.select2-container--open .select2-results__option');
  let substringMatch = null;

  for (const opt of options) {
    if (!isElementVisible(opt)) continue;
    if (opt.getAttribute('aria-disabled') === 'true') continue;
    if (opt.classList.contains('loading-results') || opt.classList.contains('select2-results__message')) continue;

    const txt = (opt.textContent || '').trim().toLowerCase();
    if (!txt) continue;
    if (txt === targetLower) return opt;
    if (!substringMatch && txt.includes(targetLower)) {
      substringMatch = opt;
    }
  }
  return substringMatch;
}

function waitForSelect2Open(timeout = 900) {
  return new Promise((resolve) => {
    const start = Date.now();
    const check = () => {
      const openBox = document.querySelector('.select2-container--open .select2-dropdown');
      if (openBox && isElementVisible(openBox)) {
        resolve(openBox);
        return;
      }
      if (Date.now() - start >= timeout) {
        resolve(null);
        return;
      }
      setTimeout(check, 60);
    };
    check();
  });
}

function waitForSelect2Option(targetText, timeout = 2000) {
  const targetLower = targetText.trim().toLowerCase();
  return new Promise((resolve) => {
    const start = Date.now();
    const check = () => {
      const match = findMatchingSelect2Result(targetLower);
      if (match) {
        resolve(match);
        return;
      }
      if (Date.now() - start >= timeout) {
        resolve(null);
        return;
      }
      setTimeout(check, 80);
    };
    check();
  });
}

function closeAnySelect2() {
  if (document.querySelector('.select2-container--open')) {
    document.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Escape',
      code: 'Escape',
      keyCode: 27,
      which: 27,
      bubbles: true
    }));
  }
}

function isSelect2SelectionVerified(container, underlyingSelect, targetLower) {
  const containerText = (container.textContent || '').trim().toLowerCase();
  const textMatches = containerText.includes(targetLower);
  if (!textMatches) return false;

  if (underlyingSelect && underlyingSelect.tagName === 'SELECT') {
    const val = (underlyingSelect.value || '').trim();
    const selectedOpt = underlyingSelect.options[underlyingSelect.selectedIndex];
    const optText = (selectedOpt?.textContent || '').trim().toLowerCase();
    return val !== '' && optText.includes(targetLower);
  }
  return true;
}

/**
 * Memilih opsi pada dropdown Select2 berdasarkan ID span container-nya
 * (mis. 'select2-ComboPenggunaanTanah-container' → 'Perkotaan').
 */
async function selectSelect2Option(containerId, targetText, fallbackXPaths = []) {
  const container = await waitForElement(containerId, 2000)
    || fallbackXPaths.map(xp => findByXPath(xp)).find(Boolean);

  if (!container) {
    return { ok: false, reason: `Elemen '${containerId}' tidak ditemukan` };
  }

  const targetLower = targetText.trim().toLowerCase();
  const selectId = containerId.replace(/^select2-/, '').replace(/-container$/, '');
  const underlyingSelect = document.getElementById(selectId);

  // Tunggu jika <select> sedang disabled sementara oleh AJAX
  if (underlyingSelect && underlyingSelect.disabled) {
    await waitForCondition(() => !underlyingSelect.disabled, 2500);
  }

  // Coba hingga 2 kali (berguna jika opsi ComboPemanfaatanTanah baru selesai dimuat via AJAX)
  for (let attempt = 0; attempt < 2; attempt++) {
    const s2Outer = container.closest('.select2-container');
    const isAlreadyOpen = !!(s2Outer && s2Outer.classList.contains('select2-container--open'));

    if (!isAlreadyOpen) {
      closeAnySelect2();
      const triggerEl = container.closest('.select2-selection') || container;
      triggerEl.scrollIntoView({ block: 'nearest' });
      dispatchMouseSequence(triggerEl, ['mousedown', 'mouseup', 'click']);

      let dropdown = await waitForSelect2Open(700);
      if (!dropdown && fallbackXPaths.length > 0) {
        for (const xp of fallbackXPaths) {
          const fbEl = findByXPath(xp);
          if (fbEl) {
            fbEl.scrollIntoView({ block: 'nearest' });
            dispatchMouseSequence(fbEl, ['mousedown', 'mouseup', 'click']);
            dropdown = await waitForSelect2Open(700);
            if (dropdown) break;
          }
        }
      }
      if (!dropdown) {
        if (attempt === 0) {
          await sleep(300);
          continue;
        }
        break;
      }
    }

    // Jika ada kotak pencarian Select2 (.select2-search__field), ketik teks target
    const searchField = document.querySelector('.select2-container--open .select2-search__field');
    if (searchField && isElementVisible(searchField)) {
      searchField.focus();
      searchField.value = targetText;
      searchField.dispatchEvent(new Event('input', { bubbles: true }));
      searchField.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: targetText.slice(-1) || 'a' }));
    }

    const optEl = await waitForSelect2Option(targetText, attempt === 0 ? 1500 : 2000);
    if (optEl) {
      optEl.scrollIntoView({ block: 'nearest' });
      dispatchMouseSequence(optEl, ['mouseenter', 'mousedown', 'mouseup', 'click']);
      await sleep(180);

      if (isSelect2SelectionVerified(container, underlyingSelect, targetLower)) {
        return { ok: true };
      }

      // Jika dropdown masih terbuka setelah klik, kirim Enter pada searchField
      if (searchField && document.querySelector('.select2-container--open')) {
        searchField.dispatchEvent(new KeyboardEvent('keydown', {
          key: 'Enter',
          code: 'Enter',
          keyCode: 13,
          which: 13,
          bubbles: true
        }));
        await sleep(180);
        if (isSelect2SelectionVerified(container, underlyingSelect, targetLower)) {
          return { ok: true };
        }
      }
    }

    closeAnySelect2();
    await sleep(350);
  }

  // Jika sebelumnya sudah terpilih di DOM & <select> asli (tanpa manipulasi palsu), terima
  if (isSelect2SelectionVerified(container, underlyingSelect, targetLower)) {
    return { ok: true };
  }

  return { ok: false, reason: `Gagal memilih '${targetText}' pada '${selectId}'` };
}

function raceK4Save(timeout, { inputField, valueBefore, btnSimpan, penggunaanContainer, tableRowsBefore, baselineAlerts }) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    let sawBusy = !!(btnSimpan && btnSimpan.disabled) || isLoadingOverlayVisible();
    let positiveSeenAt = 0;

    const check = () => {
      const elapsed = Date.now() - startTime;

      // 1. Cek error/notifikasi SweetAlert2
      const swal = getSwal2State();
      if (swal) {
        dismissSwal2();
        resolve({ isError: !swal.isSuccess, msg: swal.msg });
        return;
      }

      // 2. Cek SweetAlert1 / Toastr / inline alert error baru
      const otherAlert = getOtherNotificationState(baselineAlerts);
      if (otherAlert) {
        resolve({ isError: !otherAlert.isSuccess, msg: otherAlert.msg });
        return;
      }

      // 3. Cek validasi form gagal (input invalid / class error muncul pada form)
      const invalidField = document.querySelector('#frmBeritaAcaraDetail2 .input-validation-error');
      if (invalidField && elapsed >= 200) {
        resolve({ isError: true, msg: 'Validasi form gagal (field belum valid)' });
        return;
      }

      const busyNow = !!(btnSimpan && btnSimpan.disabled) || isLoadingOverlayVisible();
      if (busyNow) {
        sawBusy = true;
      }

      // 4. Cek sinyal positif bahwa data benar-benar tersimpan
      const inputCleared = !!(inputField && valueBefore && inputField.value.trim() === '');
      const formHidden = !!(inputField && !isElementVisible(inputField));
      const tableAdded = getK4TableSignature() > tableRowsBefore;
      const dropdownReset = !!(
        penggunaanContainer &&
        !/perkotaan/i.test((penggunaanContainer.textContent || '').trim())
      );

      const hasPositiveSignal = inputCleared || formHidden || tableAdded || dropdownReset;

      if (hasPositiveSignal && !busyNow && elapsed >= 300) {
        if (!positiveSeenAt) positiveSeenAt = elapsed;
        // Tunggu 250ms setelah sinyal positif untuk memastikan tidak ada error popup susulan
        if (elapsed - positiveSeenAt >= 250) {
          resolve({ isError: false, msg: 'Tersimpan' });
          return;
        }
      }

      // 5. Jika server sempat memproses (sawBusy=true) lalu selesai & tidak ada error setelah jeda 800ms
      if (sawBusy && !busyNow && elapsed >= 1200) {
        if (!positiveSeenAt) positiveSeenAt = elapsed;
        if (elapsed - positiveSeenAt >= 500) {
          resolve({ isError: false, msg: 'Tersimpan' });
          return;
        }
      }

      if (elapsed >= timeout) {
        // JANGAN menganggap timeout tanpa konfirmasi sebagai berhasil tersimpan!
        resolve({
          isError: true,
          msg: busyNow
            ? 'Timeout: proses simpan terlalu lama'
            : 'Gagal: tidak ada konfirmasi tersimpan'
        });
        return;
      }

      setTimeout(check, 100);
    };

    check();
  });
}

async function processDataK4(rows) {
  const XPATH_NOMORHAK         = "//form[@id='frmBeritaAcaraDetail2']//input[@name='nomorhak']";
  const XPATH_CARI             = "//form[@id='frmBeritaAcaraDetail2']//button[normalize-space(.)='Cari']";
  const XPATH_PENGGUNAAN_SPAN  = "//span[@id='select2-ComboPenggunaanTanah-container']";
  const XPATH_SPAN_6           = "(//form[@id='frmBeritaAcaraDetail2']//span)[6]";
  const XPATH_PEMANFAATAN_SPAN = "//span[@id='select2-ComboPemanfaatanTanah-container']";
  const XPATH_SIMPAN           = "//form[@id='frmBeritaAcaraDetail2']//button[normalize-space(.)='Simpan']";

  const totalRows = rows.length;
  let countOk = 0;
  let countErr = 0;
  let countSkip = 0;

  for (let i = 0; i < totalRows; i++) {
    const nomorHak = rows[i].split(',')[0].trim();
    if (!nomorHak) continue;

    const num = i + 1;
    console.log(`[K4] Proses ${num}/${totalRows} | Nomor Hak: ${nomorHak}`);
    sendLog('k4', num, totalRows, nomorHak, 'processing', 'Memproses...');

    // Tutup sisa alert/dropdown dari baris sebelumnya jika ada
    closeAnySelect2();
    const leftoverSwal = getSwal2State();
    if (leftoverSwal) {
      dismissSwal2();
      await sleep(200);
    }

    // 1 & 2. Cari input nomorhak dan masukkan nomor hak
    const inputNomorHak = findByXPath(XPATH_NOMORHAK);
    if (!inputNomorHak) {
      const msg = "Field input 'nomorhak' pada frmBeritaAcaraDetail2 tidak ditemukan";
      console.error('[K4]', msg);
      sendLog('k4', num, totalRows, nomorHak, 'error', msg);
      countErr++;
      alert(`Error: ${msg}!\nPastikan Anda berada di halaman Entry K4 yang benar.\nProses dihentikan pada baris ${num}.`);
      sendDone('k4', countOk, countErr, countSkip);
      return;
    }

    inputNomorHak.click();
    inputNomorHak.focus();
    inputNomorHak.value = nomorHak;
    inputNomorHak.dispatchEvent(new Event('input', { bubbles: true }));
    inputNomorHak.dispatchEvent(new Event('change', { bubbles: true }));

    // 3. Klik tombol Cari
    const btnCari = findByXPath(XPATH_CARI);
    if (!btnCari) {
      const msg = "Tombol 'Cari' pada frmBeritaAcaraDetail2 tidak ditemukan";
      console.error('[K4]', msg);
      sendLog('k4', num, totalRows, nomorHak, 'error', msg);
      countErr++;
      alert(`Error: ${msg}!\nProses dihentikan pada baris ${num}.`);
      sendDone('k4', countOk, countErr, countSkip);
      return;
    }

    const alertsBeforeCari = snapshotVisibleAlerts();
    const hadTargetBefore = isElementVisible(
      findByXPath(XPATH_PENGGUNAAN_SPAN) || findByXPath(XPATH_SPAN_6)
    );
    btnCari.click();

    // Tunggu hasil Cari atau SweetAlert2 error
    const cariResult = await waitAfterCariK4(
      XPATH_PENGGUNAAN_SPAN,
      btnCari,
      hadTargetBefore,
      alertsBeforeCari,
      6000
    );
    if (cariResult.isError) {
      const shortMsg = cariResult.msg.length > 40 ? cariResult.msg.substring(0, 40) + '...' : cariResult.msg;
      console.error(`[K4] Error Cari Nomor Hak ${nomorHak}: ${cariResult.msg}`);
      sendLog('k4', num, totalRows, nomorHak, 'error', shortMsg);
      countErr++;
      await sleep(300);
      continue;
    }

    // 4 & 5. Buka ComboPenggunaanTanah (Select2) dan pilih 'Perkotaan'
    const resPenggunaan = await selectSelect2Option(
      'select2-ComboPenggunaanTanah-container',
      'Perkotaan',
      [XPATH_SPAN_6, XPATH_PENGGUNAAN_SPAN]
    );
    if (!resPenggunaan.ok) {
      console.warn(`[K4] ${resPenggunaan.reason} untuk ${nomorHak}`);
      sendLog('k4', num, totalRows, nomorHak, 'error', resPenggunaan.reason);
      countErr++;
      await sleep(200);
      continue;
    }

    // Jeda singkat agar opsi ComboPemanfaatanTanah termuat setelah memilih Perkotaan
    await sleep(350);

    // 6. Buka ComboPemanfaatanTanah (Select2) dan pilih 'Tanah Perumahan'
    const resPemanfaatan = await selectSelect2Option(
      'select2-ComboPemanfaatanTanah-container',
      'Tanah Perumahan',
      [XPATH_PEMANFAATAN_SPAN]
    );
    if (!resPemanfaatan.ok) {
      console.warn(`[K4] ${resPemanfaatan.reason} untuk ${nomorHak}`);
      sendLog('k4', num, totalRows, nomorHak, 'error', resPemanfaatan.reason);
      countErr++;
      await sleep(200);
      continue;
    }
    await sleep(150);

    // 7. Klik tombol Simpan
    const btnSimpan = await waitForXPath(XPATH_SIMPAN, 2000);
    if (!btnSimpan || btnSimpan.disabled) {
      const msg = !btnSimpan ? "Tombol 'Simpan' tidak ditemukan" : "Tombol 'Simpan' tidak aktif";
      console.error('[K4]', msg);
      sendLog('k4', num, totalRows, nomorHak, 'error', msg);
      countErr++;
      await sleep(200);
      continue;
    }

    const valBeforeSave = inputNomorHak.value;
    const tableRowsBefore = getK4TableSignature();
    const alertsBeforeSave = snapshotVisibleAlerts();
    const penggunaanContainer = document.getElementById('select2-ComboPenggunaanTanah-container');
    btnSimpan.click();

    const saveResult = await raceK4Save(8000, {
      inputField: inputNomorHak,
      valueBefore: valBeforeSave,
      btnSimpan,
      penggunaanContainer,
      tableRowsBefore,
      baselineAlerts: alertsBeforeSave
    });

    if (saveResult.isError) {
      const shortMsg = saveResult.msg.length > 40 ? saveResult.msg.substring(0, 40) + '...' : saveResult.msg;
      console.error(`[K4] Error Simpan Nomor Hak ${nomorHak}: ${saveResult.msg}`);
      sendLog('k4', num, totalRows, nomorHak, 'error', shortMsg);
      countErr++;
      await sleep(300);
    } else {
      sendLog('k4', num, totalRows, nomorHak, 'ok', 'Tersimpan');
      countOk++;
      await sleep(150);
    }
  }

  console.log('%c[K4] Semua Nomor Hak selesai diproses!', 'color: green; font-size: 14px; font-weight: bold;');
  sendDone('k4', countOk, countErr, countSkip);
  alert(`✅ Proses Entry K4 Selesai!\n${countOk} berhasil, ${countErr} error, ${countSkip} dilewati.`);
}

// =============================================
// === Utilitas ===
// =============================================

function waitForElement(id, timeout) {
  return new Promise((resolve) => {
    const existing = document.getElementById(id);
    if (existing && existing.offsetParent !== null) {
      return resolve(existing);
    }

    const observer = new MutationObserver(() => {
      const el = document.getElementById(id);
      if (el) {
        observer.disconnect();
        clearTimeout(timer);
        resolve(el);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    const timer = setTimeout(() => {
      observer.disconnect();
      resolve(null);
    }, timeout);
  });
}

function waitForCondition(conditionFn, timeout) {
  return new Promise((resolve) => {
    const startTime = Date.now();

    const check = () => {
      if (conditionFn()) {
        resolve(true);
      } else if (Date.now() - startTime >= timeout) {
        resolve(false);
      } else {
        requestAnimationFrame(check);
      }
    };

    check();
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
