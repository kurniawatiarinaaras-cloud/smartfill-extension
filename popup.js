// =============================================
// === Tab Navigation & Sub-Tab Non-PNBP ===
// =============================================
function getTabActiveClass(targetPanel) {
  if (targetPanel === 'panel-nonpnbp') return 'active-orange';
  return 'active';
}

function activateMainTab(targetPanel) {
  const elTarget = document.getElementById(targetPanel);
  if (!elTarget) return;

  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.classList.remove('active', 'active-orange', 'active-green');
    if (b.getAttribute('data-tab') === targetPanel) {
      b.classList.add(getTabActiveClass(targetPanel));
    }
  });
  document.querySelectorAll('.tab-panel').forEach((p) => {
    p.classList.remove('active');
  });
  elTarget.classList.add('active');
}

function activateNonpnbpSubTab(targetSub) {
  const safeSub = (targetSub === 'panel-k4') ? 'panel-k4' : 'sub-nonpnbp';
  const elTarget = document.getElementById(safeSub);
  if (!elTarget) return;

  document.querySelectorAll('.subtab-btn').forEach((b) => {
    b.classList.remove('active-orange', 'active-green', 'active-sky');
    if (b.getAttribute('data-subtab') === safeSub) {
      b.classList.add(safeSub === 'panel-k4' ? 'active-green' : 'active-orange');
    }
  });
  document.querySelectorAll('.subtab-panel').forEach((p) => {
    p.classList.remove('active');
  });
  elTarget.classList.add('active');
}

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetPanel = btn.getAttribute('data-tab');
    activateMainTab(targetPanel);
    chrome.storage.local.set({ activeTab: targetPanel });
  });
});

document.querySelectorAll('.subtab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetSub = btn.getAttribute('data-subtab');
    activateNonpnbpSubTab(targetSub);
    chrome.storage.local.set({ activeNonpnbpSubTab: targetSub });
  });
});

// =============================================
// === Data Desa / Kelurahan (Fallback Bawaan) ===
// =============================================
const DEFAULT_DESA_DATA = [
  { kode: '2011207', nama: 'AMPLAS' },
  { kode: '2011204', nama: 'BANGUN MULIA' },
  { kode: '2011201', nama: 'HARJOSARI I' },
  { kode: '2011202', nama: 'HARJOSARI II' },
  { kode: '2011205', nama: 'SITIREJO II' },
  { kode: '2011206', nama: 'SITIREJO III' },
  { kode: '2011203', nama: 'TIMBANG DELI' },
  { kode: '2011410', nama: 'KOTAMATSUM I' },
  { kode: '2011411', nama: 'KOTAMATSUM II' },
  { kode: '2011412', nama: 'KOTAMATSUM IV' },
  { kode: '2011405', nama: 'PANDAU HULU II' },
  { kode: '2011404', nama: 'PASAR MERAH TIMUR' },
  { kode: '2011408', nama: 'SEI RENGAS II' },
  { kode: '2011409', nama: 'SEI RENGAS PERMATA' },
  { kode: '2011406', nama: 'SUKARAMAI I' },
  { kode: '2011407', nama: 'SUKARAMAI II' },
  { kode: '2011401', nama: 'TEGAL SARI I' },
  { kode: '2011402', nama: 'TEGAL SARI II' },
  { kode: '2011403', nama: 'TEGAL SARI III' },
  { kode: '2010102', nama: 'GLUGUR KOTA' },
  { kode: '2010103', nama: 'KESAWAN' },
  { kode: '2010106', nama: 'KARANG BEROMBAK' },
  { kode: '2010101', nama: 'PULO BRAYAN KOTA' },
  { kode: '2010104', nama: 'SILALAS' },
  { kode: '2010105', nama: 'SEI AGUL' },
  { kode: '2010903', nama: 'BABURA' },
  { kode: '2010902', nama: 'DARAT' },
  { kode: '2010904', nama: 'MERDEKA' },
  { kode: '2010905', nama: 'PADANG BULAN' },
  { kode: '2010901', nama: 'PETISAH HULU' },
  { kode: '2010906', nama: 'TITI RANTE' },
  { kode: '2010406', nama: 'BINJAI' },
  { kode: '2010401', nama: 'DENAI' },
  { kode: '2010402', nama: 'MEDAN TENGGARA' },
  { kode: '2010403', nama: 'TEGAL SARI MANDALA I' },
  { kode: '2010404', nama: 'TEGAL SARI MANDALA II' },
  { kode: '2010405', nama: 'TEGAL SARI MANDALA III' },
  { kode: '2011704', nama: 'KOTA BANGUN' },
  { kode: '2011703', nama: 'MABAR' },
  { kode: '2011706', nama: 'MABAR HILIR' },
  { kode: '2011701', nama: 'TANJUNG MULIA' },
  { kode: '2011702', nama: 'TANJUNG MULIA HILIR' },
  { kode: '2011705', nama: 'TITI PAPAN' },
  { kode: '2010505', nama: 'CINTA DAMAI' },
  { kode: '2010506', nama: 'DWIKORA' },
  { kode: '2010502', nama: 'HELVETIA' },
  { kode: '2010503', nama: 'HELVETIA TENGAH' },
  { kode: '2010504', nama: 'HELVETIA TIMUR' },
  { kode: '2010507', nama: 'SEI SIKAMBING C II' },
  { kode: '2010501', nama: 'TANJUNG GUSTA' },
  { kode: '2011303', nama: 'GEDUNG JOHOR' },
  { kode: '2011305', nama: 'KEDAI DURIAN' },
  { kode: '2011302', nama: 'KWALA BEKALA' },
  { kode: '2011301', nama: 'PANGKALAN MASYHUR' },
  { kode: '2011306', nama: 'SUKAMAJU' },
  { kode: '2011304', nama: 'TITI KUNING' },
  { kode: '2011504', nama: 'KOTAMATSUM III' },
  { kode: '2011503', nama: 'MESJID' },
  { kode: '2011512', nama: 'PANDAU HULU I' },
  { kode: '2011501', nama: 'PASAR BARU' },
  { kode: '2011506', nama: 'PASAR MERAH BARAT' },
  { kode: '2011502', nama: 'PUSAT PASAR' },
  { kode: '2011505', nama: 'SEI RENGAS I' },
  { kode: '2011511', nama: 'SITIREJO I' },
  { kode: '2011509', nama: 'SUDIREJO I' },
  { kode: '2011510', nama: 'SUDIREJO II' },
  { kode: '2011507', nama: 'TELADAN BARAT' },
  { kode: '2011508', nama: 'TELADAN TIMUR' },
  { kode: '2011905', nama: 'BELAWAN I' },
  { kode: '2011906', nama: 'BELAWAN II' },
  { kode: '2011908', nama: 'BELAWAN III' },
  { kode: '2011907', nama: 'BAGAN DELI' },
  { kode: '2011901', nama: 'BELAWAN BAHAGIA' },
  { kode: '2011902', nama: 'BELAWAN BAHARI' },
  { kode: '2011903', nama: 'BELAWAN SICANANG' },
  { kode: '2011802', nama: 'BESAR' },
  { kode: '2011801', nama: 'MARTUBUNG' },
  { kode: '2011806', nama: 'NELAYAN INDAH' },
  { kode: '2011804', nama: 'PEKAN LABUHAN' },
  { kode: '2011803', nama: 'SEI MATI' },
  { kode: '2011805', nama: 'TANGKAHAN' },
  { kode: '2010801', nama: 'AUR' },
  { kode: '2010802', nama: 'HAMDAN' },
  { kode: '2010803', nama: 'JATI' },
  { kode: '2010806', nama: 'KAMPUNG BARU' },
  { kode: '2010804', nama: 'SUKARAJA' },
  { kode: '2010805', nama: 'SEI MATI' },
  { kode: '2012104', nama: 'LABUHAN DELI' },
  { kode: '2012105', nama: 'PAYA PASIR' },
  { kode: '2012103', nama: 'RENGAS PULAU' },
  { kode: '2012102', nama: 'TERJUN' },
  { kode: '2012101', nama: 'TANAH ENAM RATUS' },
  { kode: '2012009', nama: 'PAHLAWAN' },
  { kode: '2012008', nama: 'PANDAU HILIR' },
  { kode: '2012006', nama: 'SEI KERAH HILIR I' },
  { kode: '2012005', nama: 'SEI KERAH HILIR II' },
  { kode: '2012007', nama: 'SEI KERAH HULU' },
  { kode: '2012002', nama: 'SIDORAME BARAT I' },
  { kode: '2012003', nama: 'SIDORAME BARAT II' },
  { kode: '2012004', nama: 'SIDORAME TIMUR' },
  { kode: '2012001', nama: 'TEGAL REJO' },
  { kode: '2010206', nama: 'PETISAH TENGAH' },
  { kode: '2010205', nama: 'SEKIP' },
  { kode: '2010201', nama: 'SEI PUTIH BARAT' },
  { kode: '2010202', nama: 'SEI PUTIH TENGAH' },
  { kode: '2010203', nama: 'SEI PUTIH TIMUR I' },
  { kode: '2010204', nama: 'SEI PUTIH TIMUR II' },
  { kode: '2010207', nama: 'SEI SIKAMBING D' },
  { kode: '2010702', nama: 'ANGGRUNG' },
  { kode: '2010701', nama: 'MADRAS HULU' },
  { kode: '2010703', nama: 'POLONIA' },
  { kode: '2010704', nama: 'SUKADAMAI' },
  { kode: '2011001', nama: 'ASAM KUMBANG' },
  { kode: '2011005', nama: 'BERINGIN' },
  { kode: '2011003', nama: 'PADANG BULAN SELAYANG I' },
  { kode: '2011004', nama: 'PADANG BULAN SELAYANG II' },
  { kode: '2011006', nama: 'SEMPAKATA' },
  { kode: '2011002', nama: 'TANJUNG SARI' },
  { kode: '2010605', nama: 'BABURA SUNGGAL' },
  { kode: '2010601', nama: 'LALANG' },
  { kode: '2010603', nama: 'SUNGGAL' },
  { kode: '2010602', nama: 'SEI SIKAMBING B' },
  { kode: '2010606', nama: 'SIMPANG TANJUNG' },
  { kode: '2010604', nama: 'TANJUNG REJO' },
  { kode: '2010305', nama: 'BANTAN' },
  { kode: '2010306', nama: 'BANDAR SELAMAT' },
  { kode: '2010304', nama: 'BANTAN TIMUR' },
  { kode: '2010301', nama: 'INDRA KASIH' },
  { kode: '2010303', nama: 'SIDOREJO' },
  { kode: '2010302', nama: 'SIDOREJO HILIR' },
  { kode: '2010307', nama: 'TEMBUNG' },
  { kode: '2011606', nama: 'DURIAN' },
  { kode: '2011607', nama: 'GAHARU' },
  { kode: '2011609', nama: 'GANG BUNTU' },
  { kode: '2011604', nama: 'GLUGUR DARAT I' },
  { kode: '2011605', nama: 'GLUGUR DARAT II' },
  { kode: '2011610', nama: 'PERINTIS' },
  { kode: '2011601', nama: 'PULO BRAYAN BENGKEL' },
  { kode: '2011611', nama: 'PULO BRAYAN BENGKEL BARU' },
  { kode: '2011602', nama: 'PULO BRAYAN DARAT I' },
  { kode: '2011603', nama: 'PULO BRAYAN DARAT II' },
  { kode: '2011608', nama: 'SIDODADI' },
  { kode: '2011101', nama: 'BARU LADANG BAMBU' },
  { kode: '2011103', nama: 'KEMENANGAN TANI' },
  { kode: '2011102', nama: 'LAU CIH' },
  { kode: '2011108', nama: 'MANGGA' },
  { kode: '2011106', nama: 'NAMO GAJAH' },
  { kode: '2011104', nama: 'SIDOMULYO' },
  { kode: '2011109', nama: 'SIMALINGKAR B' },
];

// Normalisasi kode (pad leading zero ke 8 digit), deduplikasi, dan urutkan abjad
function normalizeDesaList(list) {
  const seen = new Set();
  const result = [];
  for (const item of list) {
    if (!item || !item.kode || !item.nama) continue;
    let kode = String(item.kode).trim().replace(/^'+/, '');
    if (/^\d+$/.test(kode)) {
      kode = kode.padStart(8, '0');
    }
    const nama = String(item.nama).trim();
    if (!kode || !nama) continue;
    const key = `${kode}|${nama.toUpperCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ kode, nama });
  }
  result.sort((a, b) => a.nama.localeCompare(b.nama));
  return result;
}

const NORMALIZED_DEFAULT_DESA = normalizeDesaList(DEFAULT_DESA_DATA);
let DESA_DATA = NORMALIZED_DEFAULT_DESA.map(d => ({ ...d }));

// =============================================
// === Sinkronisasi Google Sheets + Cache ===
// =============================================
const DEFAULT_SHEETS_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTiPuhvI1AeMBURnwHTp47RVPaZkI5TacI5r55vI647o-v8vGP-VqTJGccybHE7GeWoDs1LB3jN_VWK/pubhtml';

function toGoogleSheetsPubHtmlUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.hostname.includes('docs.google.com') && /\/pub(html)?$/i.test(parsed.pathname)) {
      parsed.pathname = parsed.pathname.replace(/\/pub$/i, '/pubhtml');
      parsed.searchParams.delete('output');
      parsed.searchParams.delete('gid');
      parsed.searchParams.delete('single');
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function toGoogleSheetsCsvUrl(rawUrl, gid = null) {
  const trimmed = rawUrl.trim();
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('URL tidak valid. Pastikan diawali https://');
  }
  if (!/^https?:$/.test(parsed.protocol)) {
    throw new Error('URL harus menggunakan http:// atau https://');
  }

  // Jika sudah link Publish to Web (/pub atau /pubhtml)
  if (parsed.hostname.includes('docs.google.com') && /\/pub(html)?$/i.test(parsed.pathname)) {
    parsed.pathname = parsed.pathname.replace(/\/pubhtml$/i, '/pub');
    parsed.searchParams.set('output', 'csv');
    if (gid !== null && gid !== '') {
      parsed.searchParams.set('gid', String(gid));
      parsed.searchParams.set('single', 'true');
    }
    return parsed.toString();
  }

  // Jika link Google Sheets standar (/spreadsheets/d/<ID>/edit...)
  const match = parsed.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (parsed.hostname.includes('docs.google.com') && match && match[1] !== 'e') {
    const sheetId = match[1];
    let targetGid = gid || parsed.searchParams.get('gid');
    if (!targetGid && parsed.hash) {
      const gidMatch = parsed.hash.match(/gid=(\d+)/);
      if (gidMatch) targetGid = gidMatch[1];
    }
    const exportUrl = new URL(`https://docs.google.com/spreadsheets/d/${sheetId}/export`);
    exportUrl.searchParams.set('format', 'csv');
    if (targetGid) exportUrl.searchParams.set('gid', String(targetGid));
    return exportUrl.toString();
  }

  return trimmed;
}

function parseSheetsFromPubHtml(html) {
  const regex = /items\.push\(\{name:\s*"((?:[^"\\]|\\.)*)"\s*,\s*pageUrl:\s*"[^"]*"\s*,\s*gid:\s*"([^"]+)"/g;
  const seen = new Set();
  const sheets = [];
  let match;
  while ((match = regex.exec(html)) !== null) {
    let rawName = match[1];
    try {
      rawName = JSON.parse(`"${rawName}"`);
    } catch {
      // biarkan apa adanya jika bukan literal JSON standar
    }
    const name = rawName.trim();
    const gid = match[2].trim();
    if (!name || !gid || name.startsWith('_') || seen.has(gid)) continue;
    seen.add(gid);
    sheets.push({ gid, name });
  }
  sheets.sort((a, b) => a.name.localeCompare(b.name, 'id'));
  return sheets;
}

function parseCsvLine(line, delimiter) {
  const cols = [];
  let cur = '';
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
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur.trim());
  return cols;
}

function parseDesaCsv(csvText) {
  const clean = csvText.replace(/^\uFEFF/, '').trim();
  if (!clean) {
    throw new Error('Spreadsheet kosong atau tidak berisi data.');
  }
  if (/^<!doctype|^<html/i.test(clean)) {
    throw new Error('Sheet tidak dapat diakses (login Google). Pastikan sudah di-"Publish to web (CSV)" atau "Anyone with the link (Viewer)".');
  }

  const lines = clean.split(/\r?\n/).filter(l => l.trim() !== '');
  if (lines.length === 0) {
    throw new Error('Tidak ada baris data pada CSV.');
  }

  const delimiter = (!lines[0].includes(',') && lines[0].includes(';')) ? ';' : ',';
  const rows = lines.map(l => parseCsvLine(l, delimiter)).filter(r => r.length >= 2);
  if (rows.length === 0) {
    throw new Error('Format CSV harus memiliki minimal 2 kolom (kode dan nama).');
  }

  let startIdx = 0;
  let kodeCol = 0;
  let namaCol = 1;

  const headersLower = rows[0].map(h => h.toLowerCase());
  const looksLikeHeader = headersLower.some(h =>
    /kode|code|wilayah|nama|desa|kelurahan/.test(h)
  );

  if (looksLikeHeader) {
    // Cari kolom kode terlebih dahulu (prioritaskan kata 'kode'/'code' agar tidak tertukar dengan 'Nama Wilayah')
    let kIdx = headersLower.findIndex(h => /\b(kode|code)\b|kode|code/.test(h));
    if (kIdx === -1) {
      kIdx = headersLower.findIndex(h => /wilayah|id/.test(h) && !/nama|desa|kelurahan/.test(h));
    }
    const nIdx = headersLower.findIndex((h, idx) => idx !== kIdx && /nama|desa|kelurahan|wilayah/.test(h));

    if (kIdx !== -1 && nIdx !== -1) {
      kodeCol = kIdx;
      namaCol = nIdx;
    }
    startIdx = 1;
  } else if (rows[0].length >= 3 && !/\d{5,}/.test(rows[0][0]) && /\d{5,}/.test(rows[0][1])) {
    // Format tanpa header: No, Kode Wilayah, Nama Wilayah
    kodeCol = 1;
    namaCol = 2;
  } else if (!/\d{5,}/.test(rows[0][0]) && /\d{5,}/.test(rows[0][1])) {
    // Auto-deteksi jika kolom 0 adalah nama dan kolom 1 adalah kode
    kodeCol = 1;
    namaCol = 0;
  }

  const extracted = [];
  for (let i = startIdx; i < rows.length; i++) {
    const rawKode = (rows[i][kodeCol] || '').trim().replace(/^'+/, '');
    const rawNama = (rows[i][namaCol] || '').trim();
    if (!rawKode || !rawNama || !/\d{4,}/.test(rawKode)) continue;
    extracted.push({ kode: rawKode, nama: rawNama });
  }

  const normalized = normalizeDesaList(extracted);
  if (normalized.length === 0) {
    throw new Error('Tidak ada data desa valid ditemukan. Pastikan ada kolom kode (angka) dan nama desa.');
  }
  return normalized;
}

// =============================================
// === Autocomplete Desa ===
// =============================================
function createDesaAutocomplete(opts) {
  // opts: { searchId, dropdownId, clearBtnId, hiddenInputId, previewId, accentColor }
  const elSearch   = document.getElementById(opts.searchId);
  const elDropdown = document.getElementById(opts.dropdownId);
  const elClear    = document.getElementById(opts.clearBtnId);
  const elHidden   = document.getElementById(opts.hiddenInputId);
  const elPreview  = document.getElementById(opts.previewId);

  let selectedKode = '';
  let activeIdx    = -1;
  let filtered     = [];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function highlight(text, query) {
    if (!query) return escapeHtml(text);
    const idx = text.toUpperCase().indexOf(query.toUpperCase());
    if (idx === -1) return escapeHtml(text);
    return escapeHtml(text.slice(0, idx)) +
      '<mark>' + escapeHtml(text.slice(idx, idx + query.length)) + '</mark>' +
      escapeHtml(text.slice(idx + query.length));
  }

  function renderDropdown(query) {
    const q = query.toUpperCase();
    filtered = q
      ? DESA_DATA.filter(d => d.nama.toUpperCase().includes(q) || d.kode.includes(q))
      : DESA_DATA.slice(0, 200); // tampilkan hingga 200 teratas jika kosong

    elDropdown.innerHTML = '';
    activeIdx = -1;

    if (filtered.length === 0) {
      elDropdown.innerHTML = '<div class="desa-empty">Desa tidak ditemukan</div>';
      elDropdown.classList.add('open');
      return;
    }

    filtered.forEach((d, i) => {
      const div = document.createElement('div');
      div.className = 'desa-option';
      div.innerHTML = `
        <span class="opt-name">${highlight(d.nama, query)}</span>
        <span class="opt-kode">${escapeHtml(d.kode)}</span>
      `;
      div.addEventListener('mousedown', (e) => {
        e.preventDefault();
        selectDesa(d);
      });
      elDropdown.appendChild(div);
    });

    if (!q && DESA_DATA.length > 200) {
      const hint = document.createElement('div');
      hint.className = 'desa-empty';
      hint.style.padding = '6px 10px';
      hint.style.fontSize = '10.5px';
      hint.textContent = `Menampilkan 200 dari ${DESA_DATA.length} wilayah — ketik untuk mencari`;
      elDropdown.appendChild(hint);
    }

    elDropdown.classList.add('open');
  }

  function selectDesa(d) {
    selectedKode = d.kode;
    elSearch.value = d.nama;
    elHidden.value = d.kode;
    if (elPreview) elPreview.textContent = `Kode: ${d.kode}`;
    elClear.style.display = 'block';
    elDropdown.classList.remove('open');
    activeIdx = -1;
    saveInputFields();
  }

  function clearSelection() {
    selectedKode = '';
    elSearch.value = '';
    elHidden.value = '';
    if (elPreview) elPreview.textContent = '';
    elClear.style.display = 'none';
    elDropdown.classList.remove('open');
    saveInputFields();
    elSearch.focus();
  }

  elSearch.addEventListener('focus', () => {
    renderDropdown(elSearch.value.trim());
  });

  elSearch.addEventListener('input', () => {
    selectedKode = '';
    elHidden.value = '';
    if (elPreview) elPreview.textContent = '';
    elClear.style.display = elSearch.value ? 'block' : 'none';
    renderDropdown(elSearch.value.trim());
  });

  elSearch.addEventListener('keydown', (e) => {
    const items = elDropdown.querySelectorAll('.desa-option');
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIdx = Math.min(activeIdx + 1, items.length - 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIdx = Math.max(activeIdx - 1, 0);
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault();
      if (filtered[activeIdx]) selectDesa(filtered[activeIdx]);
      return;
    } else if (e.key === 'Escape') {
      elDropdown.classList.remove('open');
      return;
    }
    items.forEach((el, i) => el.classList.toggle('selected', i === activeIdx));
    if (items[activeIdx]) items[activeIdx].scrollIntoView({ block: 'nearest' });
  });

  elSearch.addEventListener('blur', () => {
    setTimeout(() => elDropdown.classList.remove('open'), 150);
  });

  elClear.addEventListener('click', clearSelection);

  // Ekspor getter kode & kontrol eksternal (untuk validasi & ganti sheet)
  return {
    getKode: () => elHidden.value,
    setFromStorage: (nama, kode) => {
      if (!nama || !kode) return;
      elSearch.value = nama;
      elHidden.value = kode;
      selectedKode = kode;
      if (elPreview) elPreview.textContent = `Kode: ${kode}`;
      elClear.style.display = 'block';
    },
    clearSilent: () => {
      selectedKode = '';
      elSearch.value = '';
      elHidden.value = '';
      if (elPreview) elPreview.textContent = '';
      elClear.style.display = 'none';
      elDropdown.classList.remove('open');
      activeIdx = -1;
    },
    refreshIfOpen: () => {
      if (elDropdown.classList.contains('open')) {
        renderDropdown(elSearch.value.trim());
      }
    }
  };
}

// =============================================
// === Switch Mode Kode Wilayah ===
// =============================================
function createKodeSwitch(opts) {
  // opts: { toggleId, badgeId, manualDivId, autoDivId, manualInputId, autocomplete }
  const elToggle    = document.getElementById(opts.toggleId);
  const elBadge     = document.getElementById(opts.badgeId);
  const elManualDiv = document.getElementById(opts.manualDivId);
  const elAutoDiv   = document.getElementById(opts.autoDivId);
  const storageKey  = 'kodeMode_' + opts.toggleId;

  function applyMode(isAuto, save = true) {
    if (isAuto) {
      elManualDiv.style.display = 'none';
      elAutoDiv.style.display = 'block';
      elBadge.textContent = 'Otomatis';
      elBadge.className = 'mode-badge auto';
      elToggle.checked = true;
    } else {
      elManualDiv.style.display = 'block';
      elAutoDiv.style.display = 'none';
      elBadge.textContent = 'Manual';
      elBadge.className = 'mode-badge manual';
      elToggle.checked = false;
    }
    if (save) chrome.storage.local.set({ [storageKey]: isAuto });
  }

  elToggle.addEventListener('change', () => applyMode(elToggle.checked));

  // Muat mode tersimpan
  chrome.storage.local.get(storageKey, (r) => {
    applyMode(!!r[storageKey], false);
  });

  return { applyMode };
}

// Inisialisasi autocomplete & switch untuk ketiga panel
const desaPnbp = createDesaAutocomplete({
  searchId:      'desaSearchPnbp',
  dropdownId:    'desaDropdownPnbp',
  clearBtnId:    'desaClearPnbp',
  hiddenInputId: 'kodeWilayah',   // hidden input di mode auto
  previewId:     'kodePreviewPnbp'
});

const desaNonpnbp = createDesaAutocomplete({
  searchId:      'desaSearchNonpnbp',
  dropdownId:    'desaDropdownNonpnbp',
  clearBtnId:    'desaClearNonpnbp',
  hiddenInputId: 'kodeWilayahNonpnbp',
  previewId:     'kodePreviewNonpnbp'
});

const desaK4 = createDesaAutocomplete({
  searchId:      'desaSearchK4',
  dropdownId:    'desaDropdownK4',
  clearBtnId:    'desaClearK4',
  hiddenInputId: 'kodeWilayahK4Auto',
  previewId:     'kodePreviewK4'
});

createKodeSwitch({
  toggleId:    'toggleDesaPnbp',
  badgeId:     'modeBadgePnbp',
  manualDivId: 'modeManualPnbp',
  autoDivId:   'modeAutoPnbp'
});

createKodeSwitch({
  toggleId:    'toggleDesaNonpnbp',
  badgeId:     'modeBadgeNonpnbp',
  manualDivId: 'modeManualNonpnbp',
  autoDivId:   'modeAutoNonpnbp'
});

createKodeSwitch({
  toggleId:    'toggleDesaK4',
  badgeId:     'modeBadgeK4',
  manualDivId: 'modeManualK4',
  autoDivId:   'modeAutoK4'
});

// =============================================
// === Utilitas Umum ===
// =============================================
function normalizeNibInputText(raw, { trimEnd = false } = {}) {
  if (!raw) return '';
  let out = String(raw)
    .replace(/[a-zA-Z]+/g, '')   // huruf tetap diblokir tanpa memecah angka
    .replace(/[^0-9]+/g, ' ')    // semua pemisah (spasi berlebih, koma, -, tab, Enter, dll.) → 1 spasi
    .replace(/^ +/, '');         // hapus pemisah di awal teks
  if (trimEnd) out = out.replace(/ +$/, '');
  return out;
}

function parseNibInput(raw) {
  const normalized = normalizeNibInputText(raw, { trimEnd: true });
  return normalized ? normalized.split(' ') : [];
}

/**
 * Tandai error (merah) pada input manual Kode Wilayah jika terisi kurang dari 5 digit atau bukan angka.
 */
function updateKodeInputErrorState(kodeEl) {
  if (!kodeEl || kodeEl.type === 'hidden') return;
  const val = kodeEl.value.trim();
  const isInvalid = val !== '' && !/^\d{5,}$/.test(val);
  kodeEl.classList.toggle('error', isInvalid);
}

/**
 * Cek apakah token bisa dirapikan ke 5 digit (kurang dari 5 digit, atau kelebihan nol di depan antara 6–13 digit).
 */
function canAutoPadTo5(token, allow14 = true) {
  if (!token || /[^0-9]/.test(token)) return false;
  if (token.length > 0 && token.length < 5) return true;
  if (token.length > 5 && (!allow14 || token.length < 14)) {
    return /^0+$/.test(token.slice(0, token.length - 5));
  }
  return false;
}

/**
 * Rapikan satu token ke tepat 5 digit jika aman (tanpa memotong angka non-nol).
 */
function autoPadTokenTo5(token, allow14 = true) {
  if (!canAutoPadTo5(token, allow14)) return token;
  if (token.length < 5) return token.padStart(5, '0');
  return token.slice(token.length - 5);
}

/**
 * Validasi panjang spesifik token NIB:
 * - allow14=true (Non-PNBP): wajib tepat 5 digit (NIB) atau tepat 14 digit (NIBEL)
 * - allow14=false (PNBP): wajib tepat 5 digit
 */
function isValidNibTokenLength(token, allow14 = true) {
  if (!token || /[^0-9]/.test(token)) return false;
  if (token.length === 5) return true;
  return allow14 && token.length === 14;
}

/**
 * Ambil pelanggaran format/panjang token NIB secara spesifik.
 */
function getNibLengthIssues(nibs, { allow14 = true } = {}) {
  const maxLen = allow14 ? 14 : 5;
  return {
    hasNonDigit: nibs.some((n) => /[^0-9]/.test(n)),
    tooShort: nibs.filter((n) => n.length < 5),
    midInvalid: allow14 ? nibs.filter((n) => n.length > 5 && n.length < 14) : [],
    tooLong: nibs.filter((n) => n.length > maxLen),
    padable: nibs.filter((n) => canAutoPadTo5(n, allow14))
  };
}

/**
 * Hapus NIB/NIBEL duplikat pada textarea (mempertahankan urutan kemunculan pertama)
 * atau rapikan NIB ke 5 digit, lalu segarkan UI & storage.
 */
function applyNibTextareaTransform(textareaEl, transformTokensFn, afterUpdateFn) {
  if (!textareaEl) return;
  const nibs = parseNibInput(textareaEl.value);
  if (nibs.length === 0) return;
  const next = transformTokensFn(nibs);
  textareaEl.value = next.join(' ');
  if (typeof afterUpdateFn === 'function') afterUpdateFn();
  saveInputFields();
  textareaEl.focus();
}

/**
 * Ambil Set berisi NIB/NIBEL yang terdeteksi duplikat (muncul lebih dari 1 kali).
 */
function getDuplicateNibSet(nibs) {
  const counts = new Map();
  for (const n of nibs) {
    counts.set(n, (counts.get(n) || 0) + 1);
  }
  const dupes = new Set();
  for (const [token, count] of counts.entries()) {
    if (count > 1) dupes.add(token);
  }
  return dupes;
}

/**
 * Sinkronkan highlight backdrop pada textarea NIB agar token duplikat maupun
 * token di luar batas 5–14 digit langsung berwarna merah tepat di dalam kolom input.
 */
function createNibBackdropController(textareaEl, highlightsEl, { allow14 = true } = {}) {
  if (!textareaEl || !highlightsEl) return { render: () => {} };
  const editorEl = textareaEl.closest('.nib-editor');
  const backdropEl = highlightsEl.parentElement;

  function syncScroll() {
    if (!backdropEl) return;
    backdropEl.scrollTop = textareaEl.scrollTop;
    backdropEl.scrollLeft = textareaEl.scrollLeft;
  }

  function syncMetrics() {
    const scrollbarW = Math.max(0, textareaEl.offsetWidth - textareaEl.clientWidth - 2);
    highlightsEl.style.paddingRight = (8 + scrollbarW) + 'px';
  }

  function render() {
    const raw = textareaEl.value;
    if (editorEl) editorEl.classList.toggle('has-value', raw.length > 0);

    const nibs = parseNibInput(raw.trim());
    const dupes = getDuplicateNibSet(nibs);
    const frag = document.createDocumentFragment();
    const parts = raw.split(/([^\s,\n\r]+)/);

    for (const part of parts) {
      if (!part) continue;
      if (/^[\s,\n\r]+$/.test(part)) {
        frag.appendChild(document.createTextNode(part));
      } else {
        const isBad = dupes.has(part) || !isValidNibTokenLength(part, allow14);
        if (isBad) {
          const span = document.createElement('span');
          span.className = 'nib-tok-bad';
          span.textContent = part;
          frag.appendChild(span);
        } else {
          frag.appendChild(document.createTextNode(part));
        }
      }
    }

    if (raw.endsWith('\n')) {
      frag.appendChild(document.createTextNode('\u200b'));
    }

    highlightsEl.textContent = '';
    highlightsEl.appendChild(frag);
    syncMetrics();
    syncScroll();
  }

  textareaEl.addEventListener('scroll', syncScroll);
  textareaEl.addEventListener('focus', () => {
    if (editorEl) editorEl.classList.add('is-focused');
  });
  textareaEl.addEventListener('blur', () => {
    if (editorEl) editorEl.classList.remove('is-focused');
  });
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(() => {
      syncMetrics();
      syncScroll();
    }).observe(textareaEl);
  }

  return { render };
}

/**
 * Blokir input huruf dan rapikan pemisah berlebih (spasi banyak, koma berulang, -, tab, Enter)
 * menjadi 1 spasi antar NIB pada kolom NIB Bidang Terdampak.
 */
function attachNumericNibInputGuard(textareaEl, onBlurNormalize) {
  if (!textareaEl) return;

  textareaEl.addEventListener('beforeinput', (e) => {
    if (e.inputType === 'insertText' && typeof e.data === 'string' && /[^0-9\s,\-;\n\r\t|/]/.test(e.data)) {
      e.preventDefault();
    }
  });

  textareaEl.addEventListener('input', (e) => {
    const raw = textareaEl.value;
    const isPaste = !!(e && e.inputType === 'insertFromPaste');
    const cleaned = normalizeNibInputText(raw, { trimEnd: isPaste });
    if (cleaned !== raw) {
      const start = textareaEl.selectionStart || 0;
      const beforeCursor = normalizeNibInputText(raw.slice(0, start), { trimEnd: false });
      const nextPos = Math.min(beforeCursor.length, cleaned.length);
      textareaEl.value = cleaned;
      textareaEl.setSelectionRange(nextPos, nextPos);
    }
  });

  textareaEl.addEventListener('blur', () => {
    const raw = textareaEl.value;
    const trimmed = normalizeNibInputText(raw, { trimEnd: true });
    if (trimmed !== raw) {
      textareaEl.value = trimmed;
      if (typeof onBlurNormalize === 'function') onBlurNormalize();
    }
  });
}

const K4_HAK_PREFIX_MAP = {
  M: '1', HM: '1',
  U: '2', HGU: '2',
  B: '3', HGB: '3',
  P: '4', HP: '4'
};

/**
 * Mengonversi format singkat Nomor Hak K4:
 * - M.113 / M.00113 → 100113 (1 = Hak Milik)
 * - B.113 / B.00113 → 300113 (3 = HGB)
 * Nomor biasa (100113 atau 14 digit 02010802100113) dibiarkan apa adanya.
 */
function normalizeK4Token(token) {
  const t = token.trim();
  const match = t.match(/^(HM|HGB|HGU|HP|M|B|U|P)\.?(\d+)$/i);
  if (!match) return t;
  const jenisHak = K4_HAK_PREFIX_MAP[match[1].toUpperCase()];
  let numPart = match[2];
  if (numPart.length > 5 && /^0+$/.test(numPart.slice(0, numPart.length - 5))) {
    numPart = numPart.slice(numPart.length - 5);
  }
  return jenisHak + numPart.padStart(5, '0');
}

function parseK4RawTokens(raw) {
  if (!raw) return [];
  // Rapikan spasi setelah titik pada prefix huruf (mis. "M. 113" → "M.113")
  const normalizedSpace = raw.replace(/\b(HM|HGB|HGU|HP|M|B|U|P)\.\s+(\d+)/gi, '$1.$2');
  return normalizedSpace
    .split(/[\n,\s]+/)
    .map((t) => t.trim())
    .filter((t) => t !== '');
}

function parseK4Input(raw) {
  return parseK4RawTokens(raw).map(normalizeK4Token);
}

function setStatus(el, message, type = 'info') {
  el.textContent = message;
  el.className = 'status-msg ' + type;
}

function clearStatus(el) {
  el.textContent = '';
  el.className = 'status-msg';
}

function setLoading(btn, isLoading, label = 'Entry') {
  if (!btn) return;
  if (!btn.dataset.defaultHtml) {
    btn.dataset.defaultHtml = btn.innerHTML;
  }
  btn.disabled = isLoading;
  if (isLoading) {
    btn.innerHTML = '<span class="spinner"></span> Memproses...';
  } else if (btn.dataset.defaultHtml) {
    btn.innerHTML = btn.dataset.defaultHtml;
  } else {
    btn.textContent = label;
  }
}

function validateKodeAndNib(panelKey, elNib, elStatus) {
  let valid = true;

  let kodeWilayah = '';
  let elKodeText = null;

  if (panelKey === 'k4') {
    const elManual = document.getElementById('kodeWilayahK4');
    const elAuto = document.getElementById('kodeWilayahK4Auto');
    const isAuto = document.getElementById('toggleDesaK4')?.checked;
    elKodeText = elManual;
    kodeWilayah = isAuto ? (elAuto?.value.trim() || '') : (elManual?.value.trim() || '');
  } else {
    // Ambil kode wilayah dari mana saja: input[type=text] jika manual, hidden jika auto
    const allKodeEls = document.querySelectorAll(`#${panelKey === 'pnbp' ? 'kodeWilayah' : 'kodeWilayahNonpnbp'}`);
    allKodeEls.forEach(el => { if (el.value.trim()) kodeWilayah = el.value.trim(); });
    elKodeText = Array.from(allKodeEls).find(el => el.type !== 'hidden');
  }

  // Parse NIB/Nomor Hak lebih awal untuk cek apakah SEMUA entri sudah 14 digit
  const nibs = panelKey === 'k4' ? parseK4Input(elNib.value.trim()) : parseNibInput(elNib.value.trim());
  const allNib14 = (panelKey === 'nonpnbp' || panelKey === 'k4') && nibs.length > 0 && nibs.every(n => n.trim().length === 14);

  // Validasi kode wilayah — dilewati jika NonPNBP/K4 dan semua entri sudah 14 digit
  if (!allNib14) {
    if (!kodeWilayah) {
      if (elKodeText) elKodeText.classList.add('error');
      setStatus(elStatus, 'Kode wilayah harus diisi! Pilih desa atau ketik kode manual.', 'error');
      valid = false;
    } else if (!/^\d{5,}$/.test(kodeWilayah)) {
      if (elKodeText) elKodeText.classList.add('error');
      setStatus(elStatus, 'Kode wilayah harus berupa angka minimal 5 digit!', 'error');
      valid = false;
    } else {
      if (elKodeText) elKodeText.classList.remove('error');
    }
  } else {
    // Semua entri 14-digit → kode wilayah tidak wajib, hapus error style
    if (elKodeText) elKodeText.classList.remove('error');
  }

  if (nibs.length === 0) {
    elNib.classList.add('error');
    if (valid) setStatus(elStatus, panelKey === 'k4' ? 'Masukkan minimal 1 Nomor Hak!' : 'Masukkan minimal 1 NIB!', 'error');
    valid = false;
  } else if (panelKey === 'pnbp' || panelKey === 'nonpnbp') {
    const allow14 = panelKey === 'nonpnbp';
    const { hasNonDigit, tooShort, midInvalid, tooLong } = getNibLengthIssues(nibs, { allow14 });
    if (hasNonDigit) {
      elNib.classList.add('error');
      if (valid) setStatus(elStatus, 'Kolom NIB Bidang Terdampak hanya boleh diisi angka (tanpa huruf)!', 'error');
      valid = false;
    } else if (tooLong.length > 0) {
      elNib.classList.add('error');
      const msg = allow14
        ? `NIB/NIBEL maksimal 14 digit! Ada ${tooLong.length} data lebih dari 14 digit.`
        : `NIB Satgas-Fisik harus tepat 5 digit! Ada ${tooLong.length} data lebih dari 5 digit.`;
      if (valid) setStatus(elStatus, msg, 'error');
      valid = false;
    } else if (midInvalid.length > 0) {
      elNib.classList.add('error');
      if (valid) setStatus(elStatus, `Panjang NIB harus tepat 5 digit atau 14 digit (NIBEL)! Ada ${midInvalid.length} data ${midInvalid[0].length} digit.`, 'error');
      valid = false;
    } else if (tooShort.length > 0) {
      elNib.classList.add('error');
      if (valid) setStatus(elStatus, `NIB minimal 5 digit! Ada ${tooShort.length} data kurang dari 5 digit.`, 'error');
      valid = false;
    } else {
      elNib.classList.remove('error');
    }
  } else {
    elNib.classList.remove('error');
  }

  return valid ? { kodeWilayah, nibs } : null;
}

// =============================================
// === Log NIB System (dengan persistensi) ===
// =============================================
function createLogManager(panelKey, logSectionId, logListId, okId, errId, skipId, clearBtnId) {
  const elSection = document.getElementById(logSectionId);
  const elList = document.getElementById(logListId);
  const elOk = document.getElementById(okId);
  const elErr = document.getElementById(errId);
  const elSkip = document.getElementById(skipId);
  const elClearBtn = document.getElementById(clearBtnId);

  const STORAGE_KEY = 'nibLog_' + panelKey; // 'nibLog_pnbp' atau 'nibLog_nonpnbp'

  let countOk = 0;
  let countErr = 0;
  let countSkip = 0;
  let entries = []; // Array of {num, nib, status, message}
  let activeRunId = '';
  let storageGeneration = 0;

  function recomputeCounts() {
    countOk = entries.filter((e) => e.status === 'ok').length;
    countErr = entries.filter((e) => e.status === 'error').length;
    countSkip = entries.filter((e) => e.status === 'skip').length;
    updateCounts();
  }

  function updateCounts() {
    elOk.textContent = countOk;
    elErr.textContent = countErr;
    elSkip.textContent = countSkip;
  }

  function show() {
    elSection.classList.add('visible');
  }

  function startRun(runId) {
    activeRunId = runId || '';
    clear();
    show();
  }

  function isRunMatch(msgRunId) {
    if (!msgRunId) return true;
    if (!activeRunId) {
      activeRunId = msgRunId;
      return true;
    }
    return msgRunId === activeRunId;
  }

  // Simpan ke chrome.storage.local
  function saveToStorage() {
    const data = {};
    data[STORAGE_KEY] = {
      entries: entries,
      countOk: countOk,
      countErr: countErr,
      countSkip: countSkip
    };
    chrome.storage.local.set(data);
  }

  // Render satu entry ke DOM (tanpa simpan ulang)
  function renderEntry(num, nib, status, message) {
    let iconHtml = '';
    let cssClass = '';

    switch (status) {
      case 'ok':
        iconHtml = '✅';
        cssClass = 'log-ok';
        break;
      case 'error':
        iconHtml = '❌';
        cssClass = 'log-error';
        break;
      case 'skip':
        iconHtml = '⏭';
        cssClass = 'log-skip';
        break;
      case 'processing':
        iconHtml = '⏳';
        cssClass = 'log-processing';
        break;
    }

    const item = document.createElement('div');
    item.className = `log-item ${cssClass}`;
    item.setAttribute('data-num', String(num));
    item.setAttribute('data-nib', String(nib));

    const appendSpan = (cls, text) => {
      const span = document.createElement('span');
      span.className = cls;
      span.textContent = text;
      item.appendChild(span);
    };

    appendSpan('log-icon', iconHtml);
    appendSpan('log-num', String(num));
    appendSpan('log-nib', String(nib));
    appendSpan('log-msg', message || '');
    elList.appendChild(item);
  }

  // Muat data tersimpan dari chrome.storage.local
  function loadFromStorage() {
    const loadGen = storageGeneration;
    chrome.storage.local.get(STORAGE_KEY, (result) => {
      if (loadGen !== storageGeneration) return;
      const saved = result[STORAGE_KEY];
      if (!saved || !saved.entries || saved.entries.length === 0) return;

      entries = saved.entries;
      elList.textContent = '';

      // Render semua entry yang tersimpan
      entries.forEach((e) => {
        renderEntry(e.num, e.nib, e.status, e.message);
      });

      recomputeCounts();
      show();

      // Scroll ke bawah
      elList.scrollTop = elList.scrollHeight;
    });
  }

  function clear() {
    storageGeneration++;
    elList.textContent = '';
    countOk = 0;
    countErr = 0;
    countSkip = 0;
    entries = [];
    updateCounts();
    elSection.classList.remove('visible');

    // Hapus dari storage
    chrome.storage.local.remove(STORAGE_KEY);
  }

  function addEntry(num, nib, status, message, runId = '') {
    if (!isRunMatch(runId)) return false;
    show();

    // Hapus entry sebelumnya untuk nomor baris yang sama (cegah duplikat baris & hitung ganda)
    Array.from(elList.querySelectorAll('.log-item')).forEach((el) => {
      const sameNum = el.getAttribute('data-num') === String(num);
      const legacyProcSameNib = !el.getAttribute('data-num') &&
        el.classList.contains('log-processing') &&
        el.getAttribute('data-nib') === String(nib);
      if (sameNum || legacyProcSameNib) {
        el.remove();
      }
    });
    entries = entries.filter((e) => !(e.num === num || (e.nib === nib && e.status === 'processing')));

    entries.push({ num, nib, status, message });
    renderEntry(num, nib, status, message);
    recomputeCounts();
    saveToStorage();

    // Auto-scroll ke bawah
    elList.scrollTop = elList.scrollHeight;
    return true;
  }

  function finishRun(runId = '') {
    if (!isRunMatch(runId)) return false;
    // Bersihkan sisa placeholder "processing" jika ada yang tertinggal
    const hasProcessing = entries.some((e) => e.status === 'processing');
    if (hasProcessing) {
      Array.from(elList.querySelectorAll('.log-item.log-processing')).forEach((el) => el.remove());
      entries = entries.filter((e) => e.status !== 'processing');
    }
    recomputeCounts();
    saveToStorage();
    return true;
  }

  // Tombol hapus log
  elClearBtn.addEventListener('click', clear);

  // Muat data tersimpan saat popup dibuka
  loadFromStorage();

  return { show, clear, startRun, addEntry, finishRun };
}

// Buat log manager untuk masing-masing panel
const logPnbp = createLogManager(
  'pnbp',
  'logSectionPnbp', 'logListPnbp', 'logOkPnbp', 'logErrPnbp', 'logSkipPnbp', 'clearLogPnbp'
);
const logNonpnbp = createLogManager(
  'nonpnbp',
  'logSectionNonpnbp', 'logListNonpnbp', 'logOkNonpnbp', 'logErrNonpnbp', 'logSkipNonpnbp', 'clearLogNonpnbp'
);
const logK4 = createLogManager(
  'k4',
  'logSectionK4', 'logListK4', 'logOkK4', 'logErrK4', 'logSkipK4', 'clearLogK4'
);

const PANEL_TARGETS = {
  pnbp:    { log: logPnbp,    statusId: 'status',        btnId: 'startManualBtn',  itemLabel: 'NIB' },
  nonpnbp: { log: logNonpnbp, statusId: 'statusNonpnbp', btnId: 'startNonpnbpBtn', itemLabel: 'NIB' },
  k4:      { log: logK4,      statusId: 'statusK4',      btnId: 'startK4Btn',      itemLabel: 'No. Hak' }
};

// =============================================
// === Listener untuk menerima log dari content.js ===
// =============================================
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || (message.type !== 'nibLog' && message.type !== 'nibDone')) return;
  const target = PANEL_TARGETS[message.panel] || PANEL_TARGETS.nonpnbp;
  const elStatusDiv = document.getElementById(target.statusId);

  if (message.type === 'nibLog') {
    const accepted = target.log.addEntry(message.num, message.nib, message.status, message.message, message.runId);

    if (accepted && message.status === 'processing' && elStatusDiv) {
      setStatus(elStatusDiv, `⏳ Memproses ${target.itemLabel} ${message.num}/${message.total}...`, 'info');
    }
  } else if (message.type === 'nibDone' && elStatusDiv) {
    const accepted = target.log.finishRun(message.runId);
    if (!accepted) return;
    const elTargetBtn = document.getElementById(target.btnId);
    if (elTargetBtn) setLoading(elTargetBtn, false, '▶ Entry');
    setStatus(
      elStatusDiv,
      `✔ Selesai! ${message.totalOk} berhasil, ${message.totalErr} error, ${message.totalSkip} dilewati.`,
      message.totalErr > 0 ? 'error' : 'success'
    );
  }
});

let remoteControlState = { active: true, locked: false, disabledModules: [] };

function isModuleDisabledRemotely(moduleKey) {
  if (remoteControlState?.locked) return true;
  const disabled = Array.isArray(remoteControlState?.disabledModules) ? remoteControlState.disabledModules : [];
  return disabled.includes('all') || disabled.includes(moduleKey);
}

// =============================================
// === Eksekusi ke halaman ===
// =============================================
function executeOnPage(actionName, kodeWilayah, nibs, elStatusDiv, elBtn, btnLabel, logManager, skipKodeFor14 = false) {
  const moduleKey = actionName === 'start' ? 'pnbp' : (actionName === 'startK4' ? 'k4' : 'nonpnbp');
  if (isModuleDisabledRemotely(moduleKey)) {
    setStatus(
      elStatusDiv,
      remoteControlState?.lockReason || `Fitur ${moduleKey.toUpperCase()} sedang dinonaktifkan oleh admin.`,
      'error'
    );
    return;
  }

  let processedRows = nibs.map((nib) => {
    let columns = nib.split(',');
    const rawNib = columns[0].trim();
    // Jika skipKodeFor14=true dan NIB sudah 14 digit, tidak perlu tambah kode wilayah
    columns[0] = (skipKodeFor14 && rawNib.length === 14) ? rawNib : kodeWilayah + rawNib;
    return columns.join(',');
  });

  processedRows = [...new Set(processedRows)];
  const runId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  setStatus(elStatusDiv, `Memproses ${processedRows.length} NIB...`, 'info');
  setLoading(elBtn, true, btnLabel);

  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    if (!tabs || tabs.length === 0) {
      setStatus(elStatusDiv, 'Tidak ada tab aktif ditemukan!', 'error');
      setLoading(elBtn, false, btnLabel);
      return;
    }

    const tabId = tabs[0].id;

    chrome.scripting.executeScript(
      {
        target: { tabId: tabId },
        files: ['content.js'],
      },
      () => {
        if (chrome.runtime.lastError) {
          setStatus(
            elStatusDiv,
            `Gagal inject script: ${chrome.runtime.lastError.message}`,
            'error'
          );
          setLoading(elBtn, false, btnLabel);
          return;
        }

        setTimeout(() => {
          chrome.tabs.sendMessage(
            tabId,
            { action: actionName, data: processedRows, runId },
            (response) => {
              if (chrome.runtime.lastError) {
                setStatus(
                  elStatusDiv,
                  `Gagal mengirim data: ${chrome.runtime.lastError.message}. Pastikan Anda berada di halaman yang benar.`,
                  'error'
                );
                setLoading(elBtn, false, btnLabel);
                return;
              }
              if (response && response.status === 'busy') {
                setStatus(elStatusDiv, response.message || 'Proses entry sedang berjalan di halaman!', 'error');
                setLoading(elBtn, false, btnLabel);
                return;
              }
              // Reset riwayat hanya setelah content script menerima perintah baru (bukan busy)
              logManager.startRun(runId);
              setStatus(
                elStatusDiv,
                `✔ Perintah terkirim: ${processedRows.length} NIB sedang diproses...`,
                'success'
              );
              // Tombol tetap terkunci sampai pesan 'nibDone' diterima agar tidak terklik 2x
            }
          );
        }, 150);
      }
    );
  });
}

// =============================================
// === PANEL 1: Bidang Terdampak (PNBP) ===
// =============================================
// Gunakan querySelector untuk ambil input text yang visible (bukan hidden)
const elKodeWilayah = document.querySelector('#modeManualPnbp input[type="text"]');
const elManualNib = document.getElementById('manualNib');
const elStartBtn = document.getElementById('startManualBtn');
const elStatus = document.getElementById('status');
const elNibCount = document.getElementById('nibCount');
const elDedupeNibPnbp = document.getElementById('dedupeNibPnbp');
const elPadBarPnbp = document.getElementById('padBarPnbp');
const elPadInfoPnbp = document.getElementById('padInfoPnbp');
const elPad5NibPnbp = document.getElementById('pad5NibPnbp');
const pnbpBackdrop = createNibBackdropController(elManualNib, document.getElementById('nibHighlightsPnbp'), { allow14: false });

function updatePnbpUi() {
  if (!elManualNib) return;
  const nibs = parseNibInput(elManualNib.value.trim());
  if (elNibCount) elNibCount.textContent = nibs.length;
  const { hasNonDigit, tooShort, tooLong, padable } = getNibLengthIssues(nibs, { allow14: false });
  const dupList = Array.from(getDuplicateNibSet(nibs));
  const hasInvalid = nibs.length > 0 && (hasNonDigit || tooShort.length > 0 || tooLong.length > 0);
  elManualNib.classList.toggle('error', hasInvalid);

  if (elDedupeNibPnbp) {
    elDedupeNibPnbp.style.display = dupList.length > 0 ? 'inline-block' : 'none';
    elDedupeNibPnbp.textContent = dupList.length > 0 ? `Hapus Dobel (${dupList.length})` : 'Hapus Dobel';
  }
  if (elPadBarPnbp && elPadInfoPnbp) {
    if (padable.length > 0) {
      elPadInfoPnbp.textContent = `${padable.length} NIB bisa dirapikan ke 5 digit (cth: ${padable[0]} → ${autoPadTokenTo5(padable[0], false)})`;
      elPadBarPnbp.style.display = 'flex';
    } else {
      elPadBarPnbp.style.display = 'none';
    }
  }

  pnbpBackdrop.render();
}

if (elDedupeNibPnbp) {
  elDedupeNibPnbp.addEventListener('click', () => {
    applyNibTextareaTransform(elManualNib, (nibs) => Array.from(new Set(nibs)), updatePnbpUi);
  });
}

if (elPad5NibPnbp) {
  elPad5NibPnbp.addEventListener('click', () => {
    applyNibTextareaTransform(elManualNib, (nibs) => nibs.map((n) => autoPadTokenTo5(n, false)), updatePnbpUi);
  });
}

attachNumericNibInputGuard(elManualNib, () => {
  updatePnbpUi();
  saveInputFields();
});
elManualNib.addEventListener('input', () => {
  updatePnbpUi();
  saveInputFields();
});

if (elKodeWilayah) {
  elKodeWilayah.addEventListener('input', () => {
    updateKodeInputErrorState(elKodeWilayah);
    saveInputFields();
  });
}

const elClearNibPnbp = document.getElementById('clearNibPnbp');
if (elClearNibPnbp) {
  elClearNibPnbp.addEventListener('click', () => {
    elManualNib.value = '';
    updatePnbpUi();
    saveInputFields();
    elManualNib.focus();
  });
}

elStartBtn.addEventListener('click', () => {
  clearStatus(elStatus);
  const result = validateKodeAndNib('pnbp', elManualNib, elStatus);
  if (!result) return;
  executeOnPage('start', result.kodeWilayah, result.nibs, elStatus, elStartBtn, '▶ Entry', logPnbp);
});

// =============================================
// === PANEL 2: Bidang Terdampak NonPNBP ===
// =============================================
const elKodeNonpnbp = document.querySelector('#modeManualNonpnbp input[type="text"]');
const elNibNonpnbp = document.getElementById('manualNibNonpnbp');
const elBtnNonpnbp = document.getElementById('startNonpnbpBtn');
const elStatusNonpnbp = document.getElementById('statusNonpnbp');
const elNibCountNonpnbp = document.getElementById('nibCountNonpnbp');
const elKodeReqNonpnbp = document.getElementById('kodeRequiredNonpnbp');
const elKodeOptBadgeNonpnbp = document.getElementById('kodeOptionalBadgeNonpnbp');
const elNonpnbpPreview = document.getElementById('nonpnbpPreview');
const elDedupeNibNonpnbp = document.getElementById('dedupeNibNonpnbp');
const elPadBarNonpnbp = document.getElementById('padBarNonpnbp');
const elPadInfoNonpnbp = document.getElementById('padInfoNonpnbp');
const elPad5NibNonpnbp = document.getElementById('pad5NibNonpnbp');
const nonpnbpBackdrop = createNibBackdropController(elNibNonpnbp, document.getElementById('nibHighlightsNonpnbp'), { allow14: true });

function updateNonpnbpUi() {
  if (!elNibNonpnbp) return;
  const nibs = parseNibInput(elNibNonpnbp.value.trim());
  if (elNibCountNonpnbp) elNibCountNonpnbp.textContent = nibs.length;

  const { hasNonDigit, tooShort, midInvalid, tooLong, padable } = getNibLengthIssues(nibs, { allow14: true });
  const dupes = getDuplicateNibSet(nibs);
  const dupList = Array.from(dupes);
  const hasInvalid = nibs.length > 0 && (hasNonDigit || tooShort.length > 0 || midInvalid.length > 0 || tooLong.length > 0);
  elNibNonpnbp.classList.toggle('error', hasInvalid);
  nonpnbpBackdrop.render();

  if (elDedupeNibNonpnbp) {
    elDedupeNibNonpnbp.style.display = dupList.length > 0 ? 'inline-block' : 'none';
    elDedupeNibNonpnbp.textContent = dupList.length > 0 ? `Hapus Dobel (${dupList.length})` : 'Hapus Dobel';
  }
  if (elPadBarNonpnbp && elPadInfoNonpnbp) {
    if (padable.length > 0) {
      elPadInfoNonpnbp.textContent = `${padable.length} NIB bisa dirapikan ke 5 digit (cth: ${padable[0]} → ${autoPadTokenTo5(padable[0], true)})`;
      elPadBarNonpnbp.style.display = 'flex';
    } else {
      elPadBarNonpnbp.style.display = 'none';
    }
  }

  const uniqueNibs = Array.from(new Set(nibs));
  const elCount = uniqueNibs.filter((n) => n.length === 14).length;
  const regCount = uniqueNibs.filter((n) => n.length === 5).length;
  const allEl = uniqueNibs.length > 0 && !hasInvalid && elCount === uniqueNibs.length;

  if (elKodeReqNonpnbp) {
    elKodeReqNonpnbp.style.display = allEl ? 'none' : '';
  }
  if (elKodeOptBadgeNonpnbp) {
    elKodeOptBadgeNonpnbp.style.display = allEl ? 'inline-block' : 'none';
  }
  if (allEl && elKodeNonpnbp) {
    elKodeNonpnbp.classList.remove('error');
  }

  if (elNonpnbpPreview) {
    const dupSample = dupList.length > 0
      ? `Dobel (${dupList.length}): ${dupList.slice(0, 3).join(', ')}${dupList.length > 3 ? '…' : ''}`
      : '';

    if (nibs.length === 0) {
      elNonpnbpPreview.textContent = '';
      elNonpnbpPreview.className = 'nonpnbp-preview-chip';
      elNonpnbpPreview.style.display = 'none';
    } else if (hasInvalid) {
      const lenParts = [];
      if (tooLong.length > 0) lenParts.push(`Maksimal 14 digit (${tooLong.length} input = ${tooLong[0].length} digit)`);
      if (midInvalid.length > 0) lenParts.push(`Harus 5 atau 14 digit (${midInvalid.length} input = ${midInvalid[0].length} digit)`);
      if (tooShort.length > 0) lenParts.push(`Minimal 5 digit (${tooShort.length} input = ${tooShort[0].length} digit)`);
      if (dupSample) lenParts.push(dupSample);
      elNonpnbpPreview.textContent = lenParts.join(' • ');
      elNonpnbpPreview.className = 'nonpnbp-preview-chip is-error';
      elNonpnbpPreview.style.display = 'block';
    } else if (dupList.length > 0) {
      const summary = allEl
        ? `${elCount} NIBEL unik`
        : (elCount > 0 ? `${regCount} NIB, ${elCount} NIBEL unik` : `${regCount} NIB unik`);
      elNonpnbpPreview.textContent = `${dupSample} • ${summary}`;
      elNonpnbpPreview.className = 'nonpnbp-preview-chip is-error';
      elNonpnbpPreview.style.display = 'block';
    } else if (allEl) {
      elNonpnbpPreview.textContent = `Mode NIBEL: ${elCount} NIBEL • Kode wilayah opsional`;
      elNonpnbpPreview.className = 'nonpnbp-preview-chip is-el';
      elNonpnbpPreview.style.display = 'block';
    } else if (elCount > 0) {
      elNonpnbpPreview.textContent = `Campuran: ${regCount} NIB • ${elCount} NIBEL`;
      elNonpnbpPreview.className = 'nonpnbp-preview-chip is-warn';
      elNonpnbpPreview.style.display = 'block';
    } else {
      elNonpnbpPreview.textContent = `Mode NIB: ${regCount} NIB`;
      elNonpnbpPreview.className = 'nonpnbp-preview-chip';
      elNonpnbpPreview.style.display = 'block';
    }
  }
}

if (elDedupeNibNonpnbp) {
  elDedupeNibNonpnbp.addEventListener('click', () => {
    applyNibTextareaTransform(elNibNonpnbp, (nibs) => Array.from(new Set(nibs)), updateNonpnbpUi);
  });
}

if (elPad5NibNonpnbp) {
  elPad5NibNonpnbp.addEventListener('click', () => {
    applyNibTextareaTransform(elNibNonpnbp, (nibs) => nibs.map((n) => autoPadTokenTo5(n, true)), updateNonpnbpUi);
  });
}

attachNumericNibInputGuard(elNibNonpnbp, () => {
  updateNonpnbpUi();
  saveInputFields();
});
elNibNonpnbp.addEventListener('input', () => {
  updateNonpnbpUi();
  saveInputFields();
});

if (elKodeNonpnbp) {
  elKodeNonpnbp.addEventListener('input', () => {
    updateKodeInputErrorState(elKodeNonpnbp);
    saveInputFields();
  });
}

const elClearNibNonpnbp = document.getElementById('clearNibNonpnbp');
if (elClearNibNonpnbp) {
  elClearNibNonpnbp.addEventListener('click', () => {
    elNibNonpnbp.value = '';
    elNibNonpnbp.classList.remove('error');
    updateNonpnbpUi();
    saveInputFields();
    elNibNonpnbp.focus();
  });
}

elBtnNonpnbp.addEventListener('click', () => {
  clearStatus(elStatusNonpnbp);
  const result = validateKodeAndNib('nonpnbp', elNibNonpnbp, elStatusNonpnbp);
  if (!result) return;
  // skipKodeFor14=true: NIB 14-digit tidak perlu ditambah kode wilayah (sudah lengkap)
  executeOnPage('startNonpnbp', result.kodeWilayah, result.nibs, elStatusNonpnbp, elBtnNonpnbp, '▶ Entry', logNonpnbp, true);
});

// =============================================
// === PANEL 3: Entry Data K4 ===
// =============================================
const elKodeK4 = document.getElementById('kodeWilayahK4');
const elNibK4 = document.getElementById('manualNibK4');
const elBtnK4 = document.getElementById('startK4Btn');
const elStatusK4 = document.getElementById('statusK4');
const elNibCountK4 = document.getElementById('nibCountK4');
const elK4Preview = document.getElementById('k4Preview');

function getActiveKodeWilayahK4() {
  const isAuto = document.getElementById('toggleDesaK4')?.checked;
  const elAuto = document.getElementById('kodeWilayahK4Auto');
  return isAuto ? (elAuto?.value.trim() || '') : (elKodeK4?.value.trim() || '');
}

function updateK4Ui() {
  if (!elNibK4) return;
  const rawTokens = parseK4RawTokens(elNibK4.value.trim());
  if (elNibCountK4) elNibCountK4.textContent = rawTokens.length;

  if (elK4Preview) {
    const converted = rawTokens
      .map((raw) => ({ raw, norm: normalizeK4Token(raw) }))
      .filter((x) => x.raw !== x.norm);

    if (converted.length > 0) {
      const kw = getActiveKodeWilayahK4();
      const samples = converted.slice(0, 2).map((x) => {
        const full = (kw && x.norm.length !== 14) ? (kw + x.norm) : x.norm;
        return `${x.raw} → ${full}`;
      });
      const more = converted.length > 2 ? ` (+${converted.length - 2} lagi)` : '';
      elK4Preview.textContent = `Konversi: ${samples.join(', ')}${more}`;
      elK4Preview.style.display = 'block';
    } else {
      elK4Preview.textContent = '';
      elK4Preview.style.display = 'none';
    }
  }
}

if (elNibK4) {
  elNibK4.addEventListener('input', () => {
    updateK4Ui();
    elNibK4.classList.remove('error');
    saveInputFields();
  });
}

if (elKodeK4) {
  elKodeK4.addEventListener('input', () => {
    updateKodeInputErrorState(elKodeK4);
    updateK4Ui();
    saveInputFields();
  });
}

const elToggleDesaK4 = document.getElementById('toggleDesaK4');
if (elToggleDesaK4) {
  elToggleDesaK4.addEventListener('change', () => setTimeout(updateK4Ui, 0));
}

const elClearNibK4 = document.getElementById('clearNibK4');
if (elClearNibK4) {
  elClearNibK4.addEventListener('click', () => {
    elNibK4.value = '';
    elNibK4.classList.remove('error');
    updateK4Ui();
    saveInputFields();
    elNibK4.focus();
  });
}

if (elBtnK4) {
  elBtnK4.addEventListener('click', () => {
    clearStatus(elStatusK4);
    const result = validateKodeAndNib('k4', elNibK4, elStatusK4);
    if (!result) return;
    // skipKodeFor14=true: Nomor Hak 14-digit (mis. 02010802100113) tidak ditambah kode wilayah lagi
    executeOnPage('startK4', result.kodeWilayah, result.nibs, elStatusK4, elBtnK4, '▶ Entry', logK4, true);
  });
}


// =============================================
// === Persistensi Input Fields & Tab Aktif ===
// =============================================

// Simpan semua input ke chrome.storage.local
function saveInputFields() {
  // Ambil nilai kode wilayah PNBP (manual atau dari hidden auto)
  const kodeWilayahEl = document.getElementById('kodeWilayah');
  const kodeNonpnbpEl = document.getElementById('kodeWilayahNonpnbp');

  chrome.storage.local.set({
    inputFields: {
      kodeWilayah:        kodeWilayahEl ? kodeWilayahEl.value : '',
      manualNib:          elManualNib.value,
      kodeWilayahNonpnbp: kodeNonpnbpEl ? kodeNonpnbpEl.value : '',
      manualNibNonpnbp:   elNibNonpnbp.value,
      kodeWilayahK4:      elKodeK4 ? elKodeK4.value : '',
      manualNibK4:        elNibK4 ? elNibK4.value : '',
      // Simpan juga nama desa & kode untuk mode auto
      desaPnbpNama:  document.getElementById('desaSearchPnbp')    ? document.getElementById('desaSearchPnbp').value    : '',
      desaPnbpKode:  document.getElementById('kodeWilayah')       ? document.getElementById('kodeWilayah').value       : '',
      desaNpNama:    document.getElementById('desaSearchNonpnbp') ? document.getElementById('desaSearchNonpnbp').value : '',
      desaNpKode:    document.getElementById('kodeWilayahNonpnbp')? document.getElementById('kodeWilayahNonpnbp').value: '',
      desaK4Nama:    document.getElementById('desaSearchK4')      ? document.getElementById('desaSearchK4').value      : '',
      desaK4Kode:    document.getElementById('kodeWilayahK4Auto') ? document.getElementById('kodeWilayahK4Auto').value : ''
    }
  });
  if (typeof updateK4Ui === 'function') updateK4Ui();
}

// Muat semua input & tab aktif dari chrome.storage.local saat popup dibuka
function restoreState() {
  chrome.storage.local.get(['inputFields', 'activeTab', 'activeNonpnbpSubTab'], (result) => {
    if (result.inputFields) {
      const f = result.inputFields;

      // Restore kode wilayah manual PNBP
      const elKW = document.getElementById('kodeWilayah');
      if (elKW && elKW.type !== 'hidden' && f.kodeWilayah) elKW.value = f.kodeWilayah;
      updateKodeInputErrorState(elKW);

      // Restore NIB PNBP (hanya angka & pemisah rapi 1 spasi)
      if (f.manualNib) {
        elManualNib.value = normalizeNibInputText(f.manualNib, { trimEnd: true });
      }
      updatePnbpUi();

      // Restore kode wilayah manual NonPNBP
      const elKN = document.getElementById('kodeWilayahNonpnbp');
      if (elKN && elKN.type !== 'hidden' && f.kodeWilayahNonpnbp) elKN.value = f.kodeWilayahNonpnbp;
      updateKodeInputErrorState(elKN);

      // Restore NIB NonPNBP (hanya angka & pemisah rapi 1 spasi)
      if (f.manualNibNonpnbp) {
        elNibNonpnbp.value = normalizeNibInputText(f.manualNibNonpnbp, { trimEnd: true });
      }
      updateNonpnbpUi();

      // Restore K4
      if (elKodeK4 && f.kodeWilayahK4) elKodeK4.value = f.kodeWilayahK4;
      updateKodeInputErrorState(elKodeK4);
      if (elNibK4 && f.manualNibK4) {
        elNibK4.value = f.manualNibK4;
        elNibCountK4.textContent = parseNibInput(f.manualNibK4.trim()).length;
      }

      // Restore pilihan desa autocomplete
      if (f.desaPnbpNama && f.desaPnbpKode && desaPnbp) {
        desaPnbp.setFromStorage(f.desaPnbpNama, f.desaPnbpKode);
      }
      if (f.desaNpNama && f.desaNpKode && desaNonpnbp) {
        desaNonpnbp.setFromStorage(f.desaNpNama, f.desaNpKode);
      }
      if (f.desaK4Nama && f.desaK4Kode && desaK4) {
        desaK4.setFromStorage(f.desaK4Nama, f.desaK4Kode);
      }

      // Perbarui hitungan & preview konversi K4 setelah kode desa ter-restore
      updateK4Ui();
    }

    // Restore tab aktif (kompatibel jika sebelumnya tersimpan 'panel-k4')
    let targetMain = result.activeTab;
    let targetSub = result.activeNonpnbpSubTab || 'sub-nonpnbp';
    if (targetMain === 'panel-k4') {
      targetMain = 'panel-nonpnbp';
      targetSub = 'panel-k4';
    }
    if (targetMain) activateMainTab(targetMain);
    activateNonpnbpSubTab(targetSub);
  });
}

// Jalankan restore saat popup dibuka
restoreState();

// =============================================
// === Inisialisasi UI Sync Google Sheets ===
// =============================================
function initDesaDatabaseSync() {
  const elDot         = document.getElementById('dbDot');
  const elSource      = document.getElementById('dbSourceLabel');
  const elCount       = document.getElementById('dbCountLabel');
  const elSyncBtn     = document.getElementById('dbSyncBtn');
  const elSheetSelect = document.getElementById('sheetSelect');
  const elRegionCount = document.getElementById('regionCount');

  if (!elDot || !elSource || !elCount) return;

  let sheetsList = [];     // Array of { gid, name }
  let activeGid  = '';     // gid sheet terpilih
  let cacheByGid = {};     // { [gid]: [{ kode, nama }, ...] }
  let syncSeq    = 0;

  function setDbStatus(sourceLabel, count, dotState) {
    elSource.textContent = sourceLabel;
    elCount.textContent = count;
    if (elRegionCount) elRegionCount.textContent = count;
    elDot.className = 'db-dot' + (dotState ? ' ' + dotState : '');
  }

  function applyActiveDesaData(list, sourceLabel, dotState) {
    DESA_DATA = list;
    setDbStatus(sourceLabel, DESA_DATA.length, dotState);
    if (desaPnbp && desaPnbp.refreshIfOpen) desaPnbp.refreshIfOpen();
    if (desaNonpnbp && desaNonpnbp.refreshIfOpen) desaNonpnbp.refreshIfOpen();
    if (desaK4 && desaK4.refreshIfOpen) desaK4.refreshIfOpen();
  }

  function getSheetName(gid) {
    const found = sheetsList.find(s => s.gid === gid);
    return found ? found.name : 'Google Sheets';
  }

  function renderSheetOptions(list, selectedGid) {
    if (!elSheetSelect) return;
    elSheetSelect.innerHTML = '';
    if (!list || list.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'Sheet Utama / Bawaan';
      elSheetSelect.appendChild(opt);
      return;
    }
    list.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.gid;
      opt.textContent = s.name;
      elSheetSelect.appendChild(opt);
    });
    if (selectedGid && list.some(s => s.gid === selectedGid)) {
      elSheetSelect.value = selectedGid;
    } else {
      elSheetSelect.value = list[0].gid;
    }
  }

  function formatTime(ts) {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }

  async function fetchSheetsCatalog(rawUrl, signal) {
    const pubHtmlUrl = toGoogleSheetsPubHtmlUrl(rawUrl);
    if (!pubHtmlUrl) return [];

    const u = new URL(pubHtmlUrl);
    u.searchParams.set('_t', Date.now().toString());
    const res = await fetch(u.toString(), {
      method: 'GET',
      cache: 'no-store',
      signal
    });
    if (!res.ok) return [];
    const html = await res.text();
    return parseSheetsFromPubHtml(html);
  }

  async function syncFromSheets(rawUrl, { gid = null, interactive = false, refreshCatalog = true } = {}) {
    const mySeq = ++syncSeq;

    try {
      toGoogleSheetsCsvUrl(rawUrl, gid);
    } catch {
      return false;
    }

    if (interactive && elSyncBtn) {
      if (!elSyncBtn.dataset.defaultHtml) {
        elSyncBtn.dataset.defaultHtml = elSyncBtn.innerHTML;
      }
      elSyncBtn.disabled = true;
      elSyncBtn.textContent = 'Sync...';
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      // 1. Jika perlu, ambil daftar sheet (Kabupaten/Kota) dari pubhtml
      if (refreshCatalog) {
        const discovered = await fetchSheetsCatalog(rawUrl, controller.signal);
        if (mySeq !== syncSeq) return false;
        if (discovered.length > 0) {
          sheetsList = discovered;
          chrome.storage.local.set({ desaSheetsList: sheetsList });
        }
      }

      // 2. Tentukan gid target
      let targetGid = gid !== null ? gid : activeGid;
      if (sheetsList.length > 0) {
        if (!targetGid || !sheetsList.some(s => s.gid === targetGid)) {
          try {
            const urlGid = new URL(rawUrl.trim()).searchParams.get('gid');
            if (urlGid && sheetsList.some(s => s.gid === urlGid)) {
              targetGid = urlGid;
            }
          } catch { /* ignore */ }
          if (!targetGid || !sheetsList.some(s => s.gid === targetGid)) {
            targetGid = sheetsList[0].gid;
          }
        }
        activeGid = targetGid;
        renderSheetOptions(sheetsList, activeGid);
      } else {
        targetGid = targetGid || '';
      }

      // 3. Ambil CSV hanya untuk sheet targetGid
      const csvUrl = toGoogleSheetsCsvUrl(rawUrl, targetGid || null);
      const fetchUrl = new URL(csvUrl);
      fetchUrl.searchParams.set('_t', Date.now().toString());

      const res = await fetch(fetchUrl.toString(), {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal
      });
      if (!res.ok) {
        throw new Error(`Gagal akses Google Sheets (HTTP ${res.status}).`);
      }

      const contentType = res.headers.get('content-type') || '';
      const text = await res.text();
      if (contentType.includes('text/html') || /^<!doctype|^<html/i.test(text.trim())) {
        throw new Error('Sheet tidak dapat diakses.');
      }

      const parsed = parseDesaCsv(text);
      const now = Date.now();
      const cacheKey = targetGid || '_default';
      cacheByGid[cacheKey] = parsed;

      await new Promise((resolve) => {
        chrome.storage.local.set({
          selectedSheetGid: activeGid,
          desaCacheByGid: cacheByGid,
          desaCache: parsed,
          desaCacheUpdatedAt: now
        }, resolve);
      });

      // Abaikan update tampilan jika user sudah beralih ke sheet lain saat fetch berlangsung
      if (mySeq !== syncSeq) return true;

      const sheetName = sheetsList.length > 0 ? getSheetName(activeGid) : 'Google Sheets';
      applyActiveDesaData(parsed, sheetName, 'online');
      return true;
    } catch {
      if (mySeq !== syncSeq) return false;

      const cacheKey = activeGid || '_default';
      const cachedList = cacheByGid[cacheKey];
      const sheetName = sheetsList.length > 0 ? getSheetName(activeGid) : 'Cache Offline';

      if (Array.isArray(cachedList) && cachedList.length > 0) {
        applyActiveDesaData(normalizeDesaList(cachedList), `${sheetName} (Cache)`, 'cache');
      } else if (interactive) {
        setDbStatus('Gagal Memuat', DESA_DATA.length, 'error');
      } else {
        chrome.storage.local.get(['desaCache'], (r) => {
          if (r.desaCache && r.desaCache.length > 0) {
            setDbStatus('Cache Offline', DESA_DATA.length, 'cache');
          } else {
            setDbStatus('Bawaan (Offline)', DESA_DATA.length, '');
          }
        });
      }
      return false;
    } finally {
      clearTimeout(timeoutId);
      if (elSyncBtn) {
        elSyncBtn.disabled = false;
        if (elSyncBtn.dataset.defaultHtml) {
          elSyncBtn.innerHTML = elSyncBtn.dataset.defaultHtml;
        } else {
          elSyncBtn.textContent = 'Sync';
        }
      }
    }
  }

  // Event saat user mengganti Kabupaten/Kota (Sheet) di panel paling atas
  if (elSheetSelect) {
    elSheetSelect.addEventListener('change', async () => {
      const newGid = elSheetSelect.value;
      if (!newGid || newGid === activeGid) return;

      activeGid = newGid;
      chrome.storage.local.set({ selectedSheetGid: activeGid });

      // Kosongkan pilihan desa sebelumnya karena wilayah Kab/Kota berubah
      if (desaPnbp && desaPnbp.clearSilent) desaPnbp.clearSilent();
      if (desaNonpnbp && desaNonpnbp.clearSilent) desaNonpnbp.clearSilent();
      if (desaK4 && desaK4.clearSilent) desaK4.clearSilent();
      saveInputFields();

      const sheetName = getSheetName(activeGid);
      const cached = cacheByGid[activeGid];

      if (Array.isArray(cached) && cached.length > 0) {
        // Tampilkan cache langsung (instan + offline-ready), lalu refresh diam-diam di background
        applyActiveDesaData(normalizeDesaList(cached), `${sheetName} (Cache)`, 'cache');
        syncFromSheets(DEFAULT_SHEETS_URL, { gid: activeGid, interactive: false, refreshCatalog: false });
      } else {
        // Belum ada di cache: kosongkan sementara & ambil dari Google Sheets
        DESA_DATA = [];
        if (elRegionCount) elRegionCount.textContent = '...';
        setDbStatus(`Memuat ${sheetName}...`, 0, '');
        elSheetSelect.disabled = true;
        await syncFromSheets(DEFAULT_SHEETS_URL, { gid: activeGid, interactive: false, refreshCatalog: false });
        elSheetSelect.disabled = false;
      }
    });
  }

  // Tombol Sync cepat di bar bawah
  if (elSyncBtn) {
    elSyncBtn.addEventListener('click', () => {
      syncFromSheets(DEFAULT_SHEETS_URL, { gid: activeGid || null, interactive: true, refreshCatalog: true });
      chrome.runtime.sendMessage({ type: 'CHECK_REMOTE_CONTROL', force: true }).catch(() => {});
    });
  }

  // Load cache offline & auto-sync saat popup dibuka
  chrome.storage.local.get(
    ['desaSheetsList', 'selectedSheetGid', 'desaCacheByGid', 'desaCache', 'desaCacheUpdatedAt'],
    (r) => {
      if (Array.isArray(r.desaSheetsList) && r.desaSheetsList.length > 0) {
        sheetsList = r.desaSheetsList;
      }
      if (r.desaCacheByGid && typeof r.desaCacheByGid === 'object') {
        cacheByGid = r.desaCacheByGid;
      }
      if (r.selectedSheetGid) {
        activeGid = r.selectedSheetGid;
      } else if (sheetsList.length > 0) {
        activeGid = sheetsList[0].gid;
      }

      renderSheetOptions(sheetsList, activeGid);

      const cacheKey = activeGid || '_default';
      if (Array.isArray(cacheByGid[cacheKey]) && cacheByGid[cacheKey].length > 0) {
        const jam = formatTime(r.desaCacheUpdatedAt);
        const label = sheetsList.length > 0 ? getSheetName(activeGid) : 'Cache';
        applyActiveDesaData(
          normalizeDesaList(cacheByGid[cacheKey]),
          `${label}${jam ? ` ${jam}` : ''}`,
          'cache'
        );
      } else if (Array.isArray(r.desaCache) && r.desaCache.length > 0) {
        const jam = formatTime(r.desaCacheUpdatedAt);
        applyActiveDesaData(normalizeDesaList(r.desaCache), 'Cache' + (jam ? ` ${jam}` : ''), 'cache');
      } else {
        applyActiveDesaData(NORMALIZED_DEFAULT_DESA.map(d => ({ ...d })), 'Bawaan', '');
      }

      // Auto-sync daftar sheet + sheet aktif di background
      syncFromSheets(DEFAULT_SHEETS_URL, { gid: activeGid || null, interactive: false, refreshCatalog: true });
    }
  );
}

initDesaDatabaseSync();

// =============================================
// === Sub-Panel 2C: Buat Nomor Berkas Non-PNBP ===
// =============================================
function initBerkasAutomation() {
  const els = {
    toggleBtn:         document.getElementById('toggleBerkasPanelBtn'),
    drawer:            document.getElementById('panel-berkas'),
    statusBadge:       document.getElementById('berkasStatusBadge'),
    inputNomorBerkas:  document.getElementById('inputNomorBerkas'),
    btnFetchBerkas:    document.getElementById('btnFetchBerkas'),
    btnCopyBerkas:     document.getElementById('btnCopyBerkas'),
    btnStartFull:      document.getElementById('btnStartFull'),
    btnStop:           document.getElementById('btnStop'),
    statusMessage:     document.getElementById('berkasStatusMessage'),
    historyCount:      document.getElementById('historyCount'),
    historyList:       document.getElementById('historyList'),
    btnClearHistory:   document.getElementById('btnClearHistory')
  };

  if (!els.statusBadge || !els.btnStartFull) return;

  // Panel Buat Berkas tertutup secara default; hanya tampil saat header-nya diklik
  if (els.toggleBtn && els.drawer) {
    els.toggleBtn.addEventListener('click', () => {
      const isOpen = els.drawer.classList.toggle('open');
      els.toggleBtn.classList.toggle('open', isOpen);
      els.toggleBtn.setAttribute('aria-expanded', String(isOpen));
    });
  }

  const DEFAULT_BERKAS_CONFIG = {
    nomorBerkas: '',
    nomorBerkasMode: 'read',
    autoToday: true,
    tanggalBaprbt: '',
    jenisBA: 'Bidang Terdampak',
    delayMs: 600,
    timeoutSec: 15,
    prosedurRow: 1,
    dokumenRow: 1,
    showFloatingPanel: true
  };

  function getTodayFormatted() {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }

  function getSelectedRadio(name) {
    const checked = document.querySelector(`input[name="${name}"]:checked`);
    return checked ? checked.value : null;
  }

  function setSelectedRadio(name, value) {
    const target = document.querySelector(`input[name="${name}"][value="${CSS.escape(value)}"]`);
    if (target) target.checked = true;
  }

  function setBerkasStatusMsg(text, type = 'info') {
    if (!els.statusMessage) return;
    els.statusMessage.textContent = text;
    els.statusMessage.className = `status-msg ${type}`;
    els.statusMessage.style.display = 'flex';
  }

  function readConfigFromUI() {
    return {
      ...DEFAULT_BERKAS_CONFIG,
      nomorBerkas: els.inputNomorBerkas.value.trim(),
      nomorBerkasMode: 'read',
      autoToday: true,
      tanggalBaprbt: getTodayFormatted(),
      jenisBA: getSelectedRadio('jenisBA') || 'Bidang Terdampak'
    };
  }

  async function saveConfig() {
    const config = readConfigFromUI();
    await chrome.storage.local.set({ config });
    return config;
  }

  function applyConfigToUI(config) {
    const cfg = { ...DEFAULT_BERKAS_CONFIG, ...config };
    els.inputNomorBerkas.value = cfg.nomorBerkas || '';
    setSelectedRadio('jenisBA', cfg.jenisBA || 'Bidang Terdampak');
  }

  function renderRunState(runState) {
    const status = runState?.status || 'idle';
    const isActive = Boolean(runState?.active);

    els.btnStartFull.disabled = isActive;
    els.btnStop.disabled = !isActive;

    els.statusBadge.className = 'berkas-badge';
    let msgType = 'info';

    if (status === 'running' && isActive) {
      els.statusBadge.classList.add('badge-running');
      els.statusBadge.textContent = `Langkah ${runState.currentStep || 1}/9`;
    } else if (status === 'completed') {
      els.statusBadge.classList.add('badge-completed');
      els.statusBadge.textContent = 'Selesai';
      msgType = 'success';
    } else if (status === 'error') {
      els.statusBadge.classList.add('badge-error');
      els.statusBadge.textContent = 'Gagal';
      msgType = 'error';
    } else if (status === 'stopped') {
      els.statusBadge.classList.add('badge-stopped');
      els.statusBadge.textContent = 'Berhenti';
    } else {
      els.statusBadge.textContent = 'Siap';
    }

    setBerkasStatusMsg(
      runState?.message || 'Siap menjalankan otomatisasi berkas Non-PNBP.',
      msgType
    );
  }

  function renderHistory(history = []) {
    els.historyCount.textContent = String(history.length);
    els.historyList.innerHTML = '';

    if (!history.length) {
      const p = document.createElement('p');
      p.className = 'help-text';
      p.style.textAlign = 'center';
      p.style.padding = '6px 0';
      p.textContent = 'Belum ada nomor berkas yang tercatat.';
      els.historyList.appendChild(p);
      els.btnClearHistory.classList.add('hidden');
      return;
    }

    els.btnClearHistory.classList.remove('hidden');
    history.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'berkas-history-item';

      const main = document.createElement('div');
      const num = document.createElement('div');
      num.className = 'berkas-history-num';
      num.textContent = item.nomorBerkas;

      const meta = document.createElement('div');
      meta.className = 'berkas-history-meta';
      meta.textContent = `${item.jenisBA || '-'} • ${item.tanggal || ''}`;

      main.appendChild(num);
      main.appendChild(meta);

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn-mini';
      copyBtn.style.padding = '2px 7px';
      copyBtn.textContent = 'Salin';
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(item.nomorBerkas);
          copyBtn.textContent = 'OK!';
          setTimeout(() => { copyBtn.textContent = 'Salin'; }, 1000);
        } catch { /* ignore */ }
      });

      row.appendChild(main);
      row.appendChild(copyBtn);
      els.historyList.appendChild(row);
    });
  }

  async function getActiveTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return tab;
  }

  async function fetchFrmDataBerkasFromPage() {
    const tab = await getActiveTab();
    if (!tab?.id || !(tab.url || '').startsWith('https://aplikasi.atrbpn.go.id/')) {
      setBerkasStatusMsg(
        'Buka halaman aplikasi.atrbpn.go.id terlebih dahulu untuk mengambil frmDataBerkas.',
        'error'
      );
      return;
    }

    try {
      let res;
      try {
        res = await chrome.tabs.sendMessage(tab.id, { type: 'READ_FRM_DATA_BERKAS' });
      } catch {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['berkas-content.js'] });
        res = await chrome.tabs.sendMessage(tab.id, { type: 'READ_FRM_DATA_BERKAS' });
      }

      if (res?.ok) {
        els.inputNomorBerkas.value = res.nomorBerkas || '';
        await saveConfig();
        setBerkasStatusMsg(
          res.nomorBerkas
            ? `Berhasil mengambil nomor berkas: ${res.nomorBerkas}`
            : 'Form frmDataBerkas ditemukan, namun kolom nomorberkas masih kosong.',
          'success'
        );
      } else {
        setBerkasStatusMsg(res?.error || 'Gagal membaca frmDataBerkas.', 'error');
      }
    } catch (err) {
      setBerkasStatusMsg(`Gagal terhubung ke halaman: ${err?.message || err}`, 'error');
    }
  }

  async function startAutomation() {
    await saveConfig();
    const tab = await getActiveTab();
    if (!tab?.id) {
      setBerkasStatusMsg('Tab aktif tidak ditemukan.', 'error');
      return;
    }

    const res = await chrome.runtime.sendMessage({
      type: 'START_AUTOMATION',
      tabId: tab.id,
      mode: 'full'
    });

    if (!res?.ok && res?.message) {
      setBerkasStatusMsg(res.message, 'error');
    }
  }

  document.querySelectorAll('input[name="jenisBA"]').forEach((radio) => {
    radio.addEventListener('change', saveConfig);
  });

  els.btnFetchBerkas.addEventListener('click', fetchFrmDataBerkasFromPage);

  els.btnCopyBerkas.addEventListener('click', async () => {
    const val = els.inputNomorBerkas.value.trim();
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      els.btnCopyBerkas.textContent = 'Tersalin!';
      setTimeout(() => { els.btnCopyBerkas.textContent = 'Salin'; }, 1000);
    } catch { /* ignore */ }
  });

  els.btnStartFull.addEventListener('click', startAutomation);

  els.btnStop.addEventListener('click', async () => {
    await chrome.runtime.sendMessage({ type: 'STOP_AUTOMATION' });
  });

  els.btnClearHistory.addEventListener('click', async () => {
    await chrome.storage.local.set({ history: [] });
    renderHistory([]);
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    if (changes.runState) renderRunState(changes.runState.newValue);
    if (changes.history) renderHistory(changes.history.newValue || []);
    if (changes.config?.newValue && document.activeElement !== els.inputNomorBerkas) {
      const nextNomor = changes.config.newValue.nomorBerkas || '';
      if (nextNomor && els.inputNomorBerkas.value !== nextNomor) {
        els.inputNomorBerkas.value = nextNomor;
      }
    }
  });

  (async () => {
    const data = await chrome.storage.local.get(['config', 'runState', 'history']);
    applyConfigToUI(data.config || {});
    renderRunState(data.runState || null);
    renderHistory(data.history || []);

    const tab = await getActiveTab();
    if (tab?.id && (tab.url || '').startsWith('https://aplikasi.atrbpn.go.id/')) {
      try {
        const res = await chrome.tabs.sendMessage(tab.id, { type: 'READ_FRM_DATA_BERKAS' });
        if (res?.ok && res.nomorBerkas) {
          els.inputNomorBerkas.value = res.nomorBerkas;
          await saveConfig();
        }
      } catch { /* ignore */ }
    }
  })();
}

initBerkasAutomation();

// =========================================================
// === Remote Control UI (Lock Overlay & Banner Notif) ===
// =========================================================
function initRemoteControlUi() {
  const elLockOverlay = document.getElementById('remoteLockOverlay');
  const elLockTitle   = document.getElementById('remoteLockTitle');
  const elLockMsg     = document.getElementById('remoteLockMsg');
  const elLockRetry   = document.getElementById('remoteLockRetryBtn');
  const elLockMeta    = document.getElementById('remoteLockMeta');

  const elNotifBanner = document.getElementById('remoteNotifBanner');
  const elNotifTitle  = document.getElementById('remoteNotifTitle');
  const elNotifMsg    = document.getElementById('remoteNotifMsg');
  const elNotifLink   = document.getElementById('remoteNotifLink');
  const elNotifClose  = document.getElementById('remoteNotifClose');

  let dismissedNotifKey = '';

  function applyRemoteState(state) {
    remoteControlState = state || { active: true, locked: false, disabledModules: [] };
    const locked = Boolean(remoteControlState.locked);

    if (elLockOverlay) {
      elLockOverlay.classList.toggle('visible', locked);
      if (locked) {
        if (elLockTitle) {
          elLockTitle.textContent = remoteControlState.versionOutdated
            ? 'Pembaruan Diperlukan'
            : 'Ekstensi Dinonaktifkan';
        }
        if (elLockMsg) {
          elLockMsg.textContent = remoteControlState.lockReason ||
            'Ekstensi sedang dinonaktifkan sementara oleh admin.';
        }
      }
    }

    // Nonaktifkan tombol modul bila dikunci global atau per modul
    const btnMap = [
      { id: 'startManualBtn', key: 'pnbp', statusId: 'status' },
      { id: 'startNonpnbpBtn', key: 'nonpnbp', statusId: 'statusNonpnbp' },
      { id: 'startK4Btn', key: 'k4', statusId: 'statusK4' },
      { id: 'btnStartFull', key: 'berkas', statusId: 'berkasStatusMessage' }
    ];
    btnMap.forEach(({ id, key, statusId }) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      const modBlocked = isModuleDisabledRemotely(key);
      if (modBlocked) {
        btn.dataset.remoteDisabled = '1';
        btn.disabled = true;
        if (!locked) {
          const st = document.getElementById(statusId);
          if (st) setStatus(st, `Fitur ${key.toUpperCase()} sedang dinonaktifkan oleh admin.`, 'error');
        }
      } else if (btn.dataset.remoteDisabled === '1') {
        delete btn.dataset.remoteDisabled;
        if (!btn.querySelector('.spinner')) {
          btn.disabled = false;
        }
      }
    });

    // Tampilkan / sembunyikan banner notifikasi jarak jauh
    if (elNotifBanner) {
      const msg = (remoteControlState.notifMessage || '').trim();
      const key = remoteControlState.notifKey || '';
      const shouldShow = !locked && Boolean(msg) && (!key || key !== dismissedNotifKey);

      if (shouldShow) {
        const type = remoteControlState.notifType || 'info';
        elNotifBanner.className = `remote-notif visible is-${type}`;
        if (elNotifTitle) elNotifTitle.textContent = remoteControlState.notifTitle || 'Informasi';
        if (elNotifMsg) elNotifMsg.textContent = msg;
        if (elNotifLink) {
          if (remoteControlState.notifLink) {
            elNotifLink.href = remoteControlState.notifLink;
            elNotifLink.style.display = 'inline-block';
          } else {
            elNotifLink.style.display = 'none';
          }
        }
      } else {
        elNotifBanner.className = 'remote-notif';
      }
    }
  }

  if (elNotifClose) {
    elNotifClose.addEventListener('click', () => {
      const key = remoteControlState?.notifKey || '';
      dismissedNotifKey = key;
      if (elNotifBanner) elNotifBanner.className = 'remote-notif';
      chrome.runtime.sendMessage({ type: 'DISMISS_REMOTE_NOTIF', notifKey: key }).catch(() => {});
    });
  }

  if (elLockRetry) {
    elLockRetry.addEventListener('click', async () => {
      elLockRetry.disabled = true;
      elLockRetry.textContent = 'Memeriksa...';
      if (elLockMeta) elLockMeta.textContent = '';
      try {
        const res = await chrome.runtime.sendMessage({ type: 'CHECK_REMOTE_CONTROL', force: true });
        if (res?.ok && res.state) {
          applyRemoteState(res.state);
          if (res.state.locked && elLockMeta) {
            const jam = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            elLockMeta.textContent = res.state.lastFetchFailed
              ? `Gagal terhubung (${jam}) — ekstensi tetap dikunci.`
              : `Status masih nonaktif (dicek ${jam}).`;
          }
        }
      } catch (_) {
        if (elLockMeta) elLockMeta.textContent = 'Gagal menghubungi background service.';
      }
      elLockRetry.disabled = false;
      elLockRetry.textContent = 'Cek Ulang Status';
    });
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    if (changes.dismissedNotifKey) {
      dismissedNotifKey = changes.dismissedNotifKey.newValue || '';
      applyRemoteState(remoteControlState);
    }
    if (changes.remoteControlState?.newValue) {
      applyRemoteState(changes.remoteControlState.newValue);
    }
  });

  chrome.storage.local.get(['remoteControlState', 'dismissedNotifKey'], async (stored) => {
    dismissedNotifKey = stored.dismissedNotifKey || '';
    if (stored.remoteControlState) {
      applyRemoteState(stored.remoteControlState);
    }
    try {
      const res = await chrome.runtime.sendMessage({ type: 'CHECK_REMOTE_CONTROL', force: true });
      if (res?.ok && res.state) {
        applyRemoteState(res.state);
      }
    } catch (_) {}
  });
}

initRemoteControlUi();

// =========================================================
// === Modal QR Instagram Pembuat ===
// =========================================================
function initAuthorQrModal() {
  const elBtn = document.getElementById('authorQrBtn');
  const elModal = document.getElementById('authorQrModal');
  const elCloseBtn = document.getElementById('authorQrCloseBtn');
  if (!elBtn || !elModal) return;

  function openModal() {
    elModal.classList.add('visible');
  }

  function closeModal() {
    elModal.classList.remove('visible');
  }

  elBtn.addEventListener('click', openModal);
  if (elCloseBtn) {
    elCloseBtn.addEventListener('click', closeModal);
  }
  elModal.addEventListener('click', (e) => {
    if (e.target === elModal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && elModal.classList.contains('visible')) {
      closeModal();
    }
  });

  // Berkedip halus 1 kali setiap 300 detik sebagai sugesti visual
  elBtn.addEventListener('animationend', () => {
    elBtn.classList.remove('is-nudging');
  });

  setInterval(() => {
    if (elModal.classList.contains('visible')) return;
    elBtn.classList.remove('is-nudging');
    void elBtn.offsetWidth;
    elBtn.classList.add('is-nudging');
  }, 300000);
}

initAuthorQrModal();
