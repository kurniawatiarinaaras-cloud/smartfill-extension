(() => {
  if (window.__bpnNonPnbpContentLoaded) return;
  window.__bpnNonPnbpContentLoaded = true;

  const STEP_LABELS = {
    1: "Buka halaman pencatatan",
    2: "Klik Buat Berkas Baru",
    3: "Klik tombol K4",
    4: "Ambil Nomor Berkas (frmDataBerkas)",
    5: "Klik kolom tabel prosedur",
    6: "Isi Tanggal BA PRBT (DD/MM/YYYY)",
    7: "Pilih Jenis BA (ComboJenisBA)",
    8: "Klik Simpan (frmEntriData)",
    9: "Klik kolom tabel dokumen"
  };

  let isRunningLoop = false;
  let abortRequested = false;
  let currentRunId = null;
  const executedStepsInPage = new Set();

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function getTodayFormatted() {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const yyyy = now.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }

  function evalXPath(xpath, root = document) {
    const results = [];
    try {
      const snapshot = document.evaluate(
        xpath,
        root,
        null,
        XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
        null
      );
      for (let i = 0; i < snapshot.snapshotLength; i++) {
        results.push(snapshot.snapshotItem(i));
      }
    } catch (err) {
      console.warn("XPath error:", xpath, err);
    }
    return results;
  }

  function isElementVisible(el) {
    if (!el || !el.isConnected) return false;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function querySelectorCandidates(candidates, { requireVisible = true } = {}) {
    for (const candidate of candidates) {
      let matches = [];
      if (candidate.startsWith("xpath:")) {
        matches = evalXPath(candidate.slice(6));
      } else if (candidate.startsWith("css:")) {
        matches = Array.from(document.querySelectorAll(candidate.slice(4)));
      } else {
        matches = Array.from(document.querySelectorAll(candidate));
      }

      if (requireVisible) {
        const visible = matches.find((el) => isElementVisible(el));
        if (visible) return visible;
      } else if (matches.length > 0) {
        return matches[0];
      }
    }
    return null;
  }

  async function waitForAnyElement(candidates, timeoutMs = 15000, options = {}) {
    const { requireVisible = true, description = "elemen" } = options;
    const started = Date.now();

    while (Date.now() - started < timeoutMs) {
      if (abortRequested) {
        throw new Error("Otomatisasi dihentikan oleh pengguna.");
      }
      const el = querySelectorCandidates(candidates, { requireVisible });
      if (el) return el;
      await sleep(150);
    }

    throw new Error(`Timeout (${Math.round(timeoutMs / 1000)}d): ${description} tidak ditemukan.`);
  }

  async function waitForDataTableReady(tableId, rowIndex = 1, timeoutMs = 15000) {
    const started = Date.now();
    while (Date.now() - started < timeoutMs) {
      if (abortRequested) {
        throw new Error("Otomatisasi dihentikan oleh pengguna.");
      }

      const processingEl = document.getElementById(`${tableId}_processing`);
      const isProcessing = processingEl && isElementVisible(processingEl);

      const table = document.getElementById(tableId);
      if (table && isElementVisible(table) && !isProcessing) {
        const rows = Array.from(table.querySelectorAll("tbody tr"));
        if (rows.length >= rowIndex) {
          const targetRow = rows[rowIndex - 1];
          const isEmptyPlaceholder = targetRow.querySelector("td.dataTables_empty");
          if (!isEmptyPlaceholder) {
            return targetRow;
          }
        }
      }

      await sleep(200);
    }
    throw new Error(`Timeout: Baris ke-${rowIndex} pada tabel #${tableId} belum tersedia.`);
  }

  function flashHighlight(el) {
    if (!el) return;
    try {
      el.classList.add("bpn-auto-highlight");
      setTimeout(() => {
        el.classList.remove("bpn-auto-highlight");
      }, 900);
    } catch (_) {}
  }

  function clickElement(el) {
    el.scrollIntoView({ block: "center", behavior: "instant" });
    flashHighlight(el);
    if (typeof el.focus === "function") {
      try {
        el.focus({ preventScroll: true });
      } catch (_) {}
    }
    el.click();
  }

  function dispatchMouseSequence(el) {
    el.scrollIntoView({ block: "center", behavior: "instant" });
    flashHighlight(el);
    const rect = el.getBoundingClientRect();
    const common = {
      bubbles: true,
      cancelable: true,
      view: window,
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2
    };
    el.dispatchEvent(new MouseEvent("mouseover", common));
    el.dispatchEvent(new MouseEvent("mousedown", common));
    el.dispatchEvent(new MouseEvent("mouseup", common));
    el.dispatchEvent(new MouseEvent("click", common));
  }

  function setNativeInputValue(input, value) {
    const proto =
      input instanceof HTMLTextAreaElement
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    if (setter) {
      setter.call(input, value);
    } else {
      input.value = value;
    }
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function readFrmDataBerkasFields() {
    const form =
      document.querySelector("form#frmDataBerkas") ||
      evalXPath("//form[@id='frmDataBerkas']")[0];
    if (!form) return null;

    const nomorInput =
      evalXPath("//form[@id='frmDataBerkas']//input[@name='nomorberkas']")[0] ||
      form.querySelector('input[name="nomorberkas"]') ||
      document.getElementById("nomorberkas");

    const fields = {};
    const controls = form.querySelectorAll("input, select, textarea");
    controls.forEach((ctrl) => {
      const key = ctrl.name || ctrl.id;
      if (!key || ctrl.type === "hidden") return;
      if (ctrl.type === "checkbox" || ctrl.type === "radio") {
        if (ctrl.checked) fields[key] = ctrl.value;
      } else {
        fields[key] = (ctrl.value || "").trim();
      }
    });

    return {
      nomorBerkas: nomorInput ? (nomorInput.value || "").trim() : "",
      fields
    };
  }

  async function updateRunState(patch) {
    const { runState } = await chrome.storage.local.get("runState");
    const next = {
      ...(runState || {}),
      ...patch,
      updatedAt: Date.now()
    };
    await chrome.storage.local.set({ runState: next });
    return next;
  }

  async function markStepDoneAndAdvance(step, message, nextStep) {
    const { runState } = await chrome.storage.local.get("runState");
    const stepStatuses = { ...(runState?.stepStatuses || {}), [step]: "done" };
    return updateRunState({
      currentStep: nextStep ?? step,
      stepStatuses,
      message: message || STEP_LABELS[step]
    });
  }

  async function updateStepRunning(step, message) {
    const { runState } = await chrome.storage.local.get("runState");
    const stepStatuses = { ...(runState?.stepStatuses || {}), [step]: "running" };
    return updateRunState({
      currentStep: step,
      stepStatuses,
      message: message || STEP_LABELS[step]
    });
  }

  async function runStep(step, config) {
    const timeoutMs = Math.max(3, Number(config.timeoutSec) || 15) * 1000;
    const delayMs = Math.max(150, Number(config.delayMs) || 600);

    // Pastikan tidak pernah mengeksekusi ulang langkah yang sudah selesai dalam satu runId
    const { runState } = await chrome.storage.local.get("runState");
    if (!runState?.active || (currentRunId && runState.runId !== currentRunId)) {
      abortRequested = true;
      return "stopped";
    }
    if (runState.stepStatuses?.[step] === "done" || executedStepsInPage.has(step)) {
      return "next";
    }

    await updateStepRunning(step, `Menjalankan langkah ${step}: ${STEP_LABELS[step]}...`);

    switch (step) {
      case 1: {
        const target = "https://aplikasi.atrbpn.go.id/layananinternal/pencatatan";
        if (!window.location.href.startsWith(target)) {
          await updateRunState({
            currentStep: 1,
            message: "Mengarahkan ke halaman pencatatan..."
          });
          window.location.href = target;
          return "navigating";
        }
        executedStepsInPage.add(1);
        await markStepDoneAndAdvance(1, "Halaman pencatatan terbuka.", 2);
        break;
      }

      case 2: {
        const el = await waitForAnyElement(
          [
            "xpath://li[@id='LiBuatBerkas']//a[normalize-space(.)='Buat Berkas Baru']",
            "xpath://*[@id='LiBuatBerkas']/a/span",
            "xpath://*[@id='LiBuatBerkas']/a",
            "css:#LiBuatBerkas a"
          ],
          timeoutMs,
          { description: "Menu Buat Berkas Baru (#LiBuatBerkas)" }
        );
        executedStepsInPage.add(2);
        await markStepDoneAndAdvance(2, "Mengklik Buat Berkas Baru...", 3);
        clickElement(el);
        await sleep(delayMs);
        break;
      }

      case 3: {
        const el = await waitForAnyElement(
          [
            "xpath://button[normalize-space(.)='K4']",
            "xpath://button[contains(normalize-space(.), 'K4')]",
            "xpath://div[7]/div/div/div/div[2]/form/button",
            "xpath://input[@type='submit' and normalize-space(@value)='K4']"
          ],
          timeoutMs,
          { description: "Tombol K4" }
        );
        executedStepsInPage.add(3);
        await markStepDoneAndAdvance(3, "Mengklik tombol K4...", 4);
        clickElement(el);
        await sleep(delayMs);
        break;
      }

      case 4: {
        const inputEl = await waitForAnyElement(
          [
            "xpath://form[@id='frmDataBerkas']//input[@name='nomorberkas']",
            "css:#frmDataBerkas input[name='nomorberkas']",
            "css:#nomorberkas"
          ],
          timeoutMs,
          { description: "Input Nomor Berkas (#frmDataBerkas)" }
        );

        clickElement(inputEl);

        // Tunggu sebentar jika nilai nomorberkas diisi async setelah render
        const pollEnd = Date.now() + 2000;
        while (Date.now() < pollEnd && !(inputEl.value || "").trim()) {
          if (abortRequested) throw new Error("Otomatisasi dihentikan oleh pengguna.");
          await sleep(150);
        }
        const capturedNomor = (inputEl.value || "").trim();
        inputEl.dispatchEvent(new Event("blur", { bubbles: true }));

        const frmSnapshot = readFrmDataBerkasFields() || { nomorBerkas: capturedNomor, fields: {} };
        await chrome.storage.local.set({
          lastFrmData: {
            ...frmSnapshot,
            nomorBerkas: capturedNomor,
            capturedAt: new Date().toISOString()
          },
          config: {
            ...config,
            nomorBerkas: capturedNomor || config.nomorBerkas
          }
        });

        if (capturedNomor) {
          chrome.runtime
            .sendMessage({
              type: "ADD_HISTORY",
              nomorBerkas: capturedNomor,
              jenisBA: config.jenisBA || "Bidang Terdampak",
              tanggal: getTodayFormatted()
            })
            .catch(() => {});
        }

        executedStepsInPage.add(4);
        await markStepDoneAndAdvance(
          4,
          capturedNomor
            ? `Nomor berkas diambil dari frmDataBerkas: ${capturedNomor}`
            : "Form frmDataBerkas terbaca (nomor berkas kosong).",
          5
        );
        await sleep(delayMs);
        break;
      }

      case 5: {
        const row = Math.max(1, Number(config.prosedurRow) || 1);
        await waitForDataTableReady("myTableListDokumenProsedur", row, timeoutMs);

        let targetEl = querySelectorCandidates(
          [
            `xpath://*[@id="myTableListDokumenProsedur"]/tbody/tr[${row}]/td[5]/i`,
            `xpath://*[@id="myTableListDokumenProsedur"]/tbody/tr[${row}]/td[5]//*[self::i or self::a or self::button or self::span]`,
            `xpath://*[@id="myTableListDokumenProsedur"]/tbody/tr[${row}]/td[5]`
          ],
          { requireVisible: true }
        );

        if (!targetEl) {
          const rowEl = evalXPath(`//*[@id="myTableListDokumenProsedur"]/tbody/tr[${row}]`)[0];
          if (rowEl) {
            const emptyCells = Array.from(rowEl.querySelectorAll("td")).filter(
              (td) => td.textContent.trim() === "" && isElementVisible(td)
            );
            const cell = emptyCells[0];
            targetEl = cell?.querySelector("i, a, button, span") || cell || null;
          }
        }

        if (!targetEl) {
          throw new Error("Sel aksi pada tabel #myTableListDokumenProsedur tidak ditemukan.");
        }

        executedStepsInPage.add(5);
        await markStepDoneAndAdvance(5, "Sel tabel prosedur diklik.", 6);
        clickElement(targetEl);
        await sleep(delayMs);
        break;
      }

      case 6: {
        const dateInput = await waitForAnyElement(
          [
            "xpath://form[@id='frmEntriData']//input[@name='tanggalbaprbt']",
            "css:#frmEntriData input[name='tanggalbaprbt']",
            "css:#tanggalbaprbt"
          ],
          timeoutMs,
          { description: "Input tanggalbaprbt (#frmEntriData)" }
        );

        const dateStr = getTodayFormatted();
        dateInput.scrollIntoView({ block: "center", behavior: "instant" });
        flashHighlight(dateInput);
        setNativeInputValue(dateInput, dateStr);

        const mainRes = await chrome.runtime.sendMessage({
          type: "MAIN_WORLD_ACTION",
          action: "SET_DATEPICKER",
          payload: { dateStr }
        });

        if (!mainRes?.ok && dateInput.value !== dateStr) {
          setNativeInputValue(dateInput, dateStr);
        }

        dateInput.dispatchEvent(new Event("blur", { bubbles: true }));
        executedStepsInPage.add(6);
        await markStepDoneAndAdvance(6, `Tanggal BA PRBT diisi: ${dateStr}`, 7);
        await sleep(delayMs);
        break;
      }

      case 7: {
        const targetJenis = (config.jenisBA || "Bidang Terdampak").trim();
        const select2Container = await waitForAnyElement(
          [
            "xpath://span[@id='select2-ComboJenisBA-container']",
            "css:#select2-ComboJenisBA-container"
          ],
          timeoutMs,
          { description: "Dropdown Select2 ComboJenisBA" }
        );

        const selectionTrigger =
          select2Container.closest(".select2-selection") || select2Container;

        let selectedOk = false;

        try {
          dispatchMouseSequence(selectionTrigger);
          const started = Date.now();
          let matchedOption = null;
          const targetLower = targetJenis.toLowerCase();

          while (Date.now() - started < 2500) {
            const options = Array.from(
              document.querySelectorAll(
                ".select2-container--open .select2-results__option, ul.select2-results__options li.select2-results__option"
              )
            ).filter((opt) => isElementVisible(opt) && !opt.classList.contains("loading-results"));

            matchedOption =
              options.find((o) => o.textContent.trim().toLowerCase() === targetLower) ||
              options.find((o) => o.textContent.trim().toLowerCase().includes(targetLower));

            if (matchedOption) break;
            await sleep(100);
          }

          if (matchedOption) {
            dispatchMouseSequence(matchedOption);
            await sleep(150);
            const currentText = (select2Container.textContent || "").trim().toLowerCase();
            if (currentText.includes(targetLower)) {
              selectedOk = true;
            }
          }
        } catch (_) {}

        if (!selectedOk) {
          const mainRes = await chrome.runtime.sendMessage({
            type: "MAIN_WORLD_ACTION",
            action: "SET_SELECT2",
            payload: { targetText: targetJenis }
          });
          if (!mainRes?.ok) {
            throw new Error(mainRes?.error || `Gagal memilih Jenis BA: ${targetJenis}`);
          }
        }

        flashHighlight(select2Container);
        executedStepsInPage.add(7);
        await markStepDoneAndAdvance(7, `Jenis BA dipilih: ${targetJenis}`, 8);
        await sleep(delayMs);
        break;
      }

      case 8: {
        const saveBtn = await waitForAnyElement(
          [
            "xpath://form[@id='frmEntriData']//button[normalize-space(.)='Simpan']",
            "css:#BtnSimpan",
            "xpath://form[@id='frmEntriData']//button[contains(normalize-space(.), 'Simpan')]"
          ],
          timeoutMs,
          { description: "Tombol Simpan (#frmEntriData)" }
        );

        // Tandai langkah 8 selesai SEBELUM klik agar tidak pernah klik Simpan dua kali jika halaman reload
        executedStepsInPage.add(8);
        await markStepDoneAndAdvance(8, "Menyimpan data berkas...", 9);
        clickElement(saveBtn);

        await sleep(Math.max(delayMs, 800));
        const modalCheckEnd = Date.now() + 5000;
        while (Date.now() < modalCheckEnd) {
          if (abortRequested) throw new Error("Otomatisasi dihentikan oleh pengguna.");
          const frm = document.getElementById("frmEntriData");
          if (!frm || !isElementVisible(frm)) break;
          await sleep(150);
        }
        break;
      }

      case 9: {
        const row = Math.max(1, Number(config.dokumenRow) || 1);
        await waitForDataTableReady("myTableDokumen", row, timeoutMs);

        let targetEl = querySelectorCandidates(
          [
            `xpath://*[@id="myTableDokumen"]/tbody/tr[${row}]/td[7]/e`,
            `xpath://*[@id="myTableDokumen"]/tbody/tr[${row}]/td[7]//*[self::e or self::i or self::a or self::button or self::span]`,
            `xpath://*[@id="myTableDokumen"]/tbody/tr[${row}]/td[7]`
          ],
          { requireVisible: true }
        );

        if (!targetEl) {
          const rowEl = evalXPath(`//*[@id="myTableDokumen"]/tbody/tr[${row}]`)[0];
          if (rowEl) {
            const emptyCells = Array.from(rowEl.querySelectorAll("td")).filter(
              (td) => td.textContent.trim() === "" && isElementVisible(td)
            );
            const cell = emptyCells[emptyCells.length - 1];
            targetEl = cell?.querySelector("e, i, a, button, span") || cell || null;
          }
        }

        if (!targetEl) {
          throw new Error("Sel aksi pada tabel #myTableDokumen tidak ditemukan.");
        }

        // Finalisasi state SEBELUM klik langkah terakhir agar navigasi/reload setelah klik tidak mengulang run
        executedStepsInPage.add(9);
        const { runState: cur } = await chrome.storage.local.get("runState");
        await updateRunState({
          active: false,
          currentStep: 9,
          status: "completed",
          stepStatuses: { ...(cur?.stepStatuses || {}), 9: "done" },
          message: "Otomatisasi selesai (1 berkas dibuat)."
        });
        clickElement(targetEl);
        return "completed";
      }

      default:
        throw new Error(`Langkah tidak valid: ${step}`);
    }

    return "next";
  }

  async function runSequenceFrom(startStep, config, runId = null) {
    if (isRunningLoop) return;
    isRunningLoop = true;
    abortRequested = false;
    currentRunId = runId;
    executedStepsInPage.clear();

    try {
      for (let step = startStep; step <= 9; step++) {
        if (abortRequested) {
          await updateRunState({
            active: false,
            status: "stopped",
            message: "Otomatisasi dihentikan oleh pengguna."
          });
          return;
        }

        const outcome = await runStep(step, config);
        if (outcome === "navigating" || outcome === "completed" || outcome === "stopped") {
          return;
        }
      }

      await updateRunState({
        active: false,
        currentStep: 9,
        status: "completed",
        message: "Otomatisasi selesai (1 berkas dibuat)."
      });
    } catch (err) {
      const { runState } = await chrome.storage.local.get("runState");
      const failedStep = runState?.currentStep || startStep;
      const stepStatuses = { ...(runState?.stepStatuses || {}), [failedStep]: "error" };
      await updateRunState({
        active: false,
        status: "error",
        error: err?.message || String(err),
        stepStatuses,
        message: `Gagal di langkah ${failedStep}: ${err?.message || String(err)}`
      });
    } finally {
      isRunningLoop = false;
    }
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    (async () => {
      if (msg.type === "PING") {
        sendResponse({ ok: true });
        return;
      }

      if (msg.type === "READ_FRM_DATA_BERKAS") {
        const data = readFrmDataBerkasFields();
        if (!data) {
          sendResponse({
            ok: false,
            error: "Form #frmDataBerkas tidak ditemukan di halaman saat ini."
          });
          return;
        }
        await chrome.storage.local.set({
          lastFrmData: {
            ...data,
            capturedAt: new Date().toISOString()
          }
        });
        sendResponse({ ok: true, ...data });
        return;
      }

      if (msg.type === "START_FROM_STEP") {
        if (isRunningLoop) {
          sendResponse({ ok: false, message: "Otomatisasi sudah berjalan." });
          return;
        }
        sendResponse({ ok: true });
        runSequenceFrom(msg.step || 2, msg.config || {}, msg.runId || null);
        return;
      }

      if (msg.type === "STOP_AUTOMATION") {
        abortRequested = true;
        sendResponse({ ok: true });
        return;
      }

      sendResponse({ ok: false, error: "Perintah tidak dikenali." });
    })();

    return true;
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes.runState?.newValue) {
      const next = changes.runState.newValue;
      if (!next.active) {
        abortRequested = true;
      }
    }
  });

  // Lanjutkan otomatisasi hanya jika memang ada sesi aktif yang belum selesai setelah navigasi antar-halaman
  (async () => {
    try {
      const res = await chrome.runtime.sendMessage({ type: "CHECK_RESUME" });
      if (res?.resume && !isRunningLoop) {
        runSequenceFrom(res.step || 2, res.config || {}, res.runId || null);
      }
    } catch (_) {}
  })();
})();
