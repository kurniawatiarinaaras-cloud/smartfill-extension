const SUPABASE_URL = 'https://rykadvoxvixqftkbvukr.supabase.co';
const SUPABASE_KEY = 'sb_publishable_UVwJz2ti4ftQ1l6bmvTWBQ_NMie4ulF';
const SESSION_KEY = 'sfAdminAuthSession';
const PKCE_VERIFIER_KEY = 'sfAdminPkceVerifier';

const elLoginView = document.getElementById('loginView');
const elAppView = document.getElementById('appView');
const elBottomNav = document.getElementById('bottomNav');
const elLogoutBtn = document.getElementById('logoutBtn');
const elAdminEmailLabel = document.getElementById('adminEmailLabel');
const elLoginErrorMsg = document.getElementById('loginErrorMsg');
const elGoogleLoginBtn = document.getElementById('googleLoginBtn');
const elToast = document.getElementById('toast');

let authSession = null;
let allUsers = [];
let policiesMap = {};
let allRegions = [];
let editingUserId = null;
let selectedRegionGids = new Set();

function showToast(msg) {
  elToast.textContent = msg;
  elToast.classList.add('show');
  setTimeout(() => elToast.classList.remove('show'), 2600);
}

function randomVerifier(len = 64) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => chars[b % chars.length]).join('');
}

async function pkceChallenge(verifier) {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function getRedirectUrl() {
  return window.location.origin + window.location.pathname;
}

function saveSession(data) {
  const session = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + Number(data.expires_in || 3600) * 1000,
    user: data.user
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  authSession = session;
  return session;
}

async function getValidSession() {
  if (!authSession) {
    try {
      authSession = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    } catch (_) {
      authSession = null;
    }
  }
  if (!authSession?.access_token) return null;
  if (authSession.expires_at && Date.now() < authSession.expires_at - 60000) {
    return authSession;
  }
  if (!authSession.refresh_token) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: authSession.refresh_token })
    });
    if (!res.ok) return null;
    const data = await res.json();
    return saveSession(data);
  } catch (_) {
    return null;
  }
}

async function sbRest(path, options = {}) {
  const s = await getValidSession();
  if (!s?.access_token) throw new Error('Sesi berakhir. Silakan login ulang.');
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method: options.method || 'GET',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${s.access_token}`,
      'Content-Type': 'application/json',
      ...(options.prefer ? { Prefer: options.prefer } : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(data?.message || data?.hint || `HTTP ${res.status}`);
  return data;
}

async function handleOAuthCallback() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  if (!code) return;
  const verifier = sessionStorage.getItem(PKCE_VERIFIER_KEY);
  sessionStorage.removeItem(PKCE_VERIFIER_KEY);
  window.history.replaceState({}, document.title, getRedirectUrl());
  if (!verifier) return;

  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=pkce`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ auth_code: code, code_verifier: verifier })
  });
  const data = await res.json();
  if (res.ok && data?.access_token) {
    saveSession(data);
  } else {
    elLoginErrorMsg.textContent = data?.error_description || 'Gagal login Google.';
  }
}

elGoogleLoginBtn.addEventListener('click', async () => {
  elGoogleLoginBtn.disabled = true;
  const verifier = randomVerifier();
  sessionStorage.setItem(PKCE_VERIFIER_KEY, verifier);
  const challenge = await pkceChallenge(verifier);
  const url = new URL(`${SUPABASE_URL}/auth/v1/authorize`);
  url.searchParams.set('provider', 'google');
  url.searchParams.set('redirect_to', getRedirectUrl());
  url.searchParams.set('code_challenge', challenge);
  url.searchParams.set('code_challenge_method', 's256');
  url.searchParams.set('prompt', 'select_account');
  window.location.href = url.toString();
});

elLogoutBtn.addEventListener('click', () => {
  localStorage.removeItem(SESSION_KEY);
  authSession = null;
  renderScreen();
});

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.getAttribute('data-nav');
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b === btn));
    document.getElementById('tabUsers').classList.toggle('hidden', target !== 'users');
    document.getElementById('tabGlobal').classList.toggle('hidden', target !== 'global');
  });
});

function formatTimeAgo(iso) {
  if (!iso) return 'Belum tercatat';
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60000) return 'Baru saja';
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins} mnt lalu`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} jam lalu`;
  return `${Math.floor(hrs / 24)} hari lalu`;
}

function renderUsersList(query = '') {
  const listEl = document.getElementById('usersList');
  const q = query.trim().toLowerCase();
  const filtered = q
    ? allUsers.filter(
        (u) =>
          (u.email || '').toLowerCase().includes(q) ||
          (u.username || '').toLowerCase().includes(q) ||
          (u.display_name || '').toLowerCase().includes(q)
      )
    : allUsers;

  listEl.innerHTML = '';
  if (!filtered.length) {
    listEl.innerHTML = '<div class="card" style="text-align:center;color:var(--muted);">Pengguna tidak ditemukan.</div>';
    return;
  }

  filtered.forEach((u) => {
    const pol = policiesMap[u.id] || { is_active: true };
    const div = document.createElement('div');
    div.className = 'user-item';
    div.innerHTML = `
      <div class="user-meta">
        <div class="user-name">${u.display_name || u.email} ${u.username ? `<span style="color:var(--gold);font-weight:600;">@${u.username}</span>` : ''}</div>
        <div class="user-email">${u.email}</div>
        <div class="user-sub">Aktif: ${formatTimeAgo(u.last_seen_at)}${u.app_version ? ` • v${u.app_version}` : ''}</div>
      </div>
      <span class="pill ${pol.is_active === false ? 'pill-off' : 'pill-ok'}">
        ${pol.is_active === false ? 'Dikunci' : 'Aktif'}
      </span>
    `;
    div.addEventListener('click', () => openUserSheet(u));
    listEl.appendChild(div);
  });
}

function renderRegionsChecklist(filter = '') {
  const box = document.getElementById('polRegionsList');
  const q = filter.trim().toLowerCase();
  const items = q ? allRegions.filter((r) => r.name.toLowerCase().includes(q)) : allRegions;
  box.innerHTML = '';
  items.forEach((r) => {
    const row = document.createElement('label');
    row.className = 'switch-row';
    row.innerHTML = `<span>${r.name}</span>`;
    const chk = document.createElement('input');
    chk.type = 'checkbox';
    chk.checked = selectedRegionGids.has(String(r.gid));
    chk.addEventListener('change', () => {
      if (chk.checked) selectedRegionGids.add(String(r.gid));
      else selectedRegionGids.delete(String(r.gid));
    });
    row.appendChild(chk);
    box.appendChild(row);
  });
}

function openUserSheet(user) {
  editingUserId = user.id;
  const pol = policiesMap[user.id] || {
    is_active: true,
    lock_title: 'Akses Dinonaktifkan',
    lock_message: 'Akun Anda sedang dinonaktifkan sementara oleh Admin.',
    allowed_modules: ['panel-pnbp', 'panel-nonpnbp', 'panel-berkas', 'panel-k4', 'panel-share'],
    allowed_regions: null,
    notif_type: 'info',
    notif_title: '',
    notif_message: '',
    notif_link: '',
    expires_at: null
  };

  document.getElementById('sheetUserName').textContent = user.display_name || user.email;
  document.getElementById('sheetUserEmail').textContent = user.username ? `@${user.username} • ${user.email}` : user.email;
  document.getElementById('polActiveChk').checked = pol.is_active !== false;
  document.getElementById('polLockTitle').value = pol.lock_title || 'Akses Dinonaktifkan';
  document.getElementById('polLockMsg').value = pol.lock_message || '';

  if (pol.expires_at) {
    const d = new Date(pol.expires_at);
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    document.getElementById('polExpiresAt').value = local;
  } else {
    document.getElementById('polExpiresAt').value = '';
  }

  const mods = Array.isArray(pol.allowed_modules)
    ? pol.allowed_modules
    : ['panel-pnbp', 'panel-nonpnbp', 'panel-berkas', 'panel-k4', 'panel-share'];
  document.querySelectorAll('.pol-mod').forEach((chk) => {
    chk.checked = mods.includes(chk.value);
  });

  const isAllRegions = !Array.isArray(pol.allowed_regions);
  document.getElementById('polAllRegionsChk').checked = isAllRegions;
  document.getElementById('polRegionsBox').classList.toggle('hidden', isAllRegions);
  selectedRegionGids = new Set(Array.isArray(pol.allowed_regions) ? pol.allowed_regions.map(String) : []);
  document.getElementById('polRegionSearch').value = '';
  renderRegionsChecklist('');

  document.getElementById('polNotifType').value = pol.notif_type || 'info';
  document.getElementById('polNotifTitle').value = pol.notif_title || '';
  document.getElementById('polNotifMsg').value = pol.notif_message || '';
  document.getElementById('polNotifLink').value = pol.notif_link || '';

  document.getElementById('userSheetBackdrop').classList.add('open');
}

document.getElementById('closeSheetBtn').addEventListener('click', () => {
  document.getElementById('userSheetBackdrop').classList.remove('open');
});

document.getElementById('polAllRegionsChk').addEventListener('change', (e) => {
  document.getElementById('polRegionsBox').classList.toggle('hidden', e.target.checked);
});

document.getElementById('polRegionSearch').addEventListener('input', (e) => {
  renderRegionsChecklist(e.target.value);
});

document.getElementById('userSearchInput').addEventListener('input', (e) => {
  renderUsersList(e.target.value);
});

document.getElementById('polSaveBtn').addEventListener('click', async () => {
  if (!editingUserId) return;
  const btn = document.getElementById('polSaveBtn');
  btn.disabled = true;
  try {
    const allowedModules = Array.from(document.querySelectorAll('.pol-mod:checked')).map((c) => c.value);
    const allReg = document.getElementById('polAllRegionsChk').checked;
    const expVal = document.getElementById('polExpiresAt').value;
    const notifMsg = document.getElementById('polNotifMsg').value.trim();

    const payload = {
      user_id: editingUserId,
      is_active: document.getElementById('polActiveChk').checked,
      lock_title: document.getElementById('polLockTitle').value.trim() || 'Akses Dinonaktifkan',
      lock_message: document.getElementById('polLockMsg').value.trim(),
      allowed_modules: allowedModules,
      allowed_regions: allReg ? null : Array.from(selectedRegionGids),
      expires_at: expVal ? new Date(expVal).toISOString() : null,
      notif_type: document.getElementById('polNotifType').value,
      notif_title: document.getElementById('polNotifTitle').value.trim(),
      notif_message: notifMsg,
      notif_link: document.getElementById('polNotifLink').value.trim(),
      notif_id: notifMsg ? `adm_${Date.now()}` : null,
      updated_at: new Date().toISOString()
    };

    const [saved] = await sbRest('user_policies?on_conflict=user_id', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=representation',
      body: payload
    });
    policiesMap[editingUserId] = saved || payload;
    renderUsersList(document.getElementById('userSearchInput').value);
    document.getElementById('userSheetBackdrop').classList.remove('open');
    showToast('Kebijakan akun disimpan');
  } catch (err) {
    showToast('Gagal: ' + err.message);
  } finally {
    btn.disabled = false;
  }
});

document.getElementById('polForceLogoutBtn').addEventListener('click', async () => {
  if (!editingUserId) return;
  try {
    const nowIso = new Date().toISOString();
    await sbRest(`user_policies?user_id=eq.${encodeURIComponent(editingUserId)}`, {
      method: 'PATCH',
      body: { force_logout_after: nowIso, updated_at: nowIso }
    });
    showToast('Perintah Force Logout dikirim');
  } catch (err) {
    showToast('Gagal: ' + err.message);
  }
});

document.getElementById('saveGlobalBtn').addEventListener('click', async () => {
  const btn = document.getElementById('saveGlobalBtn');
  btn.disabled = true;
  try {
    const msg = document.getElementById('globalNotifMsg').value.trim();
    const clearCache = document.getElementById('globalClearCacheChk').checked;
    await sbRest('control_config?id=eq.global', {
      method: 'PATCH',
      body: {
        active: document.getElementById('globalActiveChk').checked,
        lock_reason: document.getElementById('globalLockReason').value.trim(),
        min_version: document.getElementById('globalMinVersion').value.trim(),
        notif_type: document.getElementById('globalNotifType').value,
        notif_title: document.getElementById('globalNotifTitle').value.trim(),
        notif_message: msg,
        notif_link: document.getElementById('globalNotifLink').value.trim(),
        notif_id: msg ? `glb_${Date.now()}` : '',
        clear_cache: clearCache,
        clear_cache_key: clearCache ? `cc_${Date.now()}` : '',
        updated_at: new Date().toISOString()
      }
    });
    document.getElementById('globalClearCacheChk').checked = false;
    showToast('Kontrol global diperbarui');
  } catch (err) {
    showToast('Gagal: ' + err.message);
  } finally {
    btn.disabled = false;
  }
});

async function loadAdminData() {
  const [users, policies, regions, globals] = await Promise.all([
    sbRest('user_profiles?select=*&order=last_seen_at.desc.nullslast,email.asc'),
    sbRest('user_policies?select=*'),
    sbRest('regions?select=gid,name&order=name.asc'),
    sbRest('control_config?id=eq.global&select=*&limit=1')
  ]);

  allUsers = Array.isArray(users) ? users : [];
  policiesMap = {};
  (Array.isArray(policies) ? policies : []).forEach((p) => {
    policiesMap[p.user_id] = p;
  });
  allRegions = Array.isArray(regions) ? regions : [];
  renderUsersList();

  const g = Array.isArray(globals) ? globals[0] : null;
  if (g) {
    document.getElementById('globalActiveChk').checked = g.active !== false;
    document.getElementById('globalLockReason').value = g.lock_reason || '';
    document.getElementById('globalMinVersion').value = g.min_version || '';
    document.getElementById('globalNotifType').value = g.notif_type || 'info';
    document.getElementById('globalNotifTitle').value = g.notif_title || '';
    document.getElementById('globalNotifMsg').value = g.notif_message || '';
    document.getElementById('globalNotifLink').value = g.notif_link || '';
  }
}

async function renderScreen() {
  const s = await getValidSession();
  if (!s?.user) {
    elLoginView.classList.remove('hidden');
    elAppView.classList.add('hidden');
    elBottomNav.classList.add('hidden');
    elLogoutBtn.classList.add('hidden');
    elAdminEmailLabel.textContent = 'Kontrol Ekstensi Android';
    return;
  }

  const role = s.user.app_metadata?.role;
  if (role !== 'admin') {
    elLoginView.classList.remove('hidden');
    elAppView.classList.add('hidden');
    elBottomNav.classList.add('hidden');
    elLogoutBtn.classList.remove('hidden');
    elLoginErrorMsg.textContent = `Akun ${s.user.email} bukan Admin. Masuk dengan akun Google Admin.`;
    return;
  }

  elLoginErrorMsg.textContent = '';
  elLoginView.classList.add('hidden');
  elAppView.classList.remove('hidden');
  elBottomNav.classList.remove('hidden');
  elLogoutBtn.classList.remove('hidden');
  elAdminEmailLabel.textContent = s.user.email;

  loadAdminData().catch((err) => showToast(err.message));
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

(async () => {
  await handleOAuthCallback();
  await renderScreen();
})();
