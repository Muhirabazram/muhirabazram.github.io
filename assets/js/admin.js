/* ==========================================================================
   Studio Console — Admin v2
   Portofolio Muhammad Irfan Abdul Aziz Ramdani (muhirabazram.github.io)
   - Firebase Auth (compat) + Firestore analytics
   - Atomic publish via GitHub Git Data API with remote conflict detection
   - Client-side WebP compression for thumbnail / large / gallery
   ========================================================================== */
(() => {
  'use strict';

  const FIREBASE_CONFIG = {
    apiKey: 'AIzaSyD-gRc1DYHYnnWezRKLJwDx3Oxdg3LMHYk',
    authDomain: 'muhirabazram-portfolio.firebaseapp.com',
    projectId: 'muhirabazram-portfolio',
    storageBucket: 'muhirabazram-portfolio.firebasestorage.app',
    messagingSenderId: '920807391822',
    appId: '1:920807391822:web:a358e5a1bd65a0bd27b91f'
  };

  const ADMIN_EMAIL_DOMAIN = 'admin.local';
  const SESSION_TIMEOUT_MS = 60 * 60 * 1000;
  const ACTIVITY_KEY = 'mira_admin_last_activity';
  const DATA_PATHS = {
    projects: 'data/portfolio-data.json',
    skills: 'data/skills-data.json'
  };
  const ASSET_DIR = 'assets/img/portfolio/';
  const CATEGORY_ORDER = ['design', '3ddesign', 'web', 'mobile', 'video', 'photo'];
  const CATEGORY_LABELS = { design: 'Design', '3ddesign': '3D Design', web: 'Web', mobile: 'Mobile', video: 'Video', photo: 'Photo' };
  const MEDIA_TYPES = ['image', 'video', 'youtube', 'drive', 'instagram'];
  const MEDIA_LABELS = { image: 'Gambar', video: 'Video lokal', youtube: 'YouTube', drive: 'Google Drive', instagram: 'Instagram' };
  const MEDIA_ICONS = { image: 'bi-image', video: 'bi-camera-reels', youtube: 'bi-youtube', drive: 'bi-google', instagram: 'bi-instagram' };
  const SKILL_ICON_FALLBACK = 'bi-stars';
  const GH_DEFAULTS = { owner: 'Muhirabazram', repo: 'muhirabazram.github.io', branch: 'main' };
  const STORAGE_KEYS = {
    owner: 'mira_gh_owner', repo: 'mira_gh_repo', branch: 'mira_gh_branch',
    token: 'mira_gh_token', remember: 'mira_gh_remember', lastPublish: 'mira_last_publish',
    cvProfile: 'mira_cv_profile', cvMarkdown: 'mira_cv_markdown'
  };
  const TAB_META = {
    dashboard: { kicker: 'Overview', title: 'Dashboard', subtitle: 'Ringkasan kondisi portofolio dan status publikasi.' },
    projects: { kicker: 'Konten', title: 'Proyek', subtitle: 'Kelola studi kasus, media, dan metadata proyek portofolio.' },
    skills: { kicker: 'Konten', title: 'Keahlian', subtitle: 'Atur kategori kemampuan, alat, dan level penguasaan.' },
    analytics: { kicker: 'Insight', title: 'Analitik', subtitle: 'Pantau kunjungan situs dengan data agregat yang privasi-safe.' },
    cv: { kicker: 'Dokumen', title: 'Generator CV', subtitle: 'Buat, edit, dan unduh CV dari data portofolio secara lokal di browser.' },
    settings: { kicker: 'Sistem', title: 'Pengaturan', subtitle: 'Koneksi GitHub, publikasi atomik, backup, dan keamanan.' }
  };
  const CV_OWNER = {
    name: 'Muhammad Irfan Abdul Aziz Ramdani',
    email: 'muhammadirfanaar@gmail.com',
    site: 'https://muhirabazram.github.io/',
    location: 'Bandung, West Java, Indonesia',
    socials: [
      { label: 'GitHub', url: 'https://github.com/Muhirabazram' },
      { label: 'LinkedIn', url: 'https://www.linkedin.com/in/muhammad-irfan-abdul-aziz-ramdani-657498261/' },
      { label: 'Instagram', url: 'https://www.instagram.com/muhirabazram/' },
      { label: 'YouTube', url: 'https://www.youtube.com/@muhirabazram' }
    ]
  };
  const CV_FEATURED_ORDER = ['babakaran-sate', 'jobportal', 'kartini-poster', 'red-gaming-room', 'kemasdulu'];
  const CV_COPY = {
    id: {
      role: 'Web & Mobile Developer · Creative Technologist',
      summary: 'Mahasiswa Teknik Informatika STMIK Bandung yang aktif mengembangkan aplikasi web, mobile, desain visual, 3D, dan produksi video. Terbiasa bekerja dalam tim, cepat mempelajari teknologi baru, dan fokus menghasilkan karya yang rapi serta fungsional.',
      summaryLabel: 'Ringkasan Profil', education: 'Pendidikan', experience: 'Pengalaman & Organisasi',
      certificates: 'Sertifikat & Penghargaan', projects: 'Proyek Pilihan', skills: 'Keahlian & Perangkat',
      contact: 'Kontak', notFilled: '(belum diisi)', school: 'Nama sekolah / institusi', year: 'Tahun',
      roleBlank: 'Posisi / Peran', orgBlank: 'Nama organisasi / perusahaan', descBlank: 'Deskripsi singkat',
      levels: [
        { key: 'SD', label: 'SD' },
        { key: 'SMP', label: 'SMP' },
        { key: 'SMA', label: 'SMA / SMK' },
        { key: 'PT', label: 'Perguruan Tinggi (S1 / D3)' }
      ]
    },
    en: {
      role: 'Web & Mobile Developer · Creative Technologist',
      summary: 'Informatics student at STMIK Bandung working across web and mobile development, visual design, 3D, and video production. Comfortable collaborating in teams, quick to learn new tools, and focused on polished, functional results.',
      summaryLabel: 'Profile Summary', education: 'Education', experience: 'Experience & Organizations',
      certificates: 'Certificates & Awards', projects: 'Selected Projects', skills: 'Skills & Tools',
      contact: 'Contact', notFilled: '(not filled yet)', school: 'School / institution name', year: 'Year',
      roleBlank: 'Role / Position', orgBlank: 'Organization / company', descBlank: 'Short description',
      levels: [
        { key: 'SD', label: 'Primary School (SD)' },
        { key: 'SMP', label: 'Junior High (SMP)' },
        { key: 'SMA', label: 'Senior High / Vocational' },
        { key: 'PT', label: 'University (B.Sc / Diploma)' }
      ]
    }
  };

  /* ------------------------------------------------------------------------
     Small utilities
     ------------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function str(value) { return value == null ? '' : String(value); }
  function deepClone(obj) { return JSON.parse(JSON.stringify(obj)); }
  function debounce(fn, wait = 200) {
    let t = null;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
  }
  function slugify(value) {
    return str(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').replace(/-{2,}/g, '-');
  }
  function splitComma(value) {
    return str(value).split(',').map((s) => s.trim()).filter(Boolean);
  }
  function uniqueList(list, caseInsensitive = true) {
    const seen = new Set();
    const out = [];
    (Array.isArray(list) ? list : []).forEach((item) => {
      const value = str(item).trim();
      if (!value) return;
      const key = caseInsensitive ? value.toLowerCase() : value;
      if (seen.has(key)) return;
      seen.add(key);
      out.push(value);
    });
    return out;
  }
  function todayISO() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }
  function normalizeDate(value) {
    const s = str(value).trim();
    const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : '';
  }
  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  }
  function formatDateId(iso) {
    const value = normalizeDate(iso);
    if (!value) return '—';
    const d = new Date(`${value}T00:00:00`);
    if (Number.isNaN(d.getTime())) return value;
    try { return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(d); }
    catch { return value; }
  }
  function formatDateTime(value) {
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    try { return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d); }
    catch { return d.toLocaleString(); }
  }
  function formatNumber(n) {
    try { return new Intl.NumberFormat('id-ID').format(Number(n) || 0); } catch { return String(Number(n) || 0); }
  }
  function isValidHttpUrl(value) {
    try { const u = new URL(str(value).trim()); return u.protocol === 'http:' || u.protocol === 'https:'; }
    catch { return false; }
  }
  function isLocalAssetPath(value) {
    const v = str(value).trim();
    return /^assets\/[A-Za-z0-9._~/-]+$/i.test(v) && !v.includes('//') && !v.includes('..');
  }
  function hostLabel(value) {
    try { return new URL(str(value)).hostname.replace(/^www\./, ''); } catch { return ''; }
  }
  function basename(path) {
    const clean = str(path).split('?')[0].split('#')[0];
    return clean.substring(clean.lastIndexOf('/') + 1) || clean;
  }
  function safeGetJson(key) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch { return null; }
  }
  function safeSetJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
  }
  function safeIcon(icon) {
    const value = str(icon).trim();
    return /^bi-[a-z0-9-]+$/.test(value) ? value : SKILL_ICON_FALLBACK;
  }
  function utf8ToBase64(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }
  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
      reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
      reader.readAsDataURL(blob);
    });
  }
  function downloadTextFile(filename, content, mime = 'application/json') {
    const blob = new Blob([content], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  function timestampSlug() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  }

  /* ------------------------------------------------------------------------
     State
     ------------------------------------------------------------------------ */
  const state = {
    user: null,
    initializing: false,
    loaded: false,
    firebaseReady: false,
    db: null,
    tab: 'dashboard',
    projects: [],
    skills: [],
    baseline: { projects: '[]', skills: '[]', label: 'Belum dimuat', loadedAt: null },
    dirty: { projects: false, skills: false },
    pendingAssets: new Map(),   // path -> { blob, url, size, originalSize }
    assetPreviews: new Map(),   // path -> object URL (already published this session)
    editor: { open: false, isNew: false, originalId: null, draft: null, baseSnapshot: '', previewMode: 'card', isDirty: false },
    list: { query: '', category: 'all' },
    gh: { owner: GH_DEFAULTS.owner, repo: GH_DEFAULTS.repo, branch: GH_DEFAULTS.branch, token: '', remember: false },
    remoteBase: null,
    publishBusy: false,
    lastPublish: null,
    analytics: { loaded: false, loading: false, error: null, logs: [], range: 30, lang: 'all', charts: {}, updatedAt: null },
    cv: { initialized: false, saveTimer: null },
    confirmResolver: null,
    idleTimer: null,
    activityBound: false,
    lastActivityWrite: 0,
    bootTimer: null
  };

  /* ------------------------------------------------------------------------
     Data schema helpers
     ------------------------------------------------------------------------ */
  function cleanProject(raw) {
    const p = raw && typeof raw === 'object' ? raw : {};
    const categories = uniqueList(Array.isArray(p.categories) ? p.categories.map(str) : []).filter((c) => CATEGORY_ORDER.includes(c));
    const mediaType = MEDIA_TYPES.includes(p.media_type) ? p.media_type : 'image';
    return {
      id: str(p.id).trim(),
      title_en: str(p.title_en).trim(),
      title_id: str(p.title_id).trim(),
      desc_en: str(p.desc_en).trim(),
      desc_id: str(p.desc_id).trim(),
      detailed_desc_en: str(p.detailed_desc_en).trim(),
      detailed_desc_id: str(p.detailed_desc_id).trim(),
      categories,
      tools: uniqueList(Array.isArray(p.tools) ? p.tools : []),
      tags: uniqueList(Array.isArray(p.tags) ? p.tags : []),
      date: normalizeDate(p.date),
      featured: Boolean(p.featured),
      thumbnail: str(p.thumbnail).trim(),
      media_type: mediaType,
      media_url: str(p.media_url).trim(),
      gallery: uniqueList(Array.isArray(p.gallery) ? p.gallery.map(str) : [], false),
      project_url: str(p.project_url).trim()
    };
  }

  function cleanSkillCategory(raw) {
    const c = raw && typeof raw === 'object' ? raw : {};
    const items = (Array.isArray(c.items) ? c.items : []).map((it) => ({
      name: str(it && it.name).trim()
    })).filter((it) => it.name);
    return {
      id: str(c.id).trim(),
      title_en: str(c.title_en).trim(),
      title_id: str(c.title_id).trim(),
      icon: safeIcon(c.icon),
      items
    };
  }

  function serializeProjects(list = state.projects) {
    return `${JSON.stringify((list || []).map(cleanProject), null, 2)}\n`;
  }
  function serializeSkills(list = state.skills) {
    return `${JSON.stringify((list || []).map(cleanSkillCategory), null, 2)}\n`;
  }
  function makeNewProject() {
    return cleanProject({ date: todayISO(), media_type: 'image' });
  }
  function findProject(id) {
    return state.projects.find((p) => p.id === id);
  }
  function uniqueProjectId(base) {
    const seed = slugify(base) || 'proyek';
    let candidate = seed;
    let n = 2;
    while (state.projects.some((p) => p.id === candidate)) candidate = `${seed}-${n++}`;
    return candidate;
  }

  /* ------------------------------------------------------------------------
     Asset caches & dirty state
     ------------------------------------------------------------------------ */
  function assetPreviewSrc(path) {
    const value = str(path).trim();
    if (!value) return '';
    if (state.pendingAssets.has(value)) return state.pendingAssets.get(value).url;
    if (state.assetPreviews.has(value)) return state.assetPreviews.get(value);
    return value;
  }
  function projectAssetPaths(list) {
    const paths = new Set();
    (list || []).forEach((p) => {
      [p.thumbnail, p.media_url, ...(p.gallery || [])].forEach((v) => {
        if (typeof v === 'string' && v.trim() && !/^https?:\/\//i.test(v)) paths.add(v.trim());
      });
    });
    return paths;
  }
  function committedPendingCount() {
    const refs = projectAssetPaths(state.projects);
    let count = 0;
    state.pendingAssets.forEach((_, path) => { if (refs.has(path)) count += 1; });
    return count;
  }
  function prunePending() {
    const refs = projectAssetPaths(state.projects);
    if (state.editor.open && state.editor.draft) {
      const d = state.editor.draft;
      [d.thumbnail, d.media_url, ...(d.gallery || [])].forEach((v) => {
        if (typeof v === 'string' && v.trim() && !/^https?:\/\//i.test(v)) refs.add(v.trim());
      });
    }
    Array.from(state.pendingAssets.keys()).forEach((path) => {
      if (!refs.has(path)) {
        const asset = state.pendingAssets.get(path);
        if (asset && asset.url) URL.revokeObjectURL(asset.url);
        state.pendingAssets.delete(path);
      }
    });
  }
  function clearAssetCaches() {
    state.pendingAssets.forEach((asset) => { if (asset.url) URL.revokeObjectURL(asset.url); });
    state.assetPreviews.forEach((url) => { if (url) URL.revokeObjectURL(url); });
    state.pendingAssets.clear();
    state.assetPreviews.clear();
  }
  function setPendingAsset(path, blob, originalSize = 0) {
    const existing = state.pendingAssets.get(path);
    if (existing && existing.url) URL.revokeObjectURL(existing.url);
    state.pendingAssets.set(path, { blob, url: URL.createObjectURL(blob), size: blob.size, originalSize });
  }
  function recomputeDirty(render = true) {
    state.dirty.projects = serializeProjects(state.projects) !== state.baseline.projects || committedPendingCount() > 0;
    state.dirty.skills = serializeSkills(state.skills) !== state.baseline.skills;
    if (render) renderDirtyIndicators();
  }
  function hasAnyChanges() {
    return state.dirty.projects || state.dirty.skills || committedPendingCount() > 0;
  }

  /* ------------------------------------------------------------------------
     Dialogs & toast
     ------------------------------------------------------------------------ */
  function syncModalState() {
    document.body.classList.toggle('modal-open', Boolean(document.querySelector('dialog[open]')));
  }
  function openDialog(dialog) {
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    syncModalState();
  }
  function closeDialog(dialog, value) {
    if (!dialog) return;
    if (dialog.open) dialog.close(value);
    syncModalState();
  }
  function askConfirm({ title = 'Konfirmasi', html = '', confirmLabel = 'Lanjutkan', cancelLabel = 'Batal', danger = false, hideCancel = false, icon = null } = {}) {
    const dlg = $('#confirmDialog');
    $('#confirmTitle').textContent = title;
    $('#confirmMessage').innerHTML = html;
    const iconBox = $('#confirmIcon');
    iconBox.className = `adm-dialog-icon${danger ? ' is-danger' : ''}`;
    iconBox.innerHTML = `<i class="bi ${esc(icon || (danger ? 'bi-exclamation-triangle-fill' : 'bi-question-lg'))}"></i>`;
    const cancelBtn = $('#confirmCancelBtn');
    const okBtn = $('#confirmOkBtn');
    cancelBtn.hidden = hideCancel;
    cancelBtn.textContent = cancelLabel;
    okBtn.textContent = confirmLabel;
    okBtn.className = `adm-btn ${danger ? 'adm-btn--danger' : 'adm-btn--primary'}`;
    return new Promise((resolve) => {
      if (state.confirmResolver) {
        const prev = state.confirmResolver;
        state.confirmResolver = null;
        prev(false);
      }
      if (dlg.open) dlg.close('cancel');
      state.confirmResolver = resolve;
      openDialog(dlg);
    });
  }
  function showAlert({ title = 'Informasi', html = '', confirmLabel = 'Tutup', icon = 'bi-info-circle-fill' } = {}) {
    return askConfirm({ title, html, confirmLabel, hideCancel: true, icon });
  }
  function toast(message, type = 'info', duration = 3800) {
    const region = $('#toastRegion');
    if (!region) return;
    const icons = { success: 'bi-check-circle-fill', error: 'bi-exclamation-octagon-fill', warn: 'bi-exclamation-triangle-fill', info: 'bi-info-circle-fill' };
    const el = document.createElement('div');
    el.className = `adm-toast adm-toast--${type}`;
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = `<i class="bi ${icons[type] || icons.info}"></i><span>${esc(message)}</span>`;
    while (region.children.length >= 4) region.firstElementChild?.remove();
    region.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-visible'));
    setTimeout(() => {
      el.classList.remove('is-visible');
      setTimeout(() => el.remove(), 280);
    }, duration);
  }
  function setButtonLoading(btn, loading) {
    if (!btn) return;
    btn.classList.toggle('is-loading', Boolean(loading));
    btn.disabled = Boolean(loading);
  }

  /* ------------------------------------------------------------------------
     Storage config & GitHub client
     ------------------------------------------------------------------------ */
  function migrateLegacyStorage() {
    try {
      const legacyToken = localStorage.getItem('github_token');
      if (legacyToken && !localStorage.getItem(STORAGE_KEYS.token) && !sessionStorage.getItem(STORAGE_KEYS.token)) {
        sessionStorage.setItem(STORAGE_KEYS.token, legacyToken);
      }
      const map = { github_username: STORAGE_KEYS.owner, github_repo: STORAGE_KEYS.repo, github_branch: STORAGE_KEYS.branch };
      Object.keys(map).forEach((oldKey) => {
        const val = localStorage.getItem(oldKey);
        if (val && !localStorage.getItem(map[oldKey])) localStorage.setItem(map[oldKey], val);
        localStorage.removeItem(oldKey);
      });
      localStorage.removeItem('github_token');
    } catch { /* ignore */ }
  }
  function loadGhConfig() {
    let remember = false;
    let token = '';
    try {
      const localToken = localStorage.getItem(STORAGE_KEYS.token) || '';
      const sessionToken = sessionStorage.getItem(STORAGE_KEYS.token) || '';
      if (localToken) { token = localToken; remember = true; }
      else token = sessionToken;
    } catch { /* ignore */ }
    state.gh = {
      owner: safeGetText(STORAGE_KEYS.owner) || GH_DEFAULTS.owner,
      repo: safeGetText(STORAGE_KEYS.repo) || GH_DEFAULTS.repo,
      branch: safeGetText(STORAGE_KEYS.branch) || GH_DEFAULTS.branch,
      token,
      remember
    };
    try { state.lastPublish = safeGetJson(STORAGE_KEYS.lastPublish); } catch { state.lastPublish = null; }
  }
  function safeGetText(key) {
    try { return localStorage.getItem(key) || ''; } catch { return ''; }
  }
  function validateGhConfig({ owner, repo, branch }) {
    const errors = [];
    if (!owner) errors.push('Pemilik repositori wajib diisi.');
    else if (!/^[A-Za-z0-9-]+$/.test(owner)) errors.push('Nama pemilik hanya boleh huruf, angka, dan tanda hubung.');
    if (!repo) errors.push('Nama repositori wajib diisi.');
    else if (!/^[A-Za-z0-9._-]+$/.test(repo)) errors.push('Nama repositori mengandung karakter yang tidak valid.');
    if (!branch) errors.push('Branch target wajib diisi.');
    else if (/\s/.test(branch)) errors.push('Nama branch tidak boleh mengandung spasi.');
    return errors;
  }
  function saveGhConfigFromForm(showToast = true) {
    const owner = $('#ghOwner').value.trim();
    const repo = $('#ghRepo').value.trim();
    const branch = $('#ghBranch').value.trim();
    const token = $('#ghToken').value.trim();
    const remember = $('#ghRemember').checked;
    const errors = validateGhConfig({ owner, repo, branch });
    if (errors.length) {
      if (showToast) toast(errors[0], 'error');
      return false;
    }
    const prev = { ...state.gh };
    try {
      localStorage.setItem(STORAGE_KEYS.owner, owner);
      localStorage.setItem(STORAGE_KEYS.repo, repo);
      localStorage.setItem(STORAGE_KEYS.branch, branch);
      localStorage.setItem(STORAGE_KEYS.remember, remember ? '1' : '0');
      if (remember) {
        if (token) localStorage.setItem(STORAGE_KEYS.token, token); else localStorage.removeItem(STORAGE_KEYS.token);
        sessionStorage.removeItem(STORAGE_KEYS.token);
      } else {
        if (token) sessionStorage.setItem(STORAGE_KEYS.token, token); else sessionStorage.removeItem(STORAGE_KEYS.token);
        localStorage.removeItem(STORAGE_KEYS.token);
      }
    } catch { /* storage unavailable */ }
    state.gh = { owner, repo, branch, token, remember };
    const targetChanged = prev.owner !== owner || prev.repo !== repo || prev.branch !== branch;
    if (targetChanged || prev.token !== token) state.remoteBase = null;
    renderSettings();
    renderDirtyIndicators();
    if (showToast) {
      toast(remember
        ? 'Konfigurasi GitHub disimpan. Token diingat di perangkat ini.'
        : 'Konfigurasi GitHub disimpan. Token hanya tersimpan selama sesi tab ini.', 'success');
    }
    if (targetChanged || prev.token !== token) captureRemoteBaseline({ silent: true });
    return true;
  }

  function encodePath(path) {
    return str(path).split('/').map(encodeURIComponent).join('/');
  }
  function refPath(branch = state.gh.branch) {
    return `heads/${str(branch).split('/').map(encodeURIComponent).join('/')}`;
  }
  function ghRepoPath(owner = state.gh.owner, repo = state.gh.repo) {
    return `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  }
  async function ghFetch(path, { method = 'GET', body = null, token = state.gh.token, raw = false, auth = true } = {}) {
    const headers = {
      'Accept': raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    };
    if (auth && token) headers.Authorization = `Bearer ${token}`;
    let res;
    try {
      res = await fetch(`https://api.github.com${path}`, {
        method,
        headers,
        body: body == null ? undefined : JSON.stringify(body)
      });
    } catch (cause) {
      const err = new Error('Tidak dapat terhubung ke api.github.com. Periksa koneksi internet Anda.');
      err.status = 0; err.cause = cause;
      throw err;
    }
    if (!res.ok) {
      let message = '';
      try { const data = await res.json(); message = data && data.message ? data.message : ''; } catch { /* ignore */ }
      const err = new Error(message || `GitHub API error (${res.status})`);
      err.status = res.status;
      err.details = message;
      throw err;
    }
    if (raw) return res.text();
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }
  function explainGhError(err) {
    const status = err && err.status;
    const detail = err && (err.details || err.message) ? (err.details || err.message) : '';
    switch (status) {
      case 401: return 'Token tidak valid atau sudah kedaluwarsa. Periksa kembali PAT fine-grained Anda.';
      case 403: return `Akses ditolak GitHub. Pastikan token memiliki izin Contents: Read and write untuk repositori ini, atau coba lagi nanti bila terkena rate limit.${detail ? ` (${detail})` : ''}`;
      case 404: return 'Repositori, branch, atau berkas tidak ditemukan. Periksa kepemilikan, nama repo, nama branch, dan izin token.';
      case 409: return 'Terjadi konflik dengan perubahan terbaru di repositori.';
      case 422: return `GitHub menolak pembaruan (biasanya karena konflik perubahan atau validasi).${detail ? ` ${detail}` : ''}`;
      case 0: return err.message || 'Tidak dapat terhubung ke GitHub.';
      default: return detail || (err && err.message) || 'Terjadi kesalahan saat menghubungi GitHub.';
    }
  }
  async function getRemoteFileMeta(path, branch = state.gh.branch, token = state.gh.token) {
    try {
      const data = await ghFetch(`${ghRepoPath()}/contents/${encodePath(path)}?ref=${encodeURIComponent(branch)}`, { token });
      return { sha: data.sha, size: data.size, path: data.path };
    } catch (err) {
      if (err.status === 404) return null;
      throw err;
    }
  }
  async function getRemoteFileRaw(path, branch = state.gh.branch, token = state.gh.token) {
    try {
      return await ghFetch(`${ghRepoPath()}/contents/${encodePath(path)}?ref=${encodeURIComponent(branch)}`, { token, raw: true });
    } catch (err) {
      if (err.status === 404) return null;
      throw err;
    }
  }
  async function captureRemoteBaseline({ silent = true } = {}) {
    const { owner, repo, branch, token } = state.gh;
    if (!owner || !repo || !branch) return false;
    try {
      const ref = await ghFetch(`${ghRepoPath(owner, repo)}/git/ref/${refPath(branch)}`, { token });
      const [pm, sm] = await Promise.all([
        getRemoteFileMeta(DATA_PATHS.projects, branch, token),
        getRemoteFileMeta(DATA_PATHS.skills, branch, token)
      ]);
      if (state.gh.owner !== owner || state.gh.repo !== repo || state.gh.branch !== branch) return false;
      state.remoteBase = {
        owner, repo, branch,
        commitSha: ref.object.sha,
        files: { [DATA_PATHS.projects]: pm ? pm.sha : null, [DATA_PATHS.skills]: sm ? sm.sha : null },
        capturedAt: Date.now()
      };
      renderSettings();
      if (state.tab === 'dashboard') renderDashboard();
      if (!silent) toast('Basis remote berhasil diperbarui.', 'success');
      return true;
    } catch (err) {
      if (!silent) toast(`Gagal membaca status remote: ${explainGhError(err)}`, 'error');
      return false;
    }
  }
  function currentRemoteBaseForTarget() {
    const base = state.remoteBase;
    if (!base) return null;
    if (base.owner !== state.gh.owner || base.repo !== state.gh.repo || base.branch !== state.gh.branch) return null;
    return base;
  }

  async function testGithubConnection() {
    const owner = $('#ghOwner').value.trim();
    const repo = $('#ghRepo').value.trim();
    const branch = $('#ghBranch').value.trim();
    const token = $('#ghToken').value.trim();
    const errors = validateGhConfig({ owner, repo, branch });
    if (errors.length) { renderGhStatus('error', 'Konfigurasi belum lengkap', errors[0]); toast(errors[0], 'error'); return; }
    const btn = $('#btnTestGithub');
    setButtonLoading(btn, true);
    renderGhStatus('info', 'Menghubungi GitHub…', `Memeriksa repositori ${owner}/${repo} dan branch ${branch}.`);
    try {
      const repoData = await ghFetch(ghRepoPath(owner, repo), { token });
      const refData = await ghFetch(`${ghRepoPath(owner, repo)}/git/ref/${refPath(branch)}`, { token });
      const commitSha = refData.object.sha;
      let commitLine = `Commit terakhir: ${commitSha.slice(0, 7)}`;
      try {
        const commit = await ghFetch(`${ghRepoPath(owner, repo)}/git/commits/${commitSha}`, { token });
        const msg = str(commit.message || '').split('\n')[0];
        const date = commit.author && commit.author.date ? formatDateTime(commit.author.date) : '';
        if (msg) commitLine += ` — ${msg}`;
        if (date) commitLine += ` (${date})`;
      } catch { /* commit message optional */ }
      const canPush = repoData.permissions ? Boolean(repoData.permissions.push) : null;
      const lines = [
        `Repositori terdeteksi: ${repoData.full_name}${repoData.private ? ' (private)' : ' (public)'}.`,
        commitLine
      ];
      let title = 'Koneksi berhasil';
      let type = 'ok';
      if (!token) {
        type = 'info';
        title = 'Koneksi baca berhasil — token belum diisi';
        lines.push('Publikasi memerlukan GitHub Personal Access Token (fine-grained) dengan izin Contents: Read and write.');
      } else if (canPush === false) {
        type = 'info';
        title = 'Terhubung, tetapi izin tulis belum terdeteksi';
        lines.push('Token tampaknya hanya bisa membaca. Pastikan izin Contents disetel Read and write untuk repositori ini.');
      } else {
        lines.push('Token aktif dan siap untuk publikasi atomik.');
      }
      renderGhStatus(type, title, lines.join(' '));
      toast('Tes koneksi GitHub selesai.', type === 'ok' ? 'success' : 'info');
    } catch (err) {
      renderGhStatus('error', 'Koneksi gagal', explainGhError(err));
      toast('Tes koneksi gagal. Periksa detail di panel status.', 'error');
    } finally {
      setButtonLoading(btn, false);
    }
  }
  function renderGhStatus(type, title, text) {
    const box = $('#ghStatus');
    if (!box) return;
    if (!title) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.className = `adm-gh-status is-${type}`;
    const icon = type === 'ok' ? 'bi-check-circle-fill' : type === 'error' ? 'bi-exclamation-octagon-fill' : 'bi-info-circle-fill';
    box.innerHTML = `<strong><i class="bi ${icon}"></i>${esc(title)}</strong><span>${esc(text)}</span>`;
  }

  /* ------------------------------------------------------------------------
     Publish plan & atomic Git Data API flow
     ------------------------------------------------------------------------ */
  function buildPublishPlan() {
    const plan = { files: [], assets: [] };
    if (state.dirty.projects) {
      plan.files.push({ path: DATA_PATHS.projects, label: 'Data proyek', meta: `${state.projects.length} proyek`, content: serializeProjects(state.projects) });
    }
    if (state.dirty.skills) {
      plan.files.push({ path: DATA_PATHS.skills, label: 'Data keahlian', meta: `${state.skills.length} kategori`, content: serializeSkills(state.skills) });
    }
    const refs = projectAssetPaths(state.projects);
    state.pendingAssets.forEach((asset, path) => {
      if (refs.has(path)) plan.assets.push({ path, blob: asset.blob, size: asset.size, originalSize: asset.originalSize });
    });
    return plan;
  }
  function buildCommitMessage(plan) {
    const parts = [];
    if (plan.files.some((f) => f.path === DATA_PATHS.projects)) parts.push('data proyek');
    if (plan.files.some((f) => f.path === DATA_PATHS.skills)) parts.push('keahlian');
    if (plan.assets.length) parts.push(`${plan.assets.length} aset gambar`);
    return `admin: perbarui ${parts.join(', ') || 'portofolio'}`;
  }
  function openPublishDialog() {
    if (state.publishBusy) return;
    if (state.editor.open && state.editor.isDirty) {
      toast('Simpan atau batalkan perubahan di editor proyek terlebih dahulu sebelum publikasi.', 'warn', 4600);
      return;
    }
    if (!state.gh.owner || !state.gh.repo || !state.gh.branch) {
      toast('Lengkapi konfigurasi repositori GitHub terlebih dahulu.', 'warn');
      switchTab('settings');
      return;
    }
    if (!state.gh.token) {
      toast('Token GitHub belum diisi. Publikasi memerlukan PAT fine-grained dengan izin Contents: Read and write.', 'warn', 5200);
      switchTab('settings');
      const input = $('#ghToken');
      if (input) { input.focus(); input.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      return;
    }
    const plan = buildPublishPlan();
    if (!plan.files.length && !plan.assets.length) {
      toast('Tidak ada perubahan yang perlu dipublikasikan.', 'info');
      return;
    }
    const items = [];
    plan.files.forEach((f) => items.push(`<div class="adm-publish-item"><i class="bi bi-file-earmark-json"></i><code>${esc(f.path)}</code><span>${esc(f.meta)}</span></div>`));
    if (plan.assets.length) {
      const preview = plan.assets.slice(0, 5).map((a) => basename(a.path)).join(', ');
      const more = plan.assets.length > 5 ? `, +${plan.assets.length - 5} lainnya` : '';
      items.push(`<div class="adm-publish-item"><i class="bi bi-images"></i><code>${esc(preview + more)}</code><span>${plan.assets.length} aset</span></div>`);
    }
    const summary = $('#publishSummary');
    summary.innerHTML = `
      <div class="adm-publish-target"><span>Target:</span><strong>${esc(state.gh.owner)}/${esc(state.gh.repo)}</strong><span>· branch</span><strong>${esc(state.gh.branch)}</strong></div>
      <div class="adm-publish-list">${items.join('')}</div>
      <p>Semua berkas di atas akan dikirim sebagai <strong>satu commit atomik</strong> melalui GitHub Git Data API. Jika branch berubah di tempat lain sejak basis remote dimuat, publikasi dibatalkan otomatis agar tidak menimpa perubahan lain.</p>
      <p>Setelah berhasil, GitHub Pages biasanya memperbarui situs dalam <strong>±1 menit</strong>.</p>`;
    openDialog($('#publishDialog'));
  }
  function setPublishDialogBusy(busy) {
    const confirmBtn = $('#publishConfirmBtn');
    const cancelBtn = $('#publishCancelBtn');
    if (confirmBtn) { confirmBtn.classList.toggle('is-loading', busy); confirmBtn.disabled = busy; }
    if (cancelBtn) cancelBtn.disabled = busy;
    const label = $('#publishConfirmLabel');
    if (label) label.textContent = busy ? 'Mempublikasikan…' : 'Publikasikan Sekarang';
  }
  async function executePublish() {
    if (state.publishBusy) return;
    state.publishBusy = true;
    setPublishDialogBusy(true);
    renderDirtyIndicators();
    let dialogClosed = false;
    try {
      const plan = buildPublishPlan();
      if (!plan.files.length && !plan.assets.length) {
        closeDialog($('#publishDialog')); dialogClosed = true;
        toast('Tidak ada perubahan untuk dipublikasikan.', 'info');
        return;
      }
      const { owner, repo, branch, token } = state.gh;
      if (!token) throw new Error('Token GitHub belum diisi. Buka Pengaturan untuk mengisi token.');
      const repoPath = ghRepoPath(owner, repo);

      // 1. Latest ref on remote + conflict detection against the captured baseline
      const ref = await ghFetch(`${repoPath}/git/ref/${refPath(branch)}`, { token });
      const latestCommitSha = ref.object.sha;
      let base = currentRemoteBaseForTarget();
      let conflictPaths = [];
      if (base) {
        if (base.commitSha !== latestCommitSha) {
          const changedPaths = plan.files.map((f) => f.path);
          const metas = await Promise.all(changedPaths.map((path) => getRemoteFileMeta(path, branch, token)));
          changedPaths.forEach((path, i) => {
            const currentSha = metas[i] ? metas[i].sha : null;
            const baseSha = base.files ? (base.files[path] ?? null) : null;
            if (currentSha !== baseSha) conflictPaths.push(path);
          });
        }
      } else {
        // No baseline captured yet: fetch it now so this publish has a consistent parent tree reference
        await captureRemoteBaseline({ silent: true });
        base = currentRemoteBaseForTarget();
        if (base && base.commitSha !== latestCommitSha) {
          const changedPaths = plan.files.map((f) => f.path);
          const metas = await Promise.all(changedPaths.map((path) => getRemoteFileMeta(path, branch, token)));
          changedPaths.forEach((path, i) => {
            const currentSha = metas[i] ? metas[i].sha : null;
            const baseSha = base.files ? (base.files[path] ?? null) : null;
            if (currentSha !== baseSha) conflictPaths.push(path);
          });
        }
      }
      if (conflictPaths.length) {
        const err = new Error('Konflik remote terdeteksi.');
        err.code = 'conflict';
        err.paths = conflictPaths;
        throw err;
      }

      // 2. Parent commit -> base tree
      const baseCommit = await ghFetch(`${repoPath}/git/commits/${latestCommitSha}`, { token });
      const baseTreeSha = baseCommit.tree.sha;

      // 3. Create blobs for changed JSON + pending assets
      const treeEntries = [];
      const newFileShas = {};
      for (const file of plan.files) {
        const blob = await ghFetch(`${repoPath}/git/blobs`, { method: 'POST', token, body: { content: utf8ToBase64(file.content), encoding: 'base64' } });
        treeEntries.push({ path: file.path, mode: '100644', type: 'blob', sha: blob.sha });
        newFileShas[file.path] = blob.sha;
      }
      for (const asset of plan.assets) {
        const b64 = await blobToBase64(asset.blob);
        const blob = await ghFetch(`${repoPath}/git/blobs`, { method: 'POST', token, body: { content: b64, encoding: 'base64' } });
        treeEntries.push({ path: asset.path, mode: '100644', type: 'blob', sha: blob.sha });
      }

      // 4. Build one tree on top of remote tree
      const tree = await ghFetch(`${repoPath}/git/trees`, { method: 'POST', token, body: { base_tree: baseTreeSha, tree: treeEntries } });

      // 5. Commit + fast-forward the branch ref atomically
      const message = buildCommitMessage(plan);
      const commit = await ghFetch(`${repoPath}/git/commits`, { method: 'POST', token, body: { message, tree: tree.sha, parents: [latestCommitSha] } });
      try {
        await ghFetch(`${repoPath}/git/refs/${refPath(branch)}`, { method: 'PATCH', token, body: { sha: commit.sha, force: false } });
      } catch (refErr) {
        if (refErr.status === 422 || refErr.status === 409) {
          const err = new Error('Branch berubah saat publikasi sedang diproses.');
          err.code = 'conflict';
          err.paths = plan.files.map((f) => f.path);
          throw err;
        }
        throw refErr;
      }

      // 6. Success bookkeeping
      for (const asset of plan.assets) {
        const pending = state.pendingAssets.get(asset.path);
        if (pending) {
          state.assetPreviews.set(asset.path, pending.url);
          state.pendingAssets.delete(asset.path);
        }
      }
      state.baseline.projects = serializeProjects(state.projects);
      state.baseline.skills = serializeSkills(state.skills);
      state.baseline.label = `Dipublikasikan ke ${owner}/${repo}@${branch}`;
      state.baseline.loadedAt = new Date();
      const files = { ...(base && base.files ? base.files : {}) };
      Object.keys(newFileShas).forEach((path) => { files[path] = newFileShas[path]; });
      state.remoteBase = { owner, repo, branch, commitSha: commit.sha, files, capturedAt: Date.now() };
      state.lastPublish = {
        sha: commit.sha, message, at: Date.now(), branch, owner, repo,
        url: `https://github.com/${owner}/${repo}/commit/${commit.sha}`
      };
      safeSetJson(STORAGE_KEYS.lastPublish, state.lastPublish);
      state.publishBusy = false;
      setPublishDialogBusy(false);
      closeDialog($('#publishDialog')); dialogClosed = true;
      prunePending();
      recomputeDirty(false);
      renderAll();
      renderGhStatus('ok', 'Publikasi berhasil', `Commit ${commit.sha.slice(0, 7)} dibuat di ${owner}/${repo}@${branch}. GitHub Pages akan memperbarui situs dalam ±1 menit.`);
      toast(`Publikasi berhasil — commit ${commit.sha.slice(0, 7)} dibuat. Perubahan situs biasanya tampil dalam ±1 menit.`, 'success', 5600);
    } catch (err) {
      if (!dialogClosed) { closeDialog($('#publishDialog')); dialogClosed = true; }
      if (err && err.code === 'conflict') {
        const paths = err.paths && err.paths.length ? err.paths.map((p) => `<code>${esc(p)}</code>`).join(', ') : 'berkas data';
        await showAlert({
          title: 'Konflik terdeteksi di remote',
          icon: 'bi-exclamation-triangle-fill',
          html: `<p>Branch GitHub berubah di tempat lain dan berkas berikut sudah berbeda dari basis yang dimuat: ${paths}.</p>
            <p>Publikasi dibatalkan agar tidak menimpa perubahan orang lain. <strong>Langkah aman:</strong> unduh backup draf Anda di Pengaturan, lalu pilih <strong>Muat data dari GitHub</strong> untuk mengambil versi terbaru sebelum menggabungkan kembali perubahan Anda.</p>`
        });
      } else {
        await showAlert({
          title: 'Publikasi gagal',
          icon: 'bi-exclamation-octagon-fill',
          html: `<p>${esc(explainGhError(err))}</p><p>Data draf Anda masih aman di panel ini. Perbaiki penyebabnya lalu coba publikasikan lagi, atau unduh backup terlebih dahulu di Pengaturan.</p>`
        });
      }
    } finally {
      state.publishBusy = false;
      setPublishDialogBusy(false);
      renderDirtyIndicators();
    }
  }

  /* ------------------------------------------------------------------------
     App shell, tabs & dirty indicators
     ------------------------------------------------------------------------ */
  function renderDirtyIndicators() {
    const any = hasAnyChanges();
    const editorDirty = state.editor.open && state.editor.isDirty;
    const publishBtn = $('#publishBtn');
    if (publishBtn) {
      publishBtn.disabled = state.publishBusy || !any;
      publishBtn.classList.toggle('is-loading', state.publishBusy);
    }
    const pubLabel = $('#publishBtnLabel');
    if (pubLabel) pubLabel.textContent = state.publishBusy ? 'Mempublikasikan…' : 'Publikasikan';
    const pill = $('#dirtyPill');
    if (pill) {
      const show = any || editorDirty;
      pill.hidden = !show;
      pill.classList.remove('is-clean');
      const text = $('#dirtyPillText');
      if (text) text.textContent = any ? 'Perubahan belum dipublikasikan' : 'Perubahan editor belum disimpan';
    }
    const navCount = $('#navCountProjects');
    if (navCount) navCount.textContent = String(state.projects.length);
    $$('[data-dirty-dot]').forEach((dot) => {
      const key = dot.getAttribute('data-dirty-dot');
      if (key === 'projects') dot.hidden = !state.dirty.projects;
      else if (key === 'skills') dot.hidden = !state.dirty.skills;
      else dot.hidden = true;
    });
    const ghostPublish = $('#btnPublishSettings');
    if (ghostPublish) ghostPublish.disabled = !any || state.publishBusy;
    const discardBtn = $('#btnDiscardChanges');
    if (discardBtn) discardBtn.disabled = !any;
    const savePublishBtn = $('#btnSaveGithub');
    if (savePublishBtn) savePublishBtn.disabled = state.publishBusy;
  }

  function updateTopbar() {
    const meta = TAB_META[state.tab] || TAB_META.dashboard;
    const k = $('#pageKicker'), t = $('#pageTitle'), s = $('#pageSubtitle');
    if (k) k.textContent = meta.kicker;
    if (t) t.textContent = meta.title;
    if (s) s.textContent = meta.subtitle;
    document.title = `${meta.title} — Studio Console`;
  }

  function switchTab(tab) {
    if (!TAB_META[tab]) return;
    state.tab = tab;
    closeSidebar();
    $$('.adm-nav-link').forEach((btn) => {
      const active = btn.getAttribute('data-tab') === tab;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
    });
    $$('.adm-panel').forEach((panel) => { panel.hidden = panel.getAttribute('data-panel') !== tab; });
    updateTopbar();
    renderDirtyIndicators();
    if (!state.loaded) return;
    if (tab === 'dashboard') renderDashboard();
    else if (tab === 'projects') { syncProjectsView(); renderProjectsList(); }
    else if (tab === 'skills') renderSkills();
    else if (tab === 'cv') renderCv();
    else if (tab === 'settings') renderSettings();
    else if (tab === 'analytics') {
      if (!state.analytics.loaded && !state.analytics.loading) loadAnalytics();
      else renderAnalytics();
    }
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch { /* ignore */ }
  }

  function openSidebar() {
    const app = $('#adminApp');
    if (!app) return;
    app.classList.add('sidebar-open');
    const toggle = $('#sidebarToggle');
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
  }
  function closeSidebar() {
    const app = $('#adminApp');
    if (!app) return;
    app.classList.remove('sidebar-open');
    const toggle = $('#sidebarToggle');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
  }

  function renderAll() {
    prunePending();
    recomputeDirty(false);
    renderDirtyIndicators();
    renderDashboard();
    syncProjectsView();
    renderProjectsList();
    renderSkills();
    renderSettings();
    if (state.tab === 'cv') renderCv();
    if (state.tab === 'analytics') renderAnalytics();
  }

  /* ------------------------------------------------------------------------
     Dashboard
     ------------------------------------------------------------------------ */
  function textSummaryList(ids) {
    const list = ids.filter(Boolean);
    if (!list.length) return '';
    const shown = list.slice(0, 3).join(', ');
    return list.length > 3 ? `${shown} +${list.length - 3} lainnya` : shown;
  }

  function computeHealthItems() {
    const items = [];
    const idLabel = (p) => p.id || '(tanpa ID)';

    const noThumb = state.projects.filter((p) => !p.thumbnail).map(idLabel);
    items.push({
      ok: noThumb.length === 0,
      label: noThumb.length ? `${noThumb.length} proyek tanpa thumbnail` : 'Semua proyek punya thumbnail',
      detail: noThumb.length ? textSummaryList(noThumb) : 'Kartu dan bento akan tampil utuh.'
    });

    const missingText = state.projects.filter((p) => !p.title_en || !p.title_id || !p.desc_en || !p.desc_id).map(idLabel);
    items.push({
      ok: missingText.length === 0,
      label: missingText.length ? `${missingText.length} proyek belum lengkap EN/ID` : 'Konten bilingual lengkap',
      detail: missingText.length ? `Periksa judul/deskripsi: ${textSummaryList(missingText)}` : 'Judul dan deskripsi singkat tersedia di dua bahasa.'
    });

    const badMedia = state.projects.filter((p) => {
      if (!p.media_url) return true;
      if (p.media_type === 'video') return !isValidHttpUrl(p.media_url) && !isLocalAssetPath(p.media_url);
      if (p.media_type !== 'image') return !isValidHttpUrl(p.media_url);
      return false;
    }).map(idLabel);
    items.push({
      ok: badMedia.length === 0,
      label: badMedia.length ? `${badMedia.length} proyek punya media utama bermasalah` : 'Media utama semua proyek valid',
      detail: badMedia.length ? textSummaryList(badMedia) : 'Path gambar, video lokal, atau URL embed terisi dengan benar.'
    });

    const badDate = state.projects.filter((p) => !/^\d{4}-\d{2}-\d{2}$/.test(p.date || '')).map(idLabel);
    const badId = state.projects.filter((p) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.id || '')).map(idLabel);
    items.push({
      ok: badDate.length === 0 && badId.length === 0,
      label: (badDate.length || badId.length) ? 'Format tanggal atau ID perlu dirapikan' : 'Format tanggal & ID valid',
      detail: (badDate.length || badId.length)
        ? [badDate.length ? `Tanggal: ${textSummaryList(badDate)}` : '', badId.length ? `ID: ${textSummaryList(badId)}` : ''].filter(Boolean).join(' · ')
        : 'Tanggal ISO YYYY-MM-DD dan slug huruf kecil konsisten.'
    });

    const seen = new Map();
    state.projects.forEach((p) => seen.set(p.id, (seen.get(p.id) || 0) + 1));
    const dups = Array.from(seen.entries()).filter(([, n]) => n > 1).map(([id]) => id || '(tanpa ID)');
    items.push({
      ok: dups.length === 0,
      label: dups.length ? `ID ganda terdeteksi: ${textSummaryList(dups)}` : 'ID proyek unik',
      detail: dups.length ? 'Setiap proyek harus memiliki ID unik agar tautan #project/<id> tidak bentrok.' : `${state.projects.length} proyek memiliki ID unik.`
    });

    const featured = state.projects.filter((p) => p.featured).length;
    items.push({
      ok: featured >= 1 && featured <= 5,
      label: featured === 0 ? 'Belum ada proyek unggulan' : (featured > 5 ? `${featured} proyek unggulan (bento memakai 5 pertama)` : `${featured} proyek unggulan aktif`),
      detail: featured === 0 ? 'Tandai 1–4 proyek sebagai unggulan agar bento “Karya pilihan” terisi.' : 'Bento unggulan dan prioritas hero mengikuti tanda bintang.'
    });

    return items;
  }

  function renderDashboard() {
    const statsHost = $('#dashStats');
    if (!statsHost) return;
    const totalProjects = state.projects.length;
    const featured = state.projects.filter((p) => p.featured).length;
    const usedCats = new Set();
    state.projects.forEach((p) => p.categories.forEach((c) => usedCats.add(c)));
    const skillItems = state.skills.reduce((sum, c) => sum + c.items.length, 0);
    const any = hasAnyChanges();
    const pendingCount = committedPendingCount();
    const changedParts = [];
    if (state.dirty.projects) changedParts.push('proyek');
    if (state.dirty.skills) changedParts.push('keahlian');
    if (pendingCount) changedParts.push(`${pendingCount} aset`);
    const lastPublishText = state.lastPublish && state.lastPublish.at ? `Terakhir: ${formatDateTime(state.lastPublish.at)}` : 'Belum ada publikasi dari perangkat ini';

    statsHost.innerHTML = `
      <article class="adm-stat">
        <span class="adm-stat-icon"><i class="bi bi-folder2-open"></i></span>
        <div class="adm-stat-copy">
          <span class="adm-stat-label">Total Proyek</span>
          <strong class="adm-stat-value">${formatNumber(totalProjects)}</strong>
          <span class="adm-stat-sub">${featured} proyek unggulan</span>
        </div>
      </article>
      <article class="adm-stat adm-stat--info">
        <span class="adm-stat-icon"><i class="bi bi-grid-3x3-gap"></i></span>
        <div class="adm-stat-copy">
          <span class="adm-stat-label">Disiplin Terpakai</span>
          <strong class="adm-stat-value">${usedCats.size}<span style="font-size:.6em;color:var(--text-soft);font-weight:500"> / 6</span></strong>
          <span class="adm-stat-sub">Design, 3D, Web, Mobile, Video, Photo</span>
        </div>
      </article>
      <article class="adm-stat">
        <span class="adm-stat-icon"><i class="bi bi-bar-chart-line-fill"></i></span>
        <div class="adm-stat-copy">
          <span class="adm-stat-label">Item Keahlian</span>
          <strong class="adm-stat-value">${formatNumber(skillItems)}</strong>
          <span class="adm-stat-sub">${state.skills.length} kategori keahlian</span>
        </div>
      </article>
      <article class="adm-stat ${any ? 'adm-stat--warn' : ''}">
        <span class="adm-stat-icon"><i class="bi ${any ? 'bi-cloud-arrow-up-fill' : 'bi-check2-circle'}"></i></span>
        <div class="adm-stat-copy">
          <span class="adm-stat-label">Status Draf</span>
          <strong class="adm-stat-value" style="font-size:1.3rem">${any ? 'Ada perubahan' : 'Bersih'}</strong>
          <span class="adm-stat-sub">${any ? `Menunggu publikasi: ${changedParts.join(', ')}` : lastPublishText}</span>
        </div>
      </article>`;

    // Health check
    const healthHost = $('#dashHealth');
    const healthBadge = $('#dashHealthBadge');
    const items = computeHealthItems();
    const warnings = items.filter((i) => !i.ok).length;
    if (healthBadge) {
      healthBadge.className = `adm-chip ${warnings ? 'adm-chip--warn' : 'adm-chip--success'}`;
      healthBadge.textContent = warnings ? `${warnings} perlu dicek` : 'Sehat';
    }
    if (healthHost) {
      healthHost.innerHTML = `<div class="adm-health-list">${items.map((it) => `
        <div class="adm-health-item ${it.ok ? 'is-ok' : 'is-warn'}">
          <span class="adm-health-icon"><i class="bi ${it.ok ? 'bi-check-lg' : 'bi-exclamation-triangle-fill'}"></i></span>
          <span class="adm-health-text"><strong>${esc(it.label)}</strong><span>${esc(it.detail)}</span></span>
        </div>`).join('')}</div>`;
    }

    // Recent projects
    const recentHost = $('#dashRecent');
    if (recentHost) {
      const recent = state.projects.slice().sort((a, b) => str(b.date).localeCompare(str(a.date)) || a.id.localeCompare(b.id)).slice(0, 5);
      if (!recent.length) {
        recentHost.innerHTML = `<div class="adm-empty-state" style="padding:26px 14px"><i class="bi bi-folder-plus"></i><h3>Belum ada proyek</h3><p>Tambahkan proyek pertama untuk mulai membangun portofolio.</p></div>`;
      } else {
        recentHost.innerHTML = recent.map((p) => {
          const src = assetPreviewSrc(p.thumbnail);
          return `<button type="button" class="adm-recent-item" data-open-project="${esc(p.id)}">
            <span class="adm-recent-thumb">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : `<span class="adm-avatar-fallback"><i class="bi bi-image"></i></span>`}</span>
            <span class="adm-recent-copy"><strong>${esc(p.title_id || p.title_en || p.id)}</strong><span>${esc(formatDateId(p.date))} · ${esc((p.categories[0] && CATEGORY_LABELS[p.categories[0]]) || 'Tanpa kategori')}</span></span>
            <i class="bi bi-chevron-right"></i>
          </button>`;
        }).join('');
      }
    }

    // Activity / publish status timeline
    const actHost = $('#dashActivity');
    if (actHost) {
      const base = currentRemoteBaseForTarget();
      const targetOk = Boolean(state.gh.owner && state.gh.repo && state.gh.branch && state.gh.token);
      const timeline = [];
      timeline.push({
        cls: targetOk ? 'is-done' : 'is-warn',
        title: `Target: ${state.gh.owner}/${state.gh.repo} @ ${state.gh.branch}`,
        text: targetOk ? 'Token GitHub tersimpan untuk sesi ini.' : 'Token GitHub belum diisi. Buka Pengaturan untuk menghubungkan repositori.'
      });
      if (base) {
        timeline.push({
          cls: 'is-done',
          title: `Basis remote tersinkron · commit ${esc(base.commitSha.slice(0, 7))}`,
          text: `Berkas data dipantau dari ${base.owner}/${base.repo}@${base.branch} sejak ${formatDateTime(base.capturedAt)}. Konflik remote akan terdeteksi saat publikasi.`
        });
      } else {
        timeline.push({
          cls: 'is-warn',
          title: 'Basis remote belum terverifikasi',
          text: 'Klik “Tes koneksi” di Pengaturan atau muat ulang halaman agar deteksi konflik aktif.'
        });
      }
      timeline.push({
        cls: any ? 'is-warn' : 'is-done',
        title: any ? `${changedParts.join(', ')} menunggu publikasi` : 'Tidak ada perubahan lokal yang menunggu',
        text: any ? 'Gunakan tombol Publikasikan di kanan atas untuk membuat satu commit atomik.' : 'Data proyek & keahlian sama dengan basis terakhir.'
      });
      if (state.lastPublish && state.lastPublish.sha) {
        const lp = state.lastPublish;
        timeline.push({
          cls: 'is-done',
          title: `Publikasi terakhir · ${formatDateTime(lp.at)}`,
          text: `Commit <a href="${esc(lp.url)}" target="_blank" rel="noopener">${esc(lp.sha.slice(0, 7))}</a> — ${esc(lp.message || '')}`
        });
      } else {
        timeline.push({
          cls: '',
          title: 'Belum ada catatan publikasi di perangkat ini',
          text: 'Riwayat publikasi lokal akan tercatat setelah publikasi pertama dari browser ini.'
        });
      }
      actHost.innerHTML = `<div class="adm-timeline">${timeline.map((it) => `
        <div class="adm-timeline-item ${it.cls}">
          <span class="adm-timeline-dot"></span>
          <div class="adm-timeline-body"><strong>${it.title}</strong><span>${it.text}</span></div>
        </div>`).join('')}</div>`;
    }
  }

  /* ------------------------------------------------------------------------
     Projects list
     ------------------------------------------------------------------------ */
  function normalizeSearch(value) {
    return str(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
  function filteredProjects() {
    const tokens = normalizeSearch(state.list.query).split(/\s+/).filter(Boolean);
    return state.projects
      .filter((p) => {
        if (state.list.category !== 'all' && !p.categories.includes(state.list.category)) return false;
        if (!tokens.length) return true;
        const haystack = normalizeSearch([p.id, p.title_en, p.title_id, p.desc_en, p.desc_id, p.tools.join(' '), p.tags.join(' '), p.categories.map((c) => CATEGORY_LABELS[c] || c).join(' ')].join(' '));
        return tokens.every((tok) => haystack.includes(tok));
      })
      .sort((a, b) => str(b.date).localeCompare(str(a.date)) || a.id.localeCompare(b.id));
  }

  function renderProjectsList() {
    const host = $('#projectsList');
    if (!host) return;
    const list = filteredProjects();
    const meta = $('#projectListMeta');
    if (meta) {
      const total = state.projects.length;
      const filterActive = Boolean(state.list.query.trim()) || state.list.category !== 'all';
      meta.innerHTML = `<span><strong>${list.length}</strong> dari ${total} proyek${filterActive ? ' (terfilter)' : ''}</span>${state.dirty.projects ? '<span class="adm-chip adm-chip--warn"><i class="bi bi-circle-fill" style="font-size:.45rem"></i>Ada perubahan draf</span>' : ''}`;
    }
    if (!state.projects.length) {
      host.innerHTML = `<div class="adm-empty-state">
        <i class="bi bi-folder-plus"></i>
        <h3>Belum ada proyek</h3>
        <p>Mulai isi portofolio dengan menambahkan proyek pertama. Data akan disimpan sebagai draf sampai Anda mempublikasikannya.</p>
        <button type="button" class="adm-btn adm-btn--primary" data-action="add"><i class="bi bi-plus-lg"></i><span>Tambah Proyek Pertama</span></button>
      </div>`;
      return;
    }
    if (!list.length) {
      host.innerHTML = `<div class="adm-empty-state">
        <i class="bi bi-search"></i>
        <h3>Tidak ada proyek yang cocok</h3>
        <p>Coba kata kunci lain atau reset filter kategori untuk melihat semua proyek.</p>
        <button type="button" class="adm-btn adm-btn--soft" data-action="reset-filter"><i class="bi bi-arrow-counterclockwise"></i><span>Reset Filter</span></button>
      </div>`;
      return;
    }
    host.innerHTML = list.map((p) => {
      const src = assetPreviewSrc(p.thumbnail);
      const cats = p.categories.length
        ? p.categories.map((c) => `<span class="adm-badge">${esc(CATEGORY_LABELS[c] || c)}</span>`).join('')
        : `<span class="adm-badge">Tanpa kategori</span>`;
      return `<article class="adm-project-row" data-project-id="${esc(p.id)}">
        <div class="adm-project-thumb">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : `<span class="adm-avatar-fallback"><i class="bi bi-image"></i></span>`}</div>
        <div class="adm-project-main">
          <div class="adm-project-title-row">
            <button type="button" class="adm-project-title-btn" data-action="edit"><span class="adm-project-title">${esc(p.title_id || p.title_en || p.id)}</span></button>
            ${p.featured ? '<span class="adm-badge adm-badge--featured"><i class="bi bi-star-fill"></i>Unggulan</span>' : ''}
            <span class="adm-badge adm-badge--media"><i class="bi ${MEDIA_ICONS[p.media_type] || 'bi-collection'}"></i>${esc(MEDIA_LABELS[p.media_type] || p.media_type)}</span>
          </div>
          <div class="adm-project-sub">${esc(p.title_en || '—')} · ${esc(p.desc_id || p.desc_en || 'Tanpa deskripsi')}</div>
          <div class="adm-project-meta">
            <span><i class="bi bi-hash"></i>${esc(p.id)}</span>
            <span><i class="bi bi-calendar-event"></i>${esc(formatDateId(p.date))}</span>
            ${cats}
            ${p.tools.length ? `<span><i class="bi bi-tools"></i>${esc(p.tools.slice(0, 3).join(', '))}${p.tools.length > 3 ? ` +${p.tools.length - 3}` : ''}</span>` : ''}
          </div>
        </div>
        <div class="adm-project-side">
          <span class="adm-project-date">${esc(p.id)}</span>
          <div class="adm-row-actions">
            <button type="button" class="adm-icon-btn is-star ${p.featured ? 'is-on' : ''}" data-action="toggle-featured" title="${p.featured ? 'Hapus dari unggulan' : 'Jadikan unggulan'}" aria-label="${p.featured ? 'Hapus dari unggulan' : 'Jadikan unggulan'}"><i class="bi ${p.featured ? 'bi-star-fill' : 'bi-star'}"></i></button>
            <button type="button" class="adm-icon-btn" data-action="duplicate" title="Duplikat proyek" aria-label="Duplikat proyek"><i class="bi bi-copy"></i></button>
            <button type="button" class="adm-icon-btn is-danger" data-action="delete" title="Hapus proyek" aria-label="Hapus proyek"><i class="bi bi-trash3"></i></button>
            <button type="button" class="adm-btn adm-btn--soft adm-btn--sm" data-action="edit"><i class="bi bi-pencil-square"></i><span>Edit</span></button>
          </div>
        </div>
      </article>`;
    }).join('');
  }

  async function handleProjectsListClick(event) {
    const actionEl = event.target.closest('[data-action]');
    const row = event.target.closest('.adm-project-row');
    const action = actionEl ? actionEl.getAttribute('data-action') : (row ? 'edit' : null);
    if (!action) return;
    const id = row ? row.getAttribute('data-project-id') : null;
    if (action === 'add') { openProjectEditor(null); return; }
    if (action === 'reset-filter') {
      state.list.query = ''; state.list.category = 'all';
      const search = $('#projectListSearch'); if (search) search.value = '';
      const select = $('#projectListCategory'); if (select) select.value = 'all';
      renderProjectsList();
      return;
    }
    if (!id) return;
    const project = findProject(id);
    if (!project) return;
    if (action === 'edit') { openProjectEditor(id); return; }
    if (action === 'toggle-featured') {
      project.featured = !project.featured;
      recomputeDirty();
      renderProjectsList();
      renderDashboard();
      toast(project.featured ? `“${project.title_id || project.id}” ditandai sebagai unggulan.` : `“${project.title_id || project.id}” dikeluarkan dari unggulan.`, 'info', 2600);
      return;
    }
    if (action === 'duplicate') {
      openProjectEditor(null, { duplicateOf: project });
      return;
    }
    if (action === 'delete') {
      await deleteProjectWithConfirm(project);
    }
  }

  async function deleteProjectWithConfirm(project) {
    const usedByPending = projectAssetPaths([project]);
    const pendingRefs = Array.from(usedByPending).filter((p) => state.pendingAssets.has(p)).length;
    const ok = await askConfirm({
      title: 'Hapus proyek dari draf?',
      html: `<p>Proyek <strong>${esc(project.title_id || project.title_en || project.id)}</strong> (<code>${esc(project.id)}</code>) akan dihapus dari data draf.</p>
        <p>Perubahan belum tayang sampai Anda memublikasikan draf. Berkas gambar di repositori tidak ikut dihapus.${pendingRefs ? ' Aset gambar baru yang belum dipublikasikan untuk proyek ini akan dibuang dari antrean.' : ''}</p>`,
      confirmLabel: 'Hapus dari draf', danger: true
    });
    if (!ok) return;
    const idx = state.projects.findIndex((p) => p.id === project.id);
    if (idx < 0) return;
    state.projects.splice(idx, 1);
    if (state.editor.open && !state.editor.isNew && state.editor.originalId === project.id) closeProjectEditor(false);
    prunePending();
    recomputeDirty();
    renderAll();
    toast('Proyek dihapus dari draf. Publikasikan untuk menerapkan ke situs.', 'info', 3600);
  }

  /* ------------------------------------------------------------------------
     Project editor — open / close / populate
     ------------------------------------------------------------------------ */
  function syncProjectsView() {
    const listView = $('#projectsListView');
    const editorView = $('#projectEditorView');
    if (listView) listView.hidden = Boolean(state.editor.open);
    if (editorView) editorView.hidden = !state.editor.open;
  }
  function clearEditorErrors() {
    const box = $('#editorErrors');
    if (box) { box.hidden = true; box.innerHTML = ''; }
  }
  function showEditorErrors(errors) {
    const box = $('#editorErrors');
    if (!box) return;
    if (!errors || !errors.length) { clearEditorErrors(); return; }
    box.hidden = false;
    box.innerHTML = `<strong style="display:flex;gap:7px;align-items:center"><i class="bi bi-exclamation-triangle-fill"></i> Periksa ${errors.length} hal berikut sebelum menyimpan:</strong><ul>${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>`;
    try { box.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch { box.scrollIntoView(); }
  }
  function resetEditorState() {
    const previewMode = (state.editor && state.editor.previewMode) || 'card';
    state.editor = { open: false, isNew: false, originalId: null, draft: null, baseSnapshot: '', previewMode, isDirty: false };
    const pill = $('#editorDirtyPill');
    if (pill) pill.hidden = true;
    clearEditorErrors();
    syncProjectsView();
    renderDirtyIndicators();
  }
  function closeProjectEditor(prune = true) {
    resetEditorState();
    if (prune) prunePending();
  }
  async function requestOpenProjectEditor(id, opts = {}) {
    if (state.editor.open) {
      if (!opts.duplicateOf && id && !state.editor.isNew && state.editor.originalId === id) return;
      if (state.editor.isDirty) {
        const ok = await askConfirm({
          title: 'Tinggalkan editor proyek?',
          html: '<p>Ada perubahan di editor yang belum disimpan ke draf. Membuka proyek lain akan membuang perubahan tersebut.</p>',
          confirmLabel: 'Buang & buka', danger: true
        });
        if (!ok) return;
      }
      closeProjectEditor(true);
    }
    openProjectEditor(id, opts);
  }
  function openProjectEditor(id, opts = {}) {
    let draft;
    let isNew = false;
    let originalId = null;
    if (id) {
      const project = findProject(id);
      if (!project) { toast('Proyek tidak ditemukan.', 'error'); return; }
      draft = cleanProject(deepClone(project));
      originalId = id;
    } else {
      isNew = true;
      if (opts.duplicateOf) {
        draft = cleanProject(deepClone(opts.duplicateOf));
        draft.id = uniqueProjectId(`${draft.id}-copy`);
        draft.title_en = draft.title_en ? `${draft.title_en} (Copy)` : draft.title_en;
        draft.title_id = draft.title_id ? `${draft.title_id} (Salinan)` : draft.title_id;
        draft.featured = false;
      } else {
        draft = makeNewProject();
      }
    }
    state.editor = {
      open: true, isNew, originalId, draft,
      baseSnapshot: JSON.stringify(cleanProject(draft)),
      previewMode: state.editor.previewMode || 'card', isDirty: false
    };
    populateProjectForm(draft);
    const synced = readProjectDraftFromForm();
    state.editor.baseSnapshot = JSON.stringify(cleanProject(synced));
    state.editor.draft = synced;
    clearEditorErrors();
    updateEditorDirtyState();
    renderEditorMedia();
    renderProjectPreview();
    if (state.tab !== 'projects') switchTab('projects');
    else { syncProjectsView(); renderProjectsList(); }
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch { /* ignore */ }
  }

  function setFieldValue(id, value) {
    const el = $(`#${id}`);
    if (el) el.value = value == null ? '' : String(value);
  }
  function populateProjectForm(p) {
    setFieldValue('pId', p.id);
    setFieldValue('pDate', p.date || todayISO());
    setFieldValue('pTitleEn', p.title_en);
    setFieldValue('pTitleId', p.title_id);
    setFieldValue('pDescEn', p.desc_en);
    setFieldValue('pDescId', p.desc_id);
    setFieldValue('pLongEn', p.detailed_desc_en);
    setFieldValue('pLongId', p.detailed_desc_id);
    setFieldValue('pProjectUrl', p.project_url);
    setFieldValue('pMediaType', MEDIA_TYPES.includes(p.media_type) ? p.media_type : 'image');
    setFieldValue('pMediaUrl', p.media_url);
    setFieldValue('pThumbnail', p.thumbnail);
    setFieldValue('pTools', (p.tools || []).join(', '));
    setFieldValue('pTags', (p.tags || []).join(', '));
    $$('#pCategoryChips input').forEach((cb) => { cb.checked = (p.categories || []).includes(cb.value); });
    $('#pFeatured').checked = Boolean(p.featured);
    const idInput = $('#pId');
    idInput.readOnly = !state.editor.isNew;
    idInput.classList.remove('is-invalid');
    const hint = $('#pIdHint');
    if (hint) {
      hint.innerHTML = state.editor.isNew
        ? 'Huruf kecil, angka, dan tanda hubung. Digunakan untuk nama berkas dan tautan <code>#project/&lt;id&gt;</code>.'
        : 'ID proyek dikunci saat mengedit proyek lama agar path aset dan tautan <code>#project/&lt;id&gt;</code> tetap stabil.';
    }
    const kicker = $('#editorKicker');
    const heading = $('#editorHeading');
    if (kicker) kicker.textContent = state.editor.isNew ? (p.id && p.title_id ? 'Duplikat proyek' : 'Proyek baru') : 'Editor proyek';
    if (heading) heading.textContent = state.editor.isNew ? (p.id && p.title_id ? `Duplikat: ${p.title_id}` : 'Proyek baru') : (p.title_id || p.title_en || p.id);
    updateMediaTypeUI();
  }

  function readProjectDraftFromForm() {
    if (!state.editor.open || !state.editor.draft) return state.editor.draft;
    const d = state.editor.draft;
    const val = (id) => { const el = $(`#${id}`); return el ? el.value : ''; };
    d.id = val('pId').trim();
    d.date = val('pDate').trim();
    d.categories = $$('#pCategoryChips input:checked').map((cb) => cb.value);
    d.featured = Boolean($('#pFeatured') && $('#pFeatured').checked);
    d.project_url = val('pProjectUrl').trim();
    d.title_en = val('pTitleEn').trim();
    d.title_id = val('pTitleId').trim();
    d.desc_en = val('pDescEn').trim();
    d.desc_id = val('pDescId').trim();
    d.detailed_desc_en = val('pLongEn').trim();
    d.detailed_desc_id = val('pLongId').trim();
    d.tools = splitComma(val('pTools'));
    d.tags = splitComma(val('pTags'));
    d.media_type = val('pMediaType') || 'image';
    d.media_url = val('pMediaUrl').trim();
    d.thumbnail = val('pThumbnail').trim();
    if (!Array.isArray(d.gallery)) d.gallery = [];
    return d;
  }

  function updateEditorDirtyState() {
    if (!state.editor.open) return;
    const snapshot = JSON.stringify(cleanProject(state.editor.draft));
    state.editor.isDirty = snapshot !== state.editor.baseSnapshot;
    const pill = $('#editorDirtyPill');
    if (pill) pill.hidden = !state.editor.isDirty;
    renderDirtyIndicators();
  }

  function updateMediaTypeUI() {
    const select = $('#pMediaType');
    if (!select) return;
    const type = select.value;
    const isImage = type === 'image';
    const tools = $('#imageMediaTools');
    if (tools) tools.hidden = !isImage;
    const gallery = $('#gallerySection');
    if (gallery) gallery.hidden = !isImage;
    const label = $('#pMediaUrlLabel');
    const hint = $('#pMediaUrlHint');
    const typeHint = $('#pMediaTypeHint');
    const input = $('#pMediaUrl');
    const map = {
      video: {
        label: 'URL video lokal (MP4/WebM) <span class="req">*</span>',
        hint: 'Tempel URL publik atau path relatif berkas video, mis. <code>assets/video/proyek.mp4</code>. Video besar sebaiknya tetap berupa tautan.',
        type: 'Untuk video berukuran besar, gunakan tautan/embed agar repositori tetap ringan.',
        placeholder: 'assets/video/nama-video.mp4'
      },
      youtube: {
        label: 'URL YouTube <span class="req">*</span>',
        hint: 'Tempel tautan YouTube (watch, youtu.be, Shorts, atau embed). ID video diekstrak otomatis oleh situs.',
        type: 'Proyek akan menampilkan pemutar YouTube di dalam detail proyek.',
        placeholder: 'https://www.youtube.com/watch?v=...'
      },
      drive: {
        label: 'URL Google Drive <span class="req">*</span>',
        hint: 'Tempel tautan berbagi atau preview Google Drive. Pastikan akses berkas diatur “Siapa saja yang memiliki link”.',
        type: 'Video/berkas besar dari Google Drive akan di-embed di dalam detail proyek.',
        placeholder: 'https://drive.google.com/file/d/.../view'
      },
      instagram: {
        label: 'URL postingan / Reel Instagram <span class="req">*</span>',
        hint: 'Tempel tautan postingan, Reel, atau TV Instagram.',
        type: 'Konten Instagram akan di-embed di dalam detail proyek.',
        placeholder: 'https://www.instagram.com/p/...'
      }
    };
    if (isImage) {
      if (label) label.innerHTML = 'Media utama (large) <span class="req">*</span>';
      if (hint) hint.innerHTML = 'Path gambar large atau unggah gambar (otomatis WebP, maks. 1600 px).';
      if (typeHint) typeHint.textContent = 'Untuk proyek gambar, unggah media utama dan galeri di bawah.';
      if (input) input.placeholder = 'assets/img/portfolio/<slug>-large.webp';
    } else if (map[type]) {
      if (label) label.innerHTML = map[type].label;
      if (hint) hint.textContent = map[type].hint;
      if (typeHint) typeHint.textContent = map[type].type;
      if (input) input.placeholder = map[type].placeholder;
    }
  }

  function renameDraftSlug(oldSlug, newSlug) {
    const d = state.editor.draft;
    if (!d) return;
    const oldId = str(oldSlug).trim();
    const newId = str(newSlug).trim();
    if (!oldId || !newId || oldId === newId) return;
    const oldPrefix = `${ASSET_DIR}${oldId}-`;
    const newPrefix = `${ASSET_DIR}${newId}-`;
    const renamePath = (value) => (typeof value === 'string' && value.startsWith(oldPrefix)) ? `${newPrefix}${value.slice(oldPrefix.length)}` : value;
    d.thumbnail = renamePath(d.thumbnail);
    d.media_url = renamePath(d.media_url);
    d.gallery = (d.gallery || []).map(renamePath);
    const next = new Map();
    state.pendingAssets.forEach((asset, path) => {
      const nextPath = path.startsWith(oldPrefix) ? `${newPrefix}${path.slice(oldPrefix.length)}` : path;
      const existing = next.get(nextPath);
      if (existing && existing.url && existing !== asset) URL.revokeObjectURL(existing.url);
      next.set(nextPath, asset);
    });
    state.pendingAssets = next;
    const thumb = $('#pThumbnail');
    if (thumb) thumb.value = d.thumbnail;
    const media = $('#pMediaUrl');
    if (media) media.value = d.media_url;
  }

  function inferPendingSlug() {
    const slugs = new Set();
    state.pendingAssets.forEach((_, path) => {
      const m = path.match(/^assets\/img\/portfolio\/(.+)-(?:thumb|large|gallery-\d+)\.webp$/);
      if (m) slugs.add(m[1]);
    });
    return slugs.size === 1 ? Array.from(slugs)[0] : null;
  }

  function onProjectIdBlur() {
    if (!state.editor.open || !state.editor.isNew) return;
    const draft = readProjectDraftFromForm();
    const oldId = draft.id;
    const slug = slugify(oldId);
    if (!slug) return;
    const pendingSlug = inferPendingSlug();
    if (pendingSlug && pendingSlug !== slug) renameDraftSlug(pendingSlug, slug);
    if (slug !== oldId) {
      renameDraftSlug(oldId, slug);
      draft.id = slug;
      const input = $('#pId');
      if (input) input.value = slug;
    }
    prunePending();
    updateEditorDirtyState();
    renderThumbPreview();
    renderGalleryList();
    renderProjectPreview();
  }

  function resetEditorToBase() {
    if (!state.editor.open) return;
    if (!state.editor.isDirty) { toast('Belum ada perubahan pada formulir untuk dibatalkan.', 'info', 2400); return; }
    const base = cleanProject(JSON.parse(state.editor.baseSnapshot));
    state.editor.draft = base;
    populateProjectForm(base);
    const synced = readProjectDraftFromForm();
    state.editor.baseSnapshot = JSON.stringify(cleanProject(synced));
    state.editor.draft = synced;
    state.editor.isDirty = false;
    prunePending();
    clearEditorErrors();
    renderEditorMedia();
    renderProjectPreview();
    updateEditorDirtyState();
    toast('Formulir dikembalikan ke kondisi terakhir yang tersimpan di draf.', 'info', 3000);
  }

  async function backToProjectsList() {
    if (state.editor.open && state.editor.isDirty) {
      const ok = await askConfirm({
        title: 'Batalkan perubahan di editor?',
        html: '<p>Perubahan yang belum disimpan ke draf proyek akan hilang. Aset gambar baru yang belum terpakai juga akan dibuang dari antrean.</p>',
        confirmLabel: 'Buang perubahan', danger: true
      });
      if (!ok) return;
    }
    closeProjectEditor(true);
    syncProjectsView();
    renderProjectsList();
    renderDirtyIndicators();
  }

  /* ------------------------------------------------------------------------
     Editor media: thumbnails, previews, gallery, WebP compression
     ------------------------------------------------------------------------ */
  function renderThumbPreview() {
    if (!state.editor.open || !state.editor.draft) return;
    const src = assetPreviewSrc(state.editor.draft.thumbnail);
    const img = $('#thumbPreviewImg');
    const empty = $('#thumbPreviewEmpty');
    if (!img || !empty) return;
    img.onload = () => { img.classList.remove('img-broken'); img.style.visibility = ''; img.hidden = false; empty.hidden = true; img.style.display = ''; };
    img.onerror = () => { img.hidden = true; empty.hidden = false; img.style.display = 'none'; };
    if (src) {
      empty.hidden = true;
      img.hidden = false;
      img.style.display = '';
      img.src = src;
    } else {
      img.hidden = true;
      empty.hidden = false;
      img.removeAttribute('src');
    }
  }

  function renderGalleryList() {
    const host = $('#galleryEditorList');
    const note = $('#galleryEmptyNote');
    if (!host) return;
    const list = (state.editor.draft && state.editor.draft.gallery) || [];
    if (note) note.hidden = list.length > 0;
    host.innerHTML = list.map((path, i) => {
      const src = assetPreviewSrc(path);
      return `<div class="adm-gallery-item" data-index="${i}">
        <div style="background:#080c0a">${src ? `<img class="adm-gallery-thumb" src="${esc(src)}" alt="Item galeri ${i + 1}" loading="lazy">` : `<span class="adm-avatar-fallback" style="aspect-ratio:4/3"><i class="bi bi-image"></i></span>`}</div>
        <div class="adm-gallery-item-bar"><span class="adm-gallery-name" title="${esc(path)}">${esc(basename(path))}</span></div>
        <div class="adm-gallery-item-actions" style="padding:0 6px 7px;justify-content:space-between">
          <button type="button" class="adm-mini-btn" data-gal-action="prev" title="Geser ke kiri" aria-label="Geser ke kiri" ${i === 0 ? 'disabled' : ''}><i class="bi bi-arrow-left"></i></button>
          <button type="button" class="adm-mini-btn" data-gal-action="next" title="Geser ke kanan" aria-label="Geser ke kanan" ${i === list.length - 1 ? 'disabled' : ''}><i class="bi bi-arrow-right"></i></button>
          <button type="button" class="adm-mini-btn is-accent" data-gal-action="main" title="Jadikan media utama" aria-label="Jadikan media utama"><i class="bi bi-star"></i></button>
          <button type="button" class="adm-mini-btn is-danger" data-gal-action="remove" title="Hapus dari galeri" aria-label="Hapus dari galeri"><i class="bi bi-x-lg"></i></button>
        </div>
      </div>`;
    }).join('');
  }

  function renderEditorMedia() {
    if (!state.editor.open || !state.editor.draft) return;
    updateMediaTypeUI();
    const gallery = $('#gallerySection');
    if (gallery) gallery.hidden = state.editor.draft.media_type !== 'image';
    renderThumbPreview();
    renderGalleryList();
  }

  function previewParagraphs(text) {
    return str(text).split(/\n+/).map((s) => s.trim()).filter(Boolean);
  }

  function renderProjectPreview() {
    if (!state.editor.open) return;
    const d = readProjectDraftFromForm();
    const host = $('#projectPreview');
    if (!host) return;
    const mode = state.editor.previewMode || 'card';
    $$('[data-preview-mode]').forEach((btn) => btn.classList.toggle('is-active', btn.getAttribute('data-preview-mode') === mode));
    const title = d.title_id || d.title_en || 'Judul proyek baru';
    const desc = d.desc_id || d.desc_en || 'Deskripsi singkat proyek akan tampil di sini.';
    const titleEn = d.title_en || '—';
    const thumbSrc = assetPreviewSrc(d.thumbnail);
    const mediaSrc = assetPreviewSrc(d.media_url || d.thumbnail);
    const mediaLabel = MEDIA_LABELS[d.media_type] || d.media_type;
    const mediaIcon = MEDIA_ICONS[d.media_type] || 'bi-collection';
    const catPills = (d.categories || []).map((c) => `<span class="pv-pill">${esc(CATEGORY_LABELS[c] || c)}</span>`).join('');
    const featuredPill = d.featured ? '<span class="pv-pill pv-pill--accent"><i class="bi bi-star-fill"></i>Unggulan</span>' : '';

    if (mode === 'card') {
      const catBadges = (d.categories || []).slice(0, 2).map((c) => `<span class="pv-pill">${esc(CATEGORY_LABELS[c] || c)}</span>`).join('');
      const extraCats = (d.categories || []).length > 2 ? `<span class="pv-pill">+${d.categories.length - 2}</span>` : '';
      const metaTools = (d.tools || []).slice(0, 2).map((t) => `<span>· ${esc(t)}</span>`).join('');
      const tags = (d.tags || []).length
        ? `<div class="pv-card-tags">${d.tags.slice(0, 4).map((t) => `<span class="pv-tag">${esc(t)}</span>`).join('')}${d.tags.length > 4 ? `<span class="pv-tag">+${d.tags.length - 4}</span>` : ''}</div>`
        : '';
      host.innerHTML = `<article class="pv-card">
        <div class="pv-card-media">
          ${thumbSrc ? `<img src="${esc(thumbSrc)}" alt="">` : `<div class="pv-placeholder"><i class="bi bi-image"></i><span>Thumbnail belum diunggah</span></div>`}
          <div class="pv-card-top">
            <div class="pv-card-badges">${featuredPill}${catBadges}${extraCats}</div>
            <span class="pv-pill pv-pill--media"><i class="bi ${mediaIcon}"></i>${esc(mediaLabel)}</span>
          </div>
        </div>
        <div class="pv-card-body">
          <div class="pv-card-meta"><span>${esc(formatDateId(d.date))}</span>${metaTools}</div>
          <h4 class="pv-card-title">${esc(title)}</h4>
          <p class="pv-card-desc">${esc(desc)}</p>
          ${tags}
          ${d.project_url ? '<span class="pv-card-link">Buka proyek <i class="bi bi-arrow-up-right"></i></span>' : ''}
        </div>
      </article>`;
      return;
    }

    const isImage = d.media_type === 'image';
    const galleryCount = (d.gallery || []).length;
    const longText = d.detailed_desc_id || d.desc_id || d.detailed_desc_en || d.desc_en;
    const paragraphs = previewParagraphs(longText);
    const nonImageIcon = d.media_type === 'youtube' ? 'bi-youtube' : d.media_type === 'drive' ? 'bi-google' : d.media_type === 'instagram' ? 'bi-instagram' : d.media_type === 'video' ? 'bi-camera-reels' : 'bi-image';
    const toolsHtml = (d.tools || []).length ? `<div class="pv-fact-chips">${d.tools.map((t) => `<span class="pv-tag">${esc(t)}</span>`).join('')}</div>` : '—';
    const tagsHtml = (d.tags || []).length ? `<div class="pv-fact-chips">${d.tags.map((t) => `<span class="pv-tag">${esc(t)}</span>`).join('')}</div>` : '—';
    host.innerHTML = `<article class="pv-detail">
      <div class="pv-detail-head">
        <div class="pv-detail-pills">${featuredPill}${catPills}<span class="pv-pill pv-pill--media"><i class="bi ${mediaIcon}"></i>${esc(mediaLabel)}</span></div>
        <h4 class="pv-detail-title">${esc(title)}</h4>
        <p class="pv-detail-summary">${esc(desc)}</p>
      </div>
      <div class="pv-detail-media">
        ${isImage
          ? (mediaSrc ? `<img src="${esc(mediaSrc)}" alt="">` : `<div class="pv-placeholder"><i class="bi bi-image"></i><span>Media utama belum tersedia</span></div>`)
          : `<div class="pv-placeholder"><i class="bi ${nonImageIcon}"></i><span>Embed ${esc(mediaLabel)}</span><small>${esc(hostLabel(d.media_url) || 'URL belum diisi')}</small></div>`}
      </div>
      <div class="pv-detail-body">
        ${isImage && galleryCount > 1 ? `<div class="pv-card-meta"><i class="bi bi-images"></i> Galeri detail berisi ${galleryCount} gambar</div>` : ''}
        <div class="pv-detail-long">${paragraphs.length ? paragraphs.map((p) => `<p>${esc(p)}</p>`).join('') : '<p>Deskripsi panjang belum diisi. Deskripsi singkat akan dipakai sebagai isi utama.</p>'}</div>
        <dl class="pv-detail-facts">
          <div class="pv-fact"><dt>Tanggal</dt><dd>${esc(formatDateId(d.date))}</dd></div>
          <div class="pv-fact"><dt>Kategori</dt><dd>${d.categories.length ? esc(d.categories.map((c) => CATEGORY_LABELS[c] || c).join(', ')) : 'Belum dipilih'}</dd></div>
          <div class="pv-fact"><dt>Judul English</dt><dd>${esc(titleEn)}</dd></div>
          <div class="pv-fact"><dt>Tools</dt><dd>${toolsHtml}</dd></div>
          <div class="pv-fact"><dt>Tag</dt><dd>${tagsHtml}</dd></div>
          ${d.project_url ? `<div class="pv-fact"><dt>Tautan proyek</dt><dd>${esc(hostLabel(d.project_url) || d.project_url)}</dd></div>` : ''}
        </dl>
      </div>
    </article>`;
  }

  function onProjectFormInput(event) {
    if (!state.editor.open) return;
    const target = event.target;
    if (!target || !target.id) return;
    readProjectDraftFromForm();
    if (target.id === 'pMediaType') updateMediaTypeUI();
    if (target.id === 'pThumbnail') { prunePending(); renderThumbPreview(); }
    updateEditorDirtyState();
    renderProjectPreview();
  }

  function onGalleryListClick(event) {
    const btn = event.target.closest('[data-gal-action]');
    if (!btn || !state.editor.open) return;
    const item = btn.closest('.adm-gallery-item');
    const index = Number(item && item.getAttribute('data-index'));
    const draft = readProjectDraftFromForm();
    const list = draft.gallery || (draft.gallery = []);
    if (!Number.isInteger(index) || index < 0 || index >= list.length) return;
    const action = btn.getAttribute('data-gal-action');
    if (action === 'remove') {
      list.splice(index, 1);
    } else if (action === 'prev' && index > 0) {
      const tmp = list[index - 1]; list[index - 1] = list[index]; list[index] = tmp;
    } else if (action === 'next' && index < list.length - 1) {
      const tmp = list[index + 1]; list[index + 1] = list[index]; list[index] = tmp;
    } else if (action === 'main') {
      if (draft.media_type !== 'image') { toast('Media utama hanya bisa diganti untuk proyek bertipe Gambar.', 'warn'); return; }
      draft.media_url = list[index];
      const mediaInput = $('#pMediaUrl');
      if (mediaInput) mediaInput.value = draft.media_url;
      toast('Media utama diganti ke item galeri yang dipilih.', 'info', 2600);
    } else {
      return;
    }
    prunePending();
    renderEditorMedia();
    updateEditorDirtyState();
    renderProjectPreview();
  }

  function useMainMediaInGallery() {
    if (!state.editor.open) return;
    const d = readProjectDraftFromForm();
    if (d.media_type !== 'image') { toast('Galeri hanya tersedia untuk proyek bertipe media Gambar.', 'warn'); return; }
    if (!d.media_url) { toast('Isi atau unggah media utama terlebih dahulu sebelum menambahkannya ke galeri.', 'warn'); return; }
    if ((d.gallery || []).includes(d.media_url)) { toast('Media utama sudah ada di dalam galeri.', 'info', 2600); return; }
    d.gallery.push(d.media_url);
    prunePending();
    renderEditorMedia();
    updateEditorDirtyState();
    renderProjectPreview();
    toast('Media utama ditambahkan ke galeri.', 'success', 2600);
  }

  function loadViaImageElement(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Format gambar tidak didukung.')); };
      img.src = url;
    });
  }
  async function loadImageSource(file) {
    if (typeof createImageBitmap === 'function') {
      try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); }
      catch { try { return await createImageBitmap(file); } catch { /* fallback below */ } }
    }
    return loadViaImageElement(file);
  }
  function sourceDimensions(source) {
    return {
      w: source.width || source.naturalWidth || 0,
      h: source.height || source.naturalHeight || 0
    };
  }
  async function compressImageFile(file, kind) {
    const opts = kind === 'thumb'
      ? { thumb: true, quality: 0.82 }
      : { thumb: false, maxW: 1600, maxH: 1600, quality: kind === 'gallery' ? 0.82 : 0.84 };
    const source = await loadImageSource(file);
    try {
      const { w, h } = sourceDimensions(source);
      if (!w || !h) throw new Error('Dimensi gambar tidak terbaca.');
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D tidak tersedia di browser ini.');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (opts.thumb) {
        canvas.width = 800;
        canvas.height = 600;
        const targetRatio = 4 / 3;
        let sw = w, sh = h, sx = 0, sy = 0;
        if (w / h > targetRatio) { sw = Math.round(h * targetRatio); sx = Math.round((w - sw) / 2); }
        else { sh = Math.round(w / targetRatio); sy = Math.round((h - sh) / 2); }
        ctx.drawImage(source, sx, sy, sw, sh, 0, 0, 800, 600);
      } else {
        const scale = Math.min(1, opts.maxW / w, opts.maxH / h);
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(h * scale));
        canvas.width = cw;
        canvas.height = ch;
        ctx.drawImage(source, 0, 0, cw, ch);
      }
      const blob = await new Promise((resolve, reject) => {
        try {
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Browser tidak dapat mengekspor WebP.'))), 'image/webp', opts.quality);
        } catch (e) { reject(e); }
      });
      if (blob.type && blob.type !== 'image/webp') throw new Error('Browser ini tidak mendukung kompresi WebP. Gunakan versi terbaru Chrome, Edge, atau Firefox.');
      return { blob, width: canvas.width, height: canvas.height, originalSize: file.size, name: file.name };
    } finally {
      if (source && typeof source.close === 'function') source.close();
    }
  }
  function describeCompression(res) {
    const saved = res.originalSize > 0 ? Math.max(0, Math.round((1 - res.blob.size / res.originalSize) * 100)) : 0;
    return `${formatBytes(res.blob.size)} (${res.width}×${res.height}) dari ${formatBytes(res.originalSize)}${saved > 0 ? `, ${saved}% lebih hemat` : ''}`;
  }
  function requireSlugForUpload() {
    const draft = readProjectDraftFromForm();
    const slug = slugify(draft.id || '');
    if (!slug) {
      toast('Isi ID proyek terlebih dahulu sebelum mengunggah gambar. Contoh: proyek-baru.', 'warn', 4200);
      const input = $('#pId');
      if (input) input.focus();
      return null;
    }
    const pendingSlug = inferPendingSlug();
    if (pendingSlug && pendingSlug !== slug) renameDraftSlug(pendingSlug, slug);
    if (slug !== draft.id) {
      renameDraftSlug(draft.id, slug);
      draft.id = slug;
      const idInput = $('#pId');
      if (idInput) idInput.value = slug;
      updateEditorDirtyState();
      renderProjectPreview();
    }
    return slug;
  }
  function validateUploadFile(file) {
    if (!file) return 'Berkas tidak ditemukan.';
    if (!file.type || !file.type.startsWith('image/')) return `“${file.name || 'Berkas'}” bukan berkas gambar yang didukung.`;
    if (file.size > 30 * 1024 * 1024) return `“${file.name || 'Berkas'}” melebihi 30 MB. Perkecil atau kompres dulu sebelum mengunggah.`;
    return '';
  }

  async function uploadThumbnailFile(file) {
    const err = validateUploadFile(file);
    if (err) { toast(err, 'error', 4200); return; }
    const slug = requireSlugForUpload();
    if (!slug) return;
    let res;
    try { res = await compressImageFile(file, 'thumb'); }
    catch (e) { toast(`Gagal memproses thumbnail: ${e.message}`, 'error', 5000); return; }
    const path = `${ASSET_DIR}${slug}-thumb.webp`;
    setPendingAsset(path, res.blob, res.originalSize);
    const draft = readProjectDraftFromForm();
    draft.thumbnail = path;
    const input = $('#pThumbnail');
    if (input) { input.value = path; input.classList.remove('is-invalid'); }
    prunePending();
    renderThumbPreview();
    updateEditorDirtyState();
    renderProjectPreview();
    toast(`Thumbnail WebP siap — ${describeCompression(res)}.`, 'success', 4400);
  }

  async function uploadMainImageFile(file) {
    const err = validateUploadFile(file);
    if (err) { toast(err, 'error', 4200); return; }
    const mediaType = $('#pMediaType').value;
    if (mediaType !== 'image') {
      toast('Unggah gambar utama hanya tersedia untuk tipe media “Gambar”. Untuk video atau embed, tempel URL pada kolom media utama.', 'warn', 4600);
      return;
    }
    const slug = requireSlugForUpload();
    if (!slug) return;
    let res;
    try { res = await compressImageFile(file, 'large'); }
    catch (e) { toast(`Gagal memproses gambar utama: ${e.message}`, 'error', 5000); return; }
    const path = `${ASSET_DIR}${slug}-large.webp`;
    setPendingAsset(path, res.blob, res.originalSize);
    const draft = readProjectDraftFromForm();
    draft.media_url = path;
    const input = $('#pMediaUrl');
    if (input) { input.value = path; input.classList.remove('is-invalid'); }
    prunePending();
    updateEditorDirtyState();
    renderProjectPreview();
    toast(`Gambar utama WebP siap — ${describeCompression(res)}.`, 'success', 4400);
  }

  async function uploadGalleryFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    if ($('#pMediaType').value !== 'image') {
      toast('Galeri gambar hanya tersedia untuk tipe media “Gambar”.', 'warn');
      return;
    }
    const slug = requireSlugForUpload();
    if (!slug) return;
    const draft = readProjectDraftFromForm();
    const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`^${escapeRe(ASSET_DIR)}${escapeRe(slug)}-gallery-(\\d+)\\.webp$`);
    const usedNums = new Set();
    [...(draft.gallery || []), ...Array.from(state.pendingAssets.keys())].forEach((path) => {
      const m = path.match(re);
      if (m) usedNums.add(parseInt(m[1], 10));
    });
    let nextNum = 1;
    const takeNum = () => {
      while (usedNums.has(nextNum)) nextNum += 1;
      const val = nextNum;
      usedNums.add(val);
      return val;
    };
    let added = 0, failed = 0, totalBefore = 0, totalAfter = 0;
    for (const file of files) {
      const err = validateUploadFile(file);
      if (err) { failed += 1; continue; }
      let res;
      try { res = await compressImageFile(file, 'gallery'); }
      catch { failed += 1; continue; }
      const num = takeNum();
      const path = `${ASSET_DIR}${slug}-gallery-${String(num).padStart(2, '0')}.webp`;
      setPendingAsset(path, res.blob, res.originalSize);
      state.editor.draft.gallery.push(path);
      totalBefore += res.originalSize;
      totalAfter += res.blob.size;
      added += 1;
    }
    prunePending();
    renderEditorMedia();
    updateEditorDirtyState();
    renderProjectPreview();
    if (added) {
      const saved = totalBefore > 0 ? Math.max(0, Math.round((1 - totalAfter / totalBefore) * 100)) : 0;
      toast(`${added} gambar galeri siap dalam WebP (${formatBytes(totalAfter)}${saved > 0 ? `, ${saved}% lebih hemat` : ''})${failed ? ` · ${failed} berkas dilewati` : ''}.`, failed ? 'warn' : 'success', 4800);
    } else {
      toast('Tidak ada gambar galeri yang berhasil diproses. Pastikan berkas berupa gambar di bawah 30 MB.', 'error', 4800);
    }
  }

  /* ------------------------------------------------------------------------
     Project validation & save to draft
     ------------------------------------------------------------------------ */
  function validateProjectDraft(draft, { isNew, originalId }) {
    const errors = [];
    const id = str(draft.id).trim();
    if (!id) errors.push('ID proyek wajib diisi.');
    else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) errors.push('ID proyek hanya boleh berisi huruf kecil, angka, dan tanda hubung (contoh: proyek-baru).');
    else if (state.projects.some((p) => p.id === id && (!isNew || id !== originalId))) errors.push(`ID proyek “${id}” sudah dipakai proyek lain.`);
    if (!draft.title_en) errors.push('Judul proyek (English) wajib diisi.');
    if (!draft.title_id) errors.push('Judul proyek (Indonesia) wajib diisi.');
    if (!draft.desc_en) errors.push('Deskripsi singkat (English) wajib diisi.');
    if (!draft.desc_id) errors.push('Deskripsi singkat (Indonesia) wajib diisi.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date || '')) errors.push('Tanggal proyek wajib diisi dengan format valid (YYYY-MM-DD).');
    else {
      const dt = new Date(`${draft.date}T00:00:00`);
      if (Number.isNaN(dt.getTime())) errors.push('Tanggal proyek tidak valid.');
    }
    if (!draft.categories || !draft.categories.length) errors.push('Pilih minimal satu kategori proyek.');
    if (!MEDIA_TYPES.includes(draft.media_type)) errors.push('Jenis media utama tidak dikenal.');
    if (!draft.thumbnail) errors.push('Thumbnail wajib diisi — unggah gambar atau tempel path/URL thumbnail.');
    const mu = str(draft.media_url).trim();
    if (!mu) errors.push('Media utama wajib diisi.');
    else if (/^(javascript|data|vbscript):/i.test(mu) && !/^data:image\//i.test(mu)) errors.push('Path media utama tidak valid.');
    else if (draft.media_type === 'image') {
      if (/^data:/i.test(mu)) errors.push('Media utama harus berupa berkas di repositori atau URL, bukan data URI.');
    } else if (draft.media_type === 'video' && isLocalAssetPath(mu)) {
      // Video lokal di folder assets diperbolehkan; path sudah lolos pemeriksaan protokol berbahaya.
    } else {
      if (!isValidHttpUrl(mu)) {
        errors.push(draft.media_type === 'video'
          ? 'Media video harus berupa URL http(s) atau path lokal assets/... yang valid.'
          : `Media utama untuk tipe ${MEDIA_LABELS[draft.media_type] || draft.media_type} harus berupa URL http(s) yang valid.`);
      }
      else if (draft.media_type === 'youtube' && !/(youtube\.com|youtu\.be)/i.test(mu)) errors.push('URL YouTube harus mengarah ke youtube.com atau youtu.be.');
      else if (draft.media_type === 'drive' && !/(drive\.google\.com|docs\.google\.com)/i.test(mu)) errors.push('URL Google Drive harus mengarah ke drive.google.com atau docs.google.com.');
      else if (draft.media_type === 'instagram' && !/instagram\.com/i.test(mu)) errors.push('URL Instagram harus mengarah ke instagram.com.');
    }
    if (draft.project_url && !isValidHttpUrl(draft.project_url)) errors.push('Tautan proyek harus berupa URL http(s) yang valid, atau kosongkan bila tidak ada.');
    (draft.gallery || []).forEach((g, i) => { if (!str(g).trim()) errors.push(`Item galeri ke-${i + 1} kosong.`); });
    return errors;
  }

  function applyProjectDraft({ silent = false } = {}) {
    if (!state.editor.open) return false;
    const draft = readProjectDraftFromForm();
    const isNew = state.editor.isNew;
    const originalId = state.editor.originalId;
    if (isNew) {
      const slug = slugify(draft.id);
      if (slug) {
        const pendingSlug = inferPendingSlug();
        if (pendingSlug && pendingSlug !== slug) renameDraftSlug(pendingSlug, slug);
        if (slug !== draft.id) {
          renameDraftSlug(draft.id, slug);
          draft.id = slug;
          const idInput = $('#pId');
          if (idInput) idInput.value = slug;
        }
      }
    }
    const errors = validateProjectDraft(draft, { isNew, originalId });
    if (errors.length) {
      showEditorErrors(errors);
      toast('Periksa kembali isian proyek — ada bagian yang belum lengkap atau tidak valid.', 'error', 4500);
      return false;
    }
    clearEditorErrors();
    const clean = cleanProject(draft);
    if (isNew) state.projects.push(clean);
    else {
      const idx = state.projects.findIndex((p) => p.id === originalId);
      if (idx >= 0) state.projects[idx] = clean; else state.projects.push(clean);
    }
    state.projects.sort((a, b) => str(b.date).localeCompare(str(a.date)) || a.id.localeCompare(b.id));
    closeProjectEditor(false);
    prunePending();
    recomputeDirty(false);
    renderAll();
    if (!silent) {
      toast(isNew ? 'Proyek baru disimpan ke draf. Klik Publikasikan untuk menayangkannya.' : 'Perubahan proyek disimpan ke draf. Klik Publikasikan untuk menayangkannya.', 'success', 4200);
    }
    return true;
  }

  function saveDraftAndPublish() {
    if (!state.editor.open) return;
    const ok = applyProjectDraft({ silent: true });
    if (!ok) return;
    toast('Draf proyek disimpan.', 'success', 2600);
    openPublishDialog();
  }

  /* ------------------------------------------------------------------------
     Skills manager
     ------------------------------------------------------------------------ */
  function renderSkills() {
    const host = $('#skillsAdminGrid');
    const meta = $('#skillsMeta');
    if (!host) return;
    const totalItems = state.skills.reduce((sum, c) => sum + c.items.length, 0);
    if (meta) meta.textContent = `${state.skills.length} kategori · ${totalItems} item keahlian · perubahan disimpan sebagai draf sampai dipublikasikan.`;
    if (!state.skills.length) {
      host.innerHTML = `<div class="adm-empty-state" style="grid-column:1/-1">
        <i class="bi bi-bar-chart-line"></i>
        <h3>Belum ada kategori keahlian</h3>
        <p>Tambahkan kategori seperti Web Development, Design, atau Video untuk mengisi panel keahlian di situs.</p>
        <button type="button" class="adm-btn adm-btn--primary" data-skill-action="add-cat"><i class="bi bi-plus-lg"></i><span>Tambah Kategori Pertama</span></button>
      </div>`;
      return;
    }
    host.innerHTML = state.skills.map((cat, ci) => {
      const itemsHtml = cat.items.length
        ? cat.items.map((it, ii) => `<div class="adm-skill-row">
            <div class="adm-skill-row-head">
              <span class="adm-skill-row-name">${esc(it.name)}</span>
              <span class="adm-skill-row-side">
                <button type="button" class="adm-mini-btn" data-skill-action="edit-item" data-cat="${ci}" data-item="${ii}" title="Edit ${esc(it.name)}" aria-label="Edit ${esc(it.name)}"><i class="bi bi-pencil"></i></button>
                <button type="button" class="adm-mini-btn is-danger" data-skill-action="delete-item" data-cat="${ci}" data-item="${ii}" title="Hapus ${esc(it.name)}" aria-label="Hapus ${esc(it.name)}"><i class="bi bi-x-lg"></i></button>
              </span>
            </div>
          </div>`).join('')
        : '<div class="adm-skill-empty">Belum ada item keahlian di kategori ini.</div>';
      return `<article class="adm-skill-card" data-cat-index="${ci}">
        <div class="adm-skill-head">
          <div class="adm-skill-title-wrap">
            <span class="adm-skill-icon"><i class="bi ${esc(safeIcon(cat.icon))}"></i></span>
            <div class="adm-skill-title">
              <strong>${esc(cat.title_id || cat.title_en || cat.id)}</strong>
              <span>${esc(cat.title_en || '—')}</span>
              <code>${esc(cat.id)}</code>
            </div>
          </div>
          <div class="adm-skill-actions">
            <button type="button" class="adm-icon-btn" data-skill-action="edit-cat" data-cat="${ci}" title="Edit kategori" aria-label="Edit kategori ${esc(cat.title_id || cat.title_en)}"><i class="bi bi-pencil-square"></i></button>
            <button type="button" class="adm-icon-btn is-danger" data-skill-action="delete-cat" data-cat="${ci}" title="Hapus kategori" aria-label="Hapus kategori ${esc(cat.title_id || cat.title_en)}"><i class="bi bi-trash3"></i></button>
          </div>
        </div>
        <div class="adm-skill-list">${itemsHtml}</div>
        <div class="adm-skill-foot">
          <button type="button" class="adm-btn adm-btn--soft adm-btn--sm adm-btn--block" data-skill-action="add-item" data-cat="${ci}"><i class="bi bi-plus-lg"></i><span>Tambah keahlian</span></button>
        </div>
      </article>`;
    }).join('');
  }

  function updateCategoryIconPreview(value) {
    const icon = $('#catIconPreview');
    if (icon) icon.className = `bi ${safeIcon(value)}`;
  }
  function openCategoryDialog(index = -1) {
    const editing = Number.isInteger(index) && index >= 0 && index < state.skills.length;
    const cat = editing ? state.skills[index] : null;
    $('#catEditIndex').value = editing ? String(index) : '-1';
    $('#catId').value = cat ? cat.id : '';
    $('#catId').disabled = editing;
    $('#catTitleEn').value = cat ? cat.title_en : '';
    $('#catTitleId').value = cat ? cat.title_id : '';
    const icon = cat ? safeIcon(cat.icon) : SKILL_ICON_FALLBACK;
    $('#catIcon').value = icon;
    updateCategoryIconPreview(icon);
    $('#categoryDialogTitle').textContent = editing ? 'Edit kategori' : 'Tambah kategori';
    openDialog($('#categoryDialog'));
    setTimeout(() => { const f = editing ? $('#catTitleEn') : $('#catId'); if (f) f.focus(); }, 40);
  }

  function onCategorySubmit(event) {
    event.preventDefault();
    const idx = Number($('#catEditIndex').value);
    const editing = idx >= 0 && idx < state.skills.length;
    const id = editing ? state.skills[idx].id : slugify($('#catId').value);
    if (!id) { toast('ID kategori wajib diisi (huruf kecil, angka, tanda hubung).', 'error'); $('#catId').focus(); return; }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) { toast('ID kategori hanya boleh huruf kecil, angka, dan tanda hubung.', 'error'); $('#catId').focus(); return; }
    if (!editing && state.skills.some((c) => c.id === id)) { toast(`ID kategori “${id}” sudah digunakan.`, 'error'); $('#catId').focus(); return; }
    const titleEn = $('#catTitleEn').value.trim();
    const titleId = $('#catTitleId').value.trim();
    if (!titleEn || !titleId) { toast('Judul English dan judul Indonesia wajib diisi.', 'error'); (!titleEn ? $('#catTitleEn') : $('#catTitleId')).focus(); return; }
    let icon = $('#catIcon').value.trim().toLowerCase();
    if (icon && !icon.startsWith('bi-')) icon = `bi-${slugify(icon)}`;
    if (!/^bi-[a-z0-9-]+$/.test(icon)) icon = SKILL_ICON_FALLBACK;
    const next = { id, title_en: titleEn, title_id: titleId, icon, items: editing ? state.skills[idx].items.map((it) => ({ ...it })) : [] };
    if (editing) state.skills[idx] = next; else state.skills.push(next);
    closeDialog($('#categoryDialog'));
    recomputeDirty();
    renderSkills();
    renderDashboard();
    renderSettings();
    toast(editing ? 'Kategori keahlian diperbarui di draf.' : 'Kategori keahlian baru ditambahkan ke draf.', 'success', 3200);
  }

  function openSkillDialog(catIndex, itemIndex = -1) {
    const cat = state.skills[catIndex];
    if (!cat) return;
    const editing = Number.isInteger(itemIndex) && itemIndex >= 0 && itemIndex < cat.items.length;
    const item = editing ? cat.items[itemIndex] : null;
    $('#skillCatIndex').value = String(catIndex);
    $('#skillEditIndex').value = editing ? String(itemIndex) : '-1';
    $('#skillDialogTitle').textContent = editing ? 'Edit keahlian' : 'Tambah keahlian';
    $('#skillDialogSub').textContent = `Kategori: ${cat.title_id || cat.title_en}`;
    $('#skillName').value = item ? item.name : '';
    openDialog($('#skillDialog'));
    setTimeout(() => { const f = $('#skillName'); if (f) f.focus(); }, 40);
  }

  function onSkillSubmit(event) {
    event.preventDefault();
    const catIndex = Number($('#skillCatIndex').value);
    const editIndex = Number($('#skillEditIndex').value);
    const cat = state.skills[catIndex];
    if (!cat) { closeDialog($('#skillDialog')); return; }
    const name = $('#skillName').value.trim();
    if (!name) { toast('Nama alat atau keahlian wajib diisi.', 'error'); $('#skillName').focus(); return; }
    if (cat.items.some((it, i) => i !== editIndex && it.name.toLowerCase() === name.toLowerCase())) {
      toast(`“${name}” sudah ada di kategori ini.`, 'error');
      $('#skillName').focus();
      return;
    }
    if (editIndex >= 0 && editIndex < cat.items.length) cat.items[editIndex] = { name };
    else cat.items.push({ name });
    closeDialog($('#skillDialog'));
    recomputeDirty();
    renderSkills();
    renderDashboard();
    renderSettings();
    toast(editIndex >= 0 ? 'Item keahlian diperbarui di draf.' : 'Item keahlian baru ditambahkan ke draf.', 'success', 3200);
  }

  async function deleteSkillItem(catIndex, itemIndex) {
    const cat = state.skills[catIndex];
    const item = cat && cat.items[itemIndex];
    if (!item) return;
    const ok = await askConfirm({
      title: 'Hapus item keahlian?',
      html: `<p>Item <strong>${esc(item.name)}</strong> akan dihapus dari kategori <strong>${esc(cat.title_id || cat.title_en)}</strong> pada draf.</p>`,
      confirmLabel: 'Hapus item', danger: true
    });
    if (!ok) return;
    cat.items.splice(itemIndex, 1);
    recomputeDirty();
    renderSkills();
    renderDashboard();
    renderSettings();
    toast('Item keahlian dihapus dari draf. Publikasikan untuk menerapkan.', 'info', 3200);
  }

  async function deleteSkillCategory(catIndex) {
    const cat = state.skills[catIndex];
    if (!cat) return;
    const ok = await askConfirm({
      title: 'Hapus kategori keahlian?',
      html: `<p>Kategori <strong>${esc(cat.title_id || cat.title_en)}</strong> beserta <strong>${cat.items.length} item</strong> keahlian di dalamnya akan dihapus dari draf.</p><p>Perubahan baru tayang setelah Anda memublikasikan draf.</p>`,
      confirmLabel: 'Hapus kategori', danger: true
    });
    if (!ok) return;
    state.skills.splice(catIndex, 1);
    recomputeDirty();
    renderSkills();
    renderDashboard();
    renderSettings();
    toast('Kategori keahlian dihapus dari draf. Publikasikan untuk menerapkan.', 'info', 3200);
  }

  function handleSkillsGridClick(event) {
    const btn = event.target.closest('[data-skill-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-skill-action');
    const catIndex = Number(btn.getAttribute('data-cat'));
    const itemIndex = Number(btn.getAttribute('data-item'));
    if (action === 'add-cat') openCategoryDialog();
    else if (action === 'edit-cat') openCategoryDialog(catIndex);
    else if (action === 'delete-cat') deleteSkillCategory(catIndex);
    else if (action === 'add-item') openSkillDialog(catIndex);
    else if (action === 'edit-item') openSkillDialog(catIndex, itemIndex);
    else if (action === 'delete-item') deleteSkillItem(catIndex, itemIndex);
  }

  /* ------------------------------------------------------------------------
     Analytics (Firestore visitor_logs — aggregate, non-identifying fields)
     ------------------------------------------------------------------------ */
  function toJsDate(value) {
    if (!value) return null;
    if (typeof value.toDate === 'function') {
      try { return value.toDate(); } catch { return null; }
    }
    if (value instanceof Date) return value;
    if (typeof value === 'number') { const d = new Date(value); return Number.isNaN(d.getTime()) ? null : d; }
    if (typeof value === 'object' && typeof value.seconds === 'number') return new Date(value.seconds * 1000 + Math.floor((value.nanoseconds || 0) / 1e6));
    if (typeof value === 'string') { const d = new Date(value); return Number.isNaN(d.getTime()) ? null : d; }
    return null;
  }
  function explainFirestoreError(err) {
    const code = (err && (err.code || err.name)) ? String(err.code || err.name) : '';
    const message = (err && err.message) ? String(err.message) : '';
    if (/permission-denied/i.test(code) || /insufficient permissions/i.test(message)) {
      return 'Akses baca ditolak oleh aturan Firestore. Pastikan Anda masuk dengan akun admin dan aturan firestore.rules sudah diterapkan.';
    }
    if (/unauthenticated/i.test(code)) return 'Sesi login tidak valid untuk membaca analitik. Coba keluar lalu masuk kembali.';
    if (/unavailable|offline|failed to fetch|network/i.test(`${code} ${message}`)) return 'Tidak dapat terhubung ke Firestore. Periksa koneksi internet Anda lalu coba lagi.';
    if (/failed-precondition/i.test(code)) return 'Kueri analitik membutuhkan indeks Firestore. Periksa konsol Firebase untuk tautan pembuatan indeks.';
    return `Gagal memuat analitik: ${message || code || 'kesalahan tidak diketahui'}.`;
  }
  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function destroyAnalyticsCharts() {
    Object.keys(state.analytics.charts).forEach((key) => {
      const chart = state.analytics.charts[key];
      try { if (chart && typeof chart.destroy === 'function') chart.destroy(); } catch { /* ignore */ }
    });
    state.analytics.charts = {};
  }
  async function loadAnalytics() {
    if (state.analytics.loading) return;
    if (!state.db) {
      state.analytics.error = 'Firestore belum tersedia karena modul Firebase gagal dimuat. Periksa koneksi internet lalu muat ulang halaman.';
      state.analytics.loaded = true;
      renderAnalytics();
      return;
    }
    state.analytics.loading = true;
    state.analytics.error = null;
    if (state.tab === 'analytics') renderAnalytics();
    try {
      const snap = await state.db.collection('visitor_logs').orderBy('timestamp', 'desc').limit(1000).get();
      const logs = snap.docs.map((doc) => {
        const d = (typeof doc.data === 'function' ? doc.data() : {}) || {};
        return {
          id: doc.id,
          page: str(d.page) || 'index.html',
          browser: str(d.browser) || 'Tidak diketahui',
          os: str(d.os) || 'Tidak diketahui',
          referrer: str(d.referrer) || 'Direct',
          timezone: str(d.timezone) || '—',
          localeRegion: str(d.localeRegion) || '—',
          language: (str(d.language) || 'en').toLowerCase().slice(0, 5) || 'en',
          isNew: d.isNew === true || d.isNew === 'true',
          timestamp: toJsDate(d.timestamp)
        };
      }).filter((l) => l.timestamp instanceof Date && !Number.isNaN(l.timestamp.getTime()));
      logs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      state.analytics.logs = logs;
      state.analytics.loaded = true;
      state.analytics.updatedAt = new Date();
    } catch (err) {
      state.analytics.error = explainFirestoreError(err);
      state.analytics.loaded = true;
    } finally {
      state.analytics.loading = false;
      renderAnalytics();
      if (state.tab === 'dashboard') renderDashboard();
    }
  }
  function analyticsRangeStartMs(range) {
    if (range === 'all') return null;
    const days = Number(range) || 30;
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    start.setDate(start.getDate() - (days - 1));
    return start.getTime();
  }
  function filteredAnalyticsLogs() {
    const { logs, range, lang } = state.analytics;
    const startMs = analyticsRangeStartMs(range);
    return logs.filter((l) => {
      if (lang !== 'all' && l.language !== lang) return false;
      if (startMs != null && l.timestamp.getTime() < startMs) return false;
      return true;
    });
  }
  function aggregateLogs(list, keyFn) {
    const map = new Map();
    list.forEach((item) => {
      const key = keyFn(item) || 'Tidak diketahui';
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries()).map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }
  function normalizeReferrer(ref) {
    const value = str(ref).trim();
    if (!value || /^direct$/i.test(value)) return 'Direct';
    if (isValidHttpUrl(value)) return hostLabel(value) || value;
    return value.length > 36 ? `${value.slice(0, 35)}…` : value;
  }
  function topWithOther(items, limit) {
    if (items.length <= limit) return items;
    const head = items.slice(0, limit);
    const rest = items.slice(limit).reduce((sum, it) => sum + it.count, 0);
    if (rest > 0) head.push({ label: 'Lainnya', count: rest });
    return head;
  }
  function localDayKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }
  function localMonthKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  }
  function shortDayLabel(date) {
    try { return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(date); }
    catch { return `${date.getDate()}/${date.getMonth() + 1}`; }
  }
  function shortMonthLabel(date) {
    try { return new Intl.DateTimeFormat('id-ID', { month: 'short', year: '2-digit' }).format(date); }
    catch { return `${date.getMonth() + 1}/${String(date.getFullYear()).slice(2)}`; }
  }
  function buildDailySeries(logs, range) {
    if (range !== 'all') {
      const days = Number(range) || 30;
      const counts = new Map();
      logs.forEach((l) => {
        const key = localDayKey(l.timestamp);
        counts.set(key, (counts.get(key) || 0) + 1);
      });
      const labels = [];
      const data = [];
      const today = new Date();
      const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      for (let i = days - 1; i >= 0; i -= 1) {
        const d = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - i);
        labels.push(shortDayLabel(d));
        data.push(counts.get(localDayKey(d)) || 0);
      }
      return { labels, data };
    }
    const dayCounts = new Map();
    logs.forEach((l) => {
      const key = localDayKey(l.timestamp);
      dayCounts.set(key, (dayCounts.get(key) || 0) + 1);
    });
    const dayKeys = Array.from(dayCounts.keys()).sort();
    if (!dayKeys.length) return { labels: [], data: [] };
    if (dayKeys.length <= 62) {
      return {
        labels: dayKeys.map((key) => { const [y, m, d] = key.split('-').map(Number); return shortDayLabel(new Date(y, m - 1, d)); }),
        data: dayKeys.map((key) => dayCounts.get(key) || 0)
      };
    }
    const monthCounts = new Map();
    dayKeys.forEach((key) => {
      const monthKey = key.slice(0, 7);
      monthCounts.set(monthKey, (monthCounts.get(monthKey) || 0) + (dayCounts.get(key) || 0));
    });
    const monthKeys = Array.from(monthCounts.keys()).sort();
    return {
      labels: monthKeys.map((key) => { const [y, m] = key.split('-').map(Number); return shortMonthLabel(new Date(y, m - 1, 1)); }),
      data: monthKeys.map((key) => monthCounts.get(key) || 0)
    };
  }
  function emptyAnalyticsHtml(title, text) {
    return `<div class="adm-analytics-empty"><i class="bi bi-bar-chart-line"></i><h3>${esc(title)}</h3><p>${esc(text)}</p></div>`;
  }
  function analyticsSkeletonHtml() {
    return `<div class="adm-analytics-loading">
      <div class="adm-skeleton adm-skeleton--stat"></div>
      <div class="adm-skeleton adm-skeleton--stat"></div>
      <div class="adm-skeleton adm-skeleton--stat"></div>
      <div class="adm-skeleton adm-skeleton--stat"></div>
      <div class="adm-skeleton adm-skeleton--chart"></div>
      <div class="adm-skeleton adm-skeleton--chart"></div>
    </div>`;
  }
  const CHART_PALETTE = ['#c8ff4d', '#74c0ff', '#ffc266', '#ff8f8f', '#b392ff', '#7fe3a0', '#5fd6cf', '#f4a3ff'];
  function makeChart(key, canvasId, config) {
    if (typeof window.Chart === 'undefined') return false;
    const canvas = document.getElementById(canvasId);
    if (!canvas) return false;
    try {
      state.analytics.charts[key] = new window.Chart(canvas.getContext('2d'), config);
      return true;
    } catch { return false; }
  }
  function chartFallback(boxId, message = 'Chart.js tidak tersedia (periksa koneksi internet). Tabel data tetap dapat digunakan.') {
    const box = document.getElementById(boxId);
    if (box) box.innerHTML = `<div class="adm-chart-fallback">${esc(message)}</div>`;
  }
  function renderAnalyticsCharts(data) {
    destroyAnalyticsCharts();
    const animation = prefersReducedMotion() ? false : { duration: 480 };
    const tickColor = '#93a09a';
    const gridColor = 'rgba(255,255,255,0.07)';
    const baseFont = { family: 'Plus Jakarta Sans', size: 11 };
    const trend = {
      type: 'line',
      data: {
        labels: data.series.labels,
        datasets: [{
          label: 'Kunjungan', data: data.series.data,
          borderColor: '#c8ff4d', backgroundColor: 'rgba(200,255,77,0.13)',
          fill: true, tension: 0.35, borderWidth: 2.5, pointRadius: 2.5, pointHoverRadius: 5,
          pointBackgroundColor: '#c8ff4d', pointBorderColor: '#0c110f'
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, animation,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: gridColor, drawBorder: false }, ticks: { color: tickColor, maxRotation: 0, autoSkip: true, maxTicksLimit: 12, font: baseFont } },
          y: { beginAtZero: true, grid: { color: gridColor, drawBorder: false }, ticks: { color: tickColor, precision: 0, font: baseFont } }
        }
      }
    };
    if (!makeChart('trend', 'chartTrend', trend)) chartFallback('chartBoxTrend');

    function doughnut(key, canvasId, boxId, items) {
      const cfg = {
        type: 'doughnut',
        data: {
          labels: items.map((i) => i.label),
          datasets: [{ data: items.map((i) => i.count), backgroundColor: items.map((_, i) => CHART_PALETTE[i % CHART_PALETTE.length]), borderColor: '#0c110f', borderWidth: 2, hoverOffset: 6 }]
        },
        options: {
          responsive: true, maintainAspectRatio: false, animation, cutout: '62%',
          plugins: { legend: { position: 'bottom', labels: { color: tickColor, boxWidth: 10, padding: 12, font: baseFont } } }
        }
      };
      if (!makeChart(key, canvasId, cfg)) chartFallback(boxId);
    }
    doughnut('browser', 'chartBrowser', 'chartBoxBrowser', data.browsers);
    doughnut('lang', 'chartLang', 'chartBoxLang', data.languages);
    doughnut('os', 'chartOs', 'chartBoxOs', data.oses);

    const refs = topWithOther(data.referrers, 6);
    const refChart = {
      type: 'bar',
      data: {
        labels: refs.map((r) => r.label),
        datasets: [{ label: 'Kunjungan', data: refs.map((r) => r.count), backgroundColor: refs.map((_, i) => `${CHART_PALETTE[i % CHART_PALETTE.length]}cc`), borderRadius: 6, barThickness: 14 }]
      },
      options: {
        indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation,
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, grid: { color: gridColor, drawBorder: false }, ticks: { color: tickColor, precision: 0, font: baseFont } },
          y: { grid: { display: false }, ticks: { color: tickColor, font: baseFont, callback(value) { const label = this.getLabelForValue(value); return label.length > 24 ? `${label.slice(0, 23)}…` : label; } } }
        }
      }
    };
    if (!makeChart('referrer', 'chartReferrer', refChart)) chartFallback('chartBoxReferrer');
  }

  function renderAnalytics() {
    const host = $('#analyticsContent');
    if (!host) return;
    const a = state.analytics;
    $$('.adm-range-btn').forEach((btn) => btn.classList.toggle('is-active', String(a.range) === btn.getAttribute('data-range')));
    const langSel = $('#analyticsLang');
    if (langSel && langSel.value !== a.lang) langSel.value = a.lang;
    const refreshBtn = $('#btnRefreshAnalytics');
    if (refreshBtn) { refreshBtn.disabled = a.loading; refreshBtn.classList.toggle('is-loading', a.loading); }
    if (a.loading) {
      destroyAnalyticsCharts();
      host.innerHTML = analyticsSkeletonHtml();
      return;
    }
    if (a.error) {
      destroyAnalyticsCharts();
      host.innerHTML = `<div class="adm-analytics-empty">
        <i class="bi bi-cloud-slash"></i>
        <h3>Analitik tidak dapat dimuat</h3>
        <p>${esc(a.error)}</p>
        <button type="button" class="adm-btn adm-btn--primary" data-analytics-action="retry"><i class="bi bi-arrow-clockwise"></i><span>Coba lagi</span></button>
      </div>`;
      return;
    }
    if (!a.loaded) { host.innerHTML = ''; return; }
    if (!a.logs.length) {
      destroyAnalyticsCharts();
      host.innerHTML = emptyAnalyticsHtml('Belum ada data kunjungan', 'Data akan muncul di sini setelah pengunjung membuka situs produksi. Analitik hanya aktif di muhirabazram.github.io dan menghormati Do Not Track / Global Privacy Control.');
      return;
    }
    const filtered = filteredAnalyticsLogs();
    if (!filtered.length) {
      destroyAnalyticsCharts();
      host.innerHTML = `<div class="adm-analytics-empty">
        <i class="bi bi-funnel"></i>
        <h3>Tidak ada data pada filter ini</h3>
        <p>Belum ada kunjungan untuk rentang waktu dan bahasa yang dipilih. Coba rentang lebih panjang atau pilih “Semua bahasa”.</p>
        <button type="button" class="adm-btn adm-btn--soft" data-analytics-action="reset-filter"><i class="bi bi-arrow-counterclockwise"></i><span>Tampilkan semua data</span></button>
      </div>`;
      return;
    }
    destroyAnalyticsCharts();
    const total = filtered.length;
    const newCount = filtered.filter((l) => l.isNew).length;
    const newPct = total ? Math.round((newCount / total) * 100) : 0;
    const browsers = aggregateLogs(filtered, (l) => l.browser);
    const oses = aggregateLogs(filtered, (l) => l.os);
    const referrers = aggregateLogs(filtered, (l) => normalizeReferrer(l.referrer));
    const languages = aggregateLogs(filtered, (l) => (l.language === 'id' ? 'Bahasa Indonesia' : l.language === 'en' ? 'English' : (l.language || 'Lainnya').toUpperCase()));
    const series = buildDailySeries(filtered, a.range);
    const topBrowser = browsers[0];
    const topRef = referrers[0];
    const rangeText = a.range === 'all' ? 'semua data' : `${a.range} hari terakhir`;
    const langText = a.lang === 'all' ? 'semua bahasa' : `bahasa ${a.lang.toUpperCase()}`;
    const rows = filtered.slice(0, 30).map((l) => {
      const rawRef = str(l.referrer).trim() || 'Direct';
      const refDisplay = rawRef === 'Direct' ? 'Direct' : (isValidHttpUrl(rawRef) ? hostLabel(rawRef) : rawRef);
      const langLabel = l.language === 'id' ? 'ID' : l.language === 'en' ? 'EN' : l.language.toUpperCase();
      return `<tr>
        <td class="adm-table-time">${esc(formatDateTime(l.timestamp))}</td>
        <td><strong>${esc(l.page)}</strong></td>
        <td>${esc(l.browser)} <span style="color:var(--text-soft)">/ ${esc(l.os)}</span></td>
        <td>${esc(refDisplay.length > 34 ? `${refDisplay.slice(0, 33)}…` : refDisplay)}</td>
        <td>${esc(langLabel)}</td>
        <td>${esc(l.timezone)} <span style="color:var(--text-soft)">· ${esc(l.localeRegion)}</span></td>
        <td>${l.isNew ? '<span class="adm-chip adm-chip--accent">Baru</span>' : '<span class="adm-chip">Kembali</span>'}</td>
      </tr>`;
    }).join('');
    host.innerHTML = `
      <div class="adm-list-meta" style="margin-bottom:12px">
        <span>Menampilkan <strong>${formatNumber(total)}</strong> kunjungan · ${esc(rangeText)} · ${esc(langText)}</span>
        <span>Diperbarui ${esc(formatDateTime(a.updatedAt))}</span>
      </div>
      <div class="adm-analytics-stats">
        <div class="adm-mini-stat"><span>Total Kunjungan</span><strong>${formatNumber(total)}</strong><small>${esc(rangeText)}</small></div>
        <div class="adm-mini-stat"><span>Pengunjung Baru</span><strong>${newPct}%</strong><small>${formatNumber(newCount)} baru · ${formatNumber(total - newCount)} kembali</small></div>
        <div class="adm-mini-stat"><span>Browser Teratas</span><strong style="font-size:1.25rem">${esc(topBrowser ? topBrowser.label : '—')}</strong><small>${topBrowser ? `${Math.round((topBrowser.count / total) * 100)}% dari kunjungan` : '—'}</small></div>
        <div class="adm-mini-stat"><span>Sumber Teratas</span><strong style="font-size:1.15rem;overflow-wrap:anywhere">${esc(topRef ? topRef.label : '—')}</strong><small>${topRef ? `${formatNumber(topRef.count)} kunjungan` : '—'}</small></div>
      </div>
      <div class="adm-chart-grid">
        <div class="adm-chart-card adm-chart-card--wide">
          <div class="adm-chart-head"><h3>Tren kunjungan ${a.range === 'all' ? 'per hari/bulan' : 'harian'}</h3><span class="adm-chip">${series.labels.length} titik data</span></div>
          <div class="adm-chart-box" id="chartBoxTrend"><canvas id="chartTrend" role="img" aria-label="Grafik tren kunjungan"></canvas></div>
        </div>
        <div class="adm-chart-card">
          <div class="adm-chart-head"><h3>Browser</h3><span class="adm-chip">${browsers.length} jenis</span></div>
          <div class="adm-chart-box" id="chartBoxBrowser"><canvas id="chartBrowser" role="img" aria-label="Grafik browser"></canvas></div>
        </div>
        <div class="adm-chart-card">
          <div class="adm-chart-head"><h3>Sumber referrer</h3><span class="adm-chip">${referrers.length} sumber</span></div>
          <div class="adm-chart-box" id="chartBoxReferrer"><canvas id="chartReferrer" role="img" aria-label="Grafik sumber referrer"></canvas></div>
        </div>
        <div class="adm-chart-card">
          <div class="adm-chart-head"><h3>Bahasa situs</h3><span class="adm-chip">${languages.length} bahasa</span></div>
          <div class="adm-chart-box" id="chartBoxLang"><canvas id="chartLang" role="img" aria-label="Grafik bahasa situs"></canvas></div>
        </div>
        <div class="adm-chart-card">
          <div class="adm-chart-head"><h3>Sistem operasi</h3><span class="adm-chip">${oses.length} sistem</span></div>
          <div class="adm-chart-box" id="chartBoxOs"><canvas id="chartOs" role="img" aria-label="Grafik sistem operasi"></canvas></div>
        </div>
      </div>
      <div class="adm-card-head" style="margin:22px 0 10px">
        <div><p class="adm-eyebrow">Log terbaru</p><h2 style="font-size:1.05rem;margin-top:3px">${formatNumber(Math.min(30, filtered.length))} dari ${formatNumber(total)} kunjungan</h2></div>
      </div>
      <div class="adm-analytics-table-wrap">
        <table class="adm-table">
          <thead><tr><th>Waktu</th><th>Halaman</th><th>Browser / OS</th><th>Referrer</th><th>Bahasa</th><th>Zona waktu · Locale</th><th>Status</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
    renderAnalyticsCharts({ series, browsers, referrers, languages, oses });
  }

  function csvCell(value) {
    const text = value == null ? '' : String(value);
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }

  function exportAnalyticsCsvFile() {
    if (!state.analytics.loaded) {
      toast('Data analitik belum dimuat. Muat ulang analitik terlebih dahulu.', 'warn');
      return;
    }
    if (state.analytics.error) {
      toast('Analitik sedang error. Perbaiki/muat ulang sebelum mengekspor.', 'error');
      return;
    }
    const rows = filteredAnalyticsLogs();
    if (!rows.length) {
      toast('Tidak ada log pada rentang dan bahasa aktif untuk diekspor.', 'warn');
      return;
    }

    const headers = [
      'Waktu Lokal', 'Waktu ISO', 'Halaman', 'Browser', 'Sistem Operasi',
      'Referrer', 'Zona Waktu', 'Locale', 'Bahasa', 'Pengunjung Baru', 'ID Log'
    ];
    const lines = [headers.map(csvCell).join(',')];
    rows.forEach((log) => {
      lines.push([
        formatDateTime(log.timestamp),
        log.timestamp instanceof Date && !Number.isNaN(log.timestamp.getTime()) ? log.timestamp.toISOString() : '',
        log.page,
        log.browser,
        log.os,
        log.referrer,
        log.timezone,
        log.localeRegion,
        log.language,
        log.isNew ? 'Baru' : 'Kembali',
        log.id
      ].map(csvCell).join(','));
    });

    // BOM membantu Excel membaca UTF-8 (termasuk karakter Indonesia) dengan benar.
    const csv = `﻿${lines.join('\r\n')}\r\n`;
    downloadTextFile(`muhirabazram-visitor-logs-${timestampSlug()}.csv`, csv, 'text/csv');
    toast(`${formatNumber(rows.length)} log kunjungan diekspor sebagai CSV/Excel.`, 'success', 4200);
  }

  /* ------------------------------------------------------------------------
     Settings, backup, import & data loading
     ------------------------------------------------------------------------ */
  function populateGithubForm() {
    setFieldValue('ghOwner', state.gh.owner);
    setFieldValue('ghRepo', state.gh.repo);
    setFieldValue('ghBranch', state.gh.branch);
    const tokenInput = $('#ghToken');
    if (tokenInput) { tokenInput.value = state.gh.token || ''; tokenInput.type = 'password'; }
    const eye = $('#toggleGhToken');
    if (eye) { eye.innerHTML = '<i class="bi bi-eye"></i>'; eye.setAttribute('aria-label', 'Tampilkan token'); eye.title = 'Tampilkan token'; }
    const remember = $('#ghRemember');
    if (remember) remember.checked = Boolean(state.gh.remember);
  }

  function renderSettings() {
    const chip = $('#ghStatusChip');
    if (chip) {
      const targetOk = Boolean(state.gh.owner && state.gh.repo && state.gh.branch);
      const tokenOk = Boolean(state.gh.token);
      chip.className = `adm-chip ${targetOk && tokenOk ? 'adm-chip--success' : targetOk ? 'adm-chip--warn' : 'adm-chip--danger'}`;
      chip.textContent = targetOk && tokenOk ? 'Token siap' : targetOk ? 'Token belum diisi' : 'Belum lengkap';
    }
    const summary = $('#settingsPublishSummary');
    if (summary) {
      const rows = [];
      rows.push(`<div class="adm-summary-row"><span>Target repositori</span><strong>${esc(state.gh.owner || '—')}/${esc(state.gh.repo || '—')} @ ${esc(state.gh.branch || '—')}</strong></div>`);
      rows.push(`<div class="adm-summary-row ${state.gh.token ? 'is-ok' : 'is-warn'}"><span>Token GitHub</span><strong>${state.gh.token ? `Tersimpan di ${state.gh.remember ? 'localStorage (diingat)' : 'sessionStorage (sesi ini)'}` : 'Belum diisi'}</strong></div>`);
      const parts = [];
      if (state.dirty.projects) parts.push('data proyek');
      if (state.dirty.skills) parts.push('data keahlian');
      const pendingCount = committedPendingCount();
      if (pendingCount) parts.push(`${pendingCount} aset gambar`);
      rows.push(`<div class="adm-summary-row ${parts.length ? 'is-warn' : 'is-ok'}"><span>Perubahan menunggu</span><strong>${parts.length ? esc(parts.join(' · ')) : 'Tidak ada'}</strong></div>`);
      const base = currentRemoteBaseForTarget();
      rows.push(`<div class="adm-summary-row ${base ? 'is-ok' : 'is-warn'}"><span>Basis remote</span><strong>${base ? `commit ${esc(base.commitSha.slice(0, 7))} · ${esc(formatDateTime(base.capturedAt))}` : 'Belum terverifikasi'}</strong></div>`);
      if (state.lastPublish && state.lastPublish.sha) {
        rows.push(`<div class="adm-summary-row"><span>Publikasi terakhir</span><strong><a href="${esc(state.lastPublish.url)}" target="_blank" rel="noopener" style="color:var(--accent-text)">${esc(state.lastPublish.sha.slice(0, 7))}</a> · ${esc(formatDateTime(state.lastPublish.at))}</strong></div>`);
      }
      summary.innerHTML = rows.join('');
    }
    const info = $('#settingsDataInfo');
    if (info) {
      const items = state.skills.reduce((sum, c) => sum + c.items.length, 0);
      const base = currentRemoteBaseForTarget();
      const pendingCount = committedPendingCount();
      const rows = [
        ['Sumber basis data', state.baseline.label || '—'],
        ['Basis dimuat / diperbarui', state.baseline.loadedAt ? formatDateTime(state.baseline.loadedAt) : '—'],
        ['Proyek', `${state.projects.length} proyek`],
        ['Keahlian', `${state.skills.length} kategori · ${items} item`],
        ['Aset menunggu publikasi', `${pendingCount} berkas`],
        ['Basis remote', base ? `${base.owner}/${base.repo}@${base.branch} · commit ${base.commitSha.slice(0, 7)}` : 'Belum terverifikasi'],
        ['Publikasi terakhir (perangkat ini)', state.lastPublish && state.lastPublish.sha ? `${state.lastPublish.sha.slice(0, 7)} · ${formatDateTime(state.lastPublish.at)}` : 'Belum ada']
      ];
      info.innerHTML = rows.map(([label, value]) => `<div class="adm-info-row"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('');
    }
  }

  function downloadBackupBundle() {
    const bundle = {
      app: 'muhirabazram-portfolio-admin',
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      projects: JSON.parse(serializeProjects(state.projects)),
      skills: JSON.parse(serializeSkills(state.skills))
    };
    downloadTextFile(`muhirabazram-backup-${timestampSlug()}.json`, `${JSON.stringify(bundle, null, 2)}\n`);
    toast('Backup lengkap diunduh. Simpan berkas ini di tempat yang aman.', 'success', 3600);
  }
  function downloadProjectsFile() {
    downloadTextFile('portfolio-data.json', serializeProjects(state.projects));
    toast('portfolio-data.json diunduh.', 'success', 3000);
  }
  function downloadSkillsFile() {
    downloadTextFile('skills-data.json', serializeSkills(state.skills));
    toast('skills-data.json diunduh.', 'success', 3000);
  }

  function validateImportedProjects(list) {
    const errors = [];
    if (!Array.isArray(list) || !list.length) return ['Daftar proyek kosong atau bukan array.'];
    const seen = new Set();
    list.forEach((p, i) => {
      const label = p && p.id ? `“${p.id}”` : `ke-${i + 1}`;
      if (!p || typeof p !== 'object') { errors.push(`Item proyek ${label} bukan objek yang valid.`); return; }
      if (!p.id) errors.push(`Proyek ${label} tidak memiliki ID.`);
      else if (seen.has(p.id)) errors.push(`ID proyek ganda: ${p.id}.`);
      else seen.add(p.id);
      if (!Array.isArray(p.categories) || !p.categories.some((c) => CATEGORY_ORDER.includes(c))) {
        errors.push(`Proyek ${label} tidak memiliki kategori valid (design, 3ddesign, web, mobile, video, photo).`);
      }
    });
    if (errors.length > 6) { const rest = errors.length - 6; errors.splice(6); errors.push(`…dan ${rest} masalah lain.`); }
    return errors;
  }
  function validateImportedSkills(list) {
    const errors = [];
    if (!Array.isArray(list) || !list.length) return ['Daftar keahlian kosong atau bukan array.'];
    const seen = new Set();
    list.forEach((c, i) => {
      const label = c && c.id ? `“${c.id}”` : `ke-${i + 1}`;
      if (!c || typeof c !== 'object') { errors.push(`Kategori keahlian ${label} bukan objek yang valid.`); return; }
      if (!c.id) errors.push(`Kategori ${label} tidak memiliki ID.`);
      else if (seen.has(c.id)) errors.push(`ID kategori ganda: ${c.id}.`);
      else seen.add(c.id);
      if (!c.title_en || !c.title_id) errors.push(`Kategori ${label} harus memiliki title_en dan title_id.`);
      if (c.items != null && !Array.isArray(c.items)) errors.push(`Item kategori ${label} harus berupa array.`);
    });
    if (errors.length > 6) { const rest = errors.length - 6; errors.splice(6); errors.push(`…dan ${rest} masalah lain.`); }
    return errors;
  }

  async function handleImportFile(file) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast('Berkas impor terlalu besar (maksimal 5 MB).', 'error', 4200);
      return;
    }
    let text;
    try { text = await file.text(); } catch { toast('Gagal membaca berkas impor.', 'error'); return; }
    let parsed;
    try { parsed = JSON.parse(text); } catch { toast('Berkas bukan JSON yang valid.', 'error', 4200); return; }
    let nextProjectsRaw = null;
    let nextSkillsRaw = null;
    if (Array.isArray(parsed)) {
      if (!parsed.length) { toast('Berkas JSON berisi array kosong — tidak ada data untuk diimpor.', 'error'); return; }
      const first = parsed[0] && typeof parsed[0] === 'object' ? parsed[0] : {};
      if (Array.isArray(first.items) || (('title_en' in first) && !('media_url' in first) && !('categories' in first))) nextSkillsRaw = parsed;
      else nextProjectsRaw = parsed;
    } else if (parsed && typeof parsed === 'object' && (Array.isArray(parsed.projects) || Array.isArray(parsed.skills))) {
      if (Array.isArray(parsed.projects)) nextProjectsRaw = parsed.projects;
      if (Array.isArray(parsed.skills)) nextSkillsRaw = parsed.skills;
    } else {
      toast('Struktur berkas tidak dikenali. Gunakan bundel backup (projects + skills), array proyek, atau array keahlian.', 'error', 5200);
      return;
    }
    if (!nextProjectsRaw && !nextSkillsRaw) { toast('Tidak ada data proyek atau keahlian yang ditemukan di berkas.', 'error'); return; }
    const errors = [];
    let nextProjects = null;
    let nextSkills = null;
    if (nextProjectsRaw) {
      const errs = validateImportedProjects(nextProjectsRaw);
      if (errs.length) errors.push(...errs.map((e) => `Proyek: ${e}`));
      else nextProjects = nextProjectsRaw.map(cleanProject);
    }
    if (nextSkillsRaw) {
      const errs = validateImportedSkills(nextSkillsRaw);
      if (errs.length) errors.push(...errs.map((e) => `Keahlian: ${e}`));
      else nextSkills = nextSkillsRaw.map(cleanSkillCategory);
    }
    if (errors.length) {
      await showAlert({
        title: 'Berkas impor tidak valid',
        icon: 'bi-exclamation-triangle-fill',
        html: `<p>Perbaiki masalah berikut lalu coba impor kembali:</p><ul>${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>`
      });
      return;
    }
    const parts = [];
    if (nextProjects) parts.push(`${nextProjects.length} proyek`);
    if (nextSkills) parts.push(`${nextSkills.length} kategori keahlian`);
    const ok = await askConfirm({
      title: 'Impor data ke draf?',
      icon: 'bi-upload',
      confirmLabel: 'Impor sebagai draf',
      html: `<p>Berkas berisi <strong>${esc(parts.join(' dan '))}</strong>. Data yang sesuai akan <strong>menggantikan seluruh data di memori</strong> dan ditandai sebagai perubahan yang belum dipublikasikan.</p>
        <p>Data yang sudah tayang di situs tidak berubah sampai Anda menekan Publikasikan.${state.editor.open ? ' Perubahan yang belum disimpan di editor proyek akan dibuang.' : ''}</p>`
    });
    if (!ok) return;
    closeProjectEditor(false);
    clearAssetCaches();
    if (nextProjects) state.projects = nextProjects;
    if (nextSkills) state.skills = nextSkills;
    recomputeDirty();
    renderAll();
    toast('Data impor berhasil dimuat ke draf. Periksa hasilnya lalu publikasikan bila sudah sesuai.', 'success', 5000);
  }

  async function discardAllChanges() {
    const editorDirty = state.editor.open && state.editor.isDirty;
    if (!hasAnyChanges() && !editorDirty) { toast('Tidak ada perubahan yang perlu dibatalkan.', 'info'); return; }
    const ok = await askConfirm({
      title: 'Batalkan semua perubahan?',
      html: '<p>Data proyek dan keahlian akan dikembalikan ke kondisi terakhir yang dimuat atau dipublikasikan. Semua aset gambar baru yang belum dipublikasikan akan dihapus dari antrean.</p><p>Tindakan ini tidak dapat diurungkan.</p>',
      confirmLabel: 'Batalkan semua perubahan', danger: true
    });
    if (!ok) return;
    closeProjectEditor(false);
    const restoredProjects = JSON.parse(state.baseline.projects).map(cleanProject);
    const restoredSkills = JSON.parse(state.baseline.skills).map(cleanSkillCategory);
    state.pendingAssets.forEach((asset) => { if (asset.url) URL.revokeObjectURL(asset.url); });
    state.pendingAssets.clear();
    state.projects = restoredProjects;
    state.skills = restoredSkills;
    recomputeDirty();
    renderAll();
    toast('Semua perubahan dibatalkan. Data kembali ke basis terakhir.', 'info', 3600);
  }

  async function reloadLocalDataWithConfirm() {
    if (hasAnyChanges() || (state.editor.open && state.editor.isDirty)) {
      const ok = await askConfirm({
        title: 'Muat ulang berkas lokal?',
        html: '<p>Perubahan yang belum dipublikasikan (termasuk perubahan editor dan aset baru) akan hilang. Data akan dibaca ulang dari <code>data/portfolio-data.json</code> dan <code>data/skills-data.json</code>.</p>',
        confirmLabel: 'Muat ulang dari lokal', danger: true
      });
      if (!ok) return;
    }
    const btn = $('#btnReloadLocal');
    setButtonLoading(btn, true);
    try {
      const ok = await loadLocalData({ sourceLabel: 'Berkas lokal' });
      if (ok) {
        captureRemoteBaseline({ silent: true });
        toast('Data lokal berhasil dimuat ulang.', 'success', 3200);
      }
    } finally { setButtonLoading(btn, false); }
  }

  async function loadRemoteDataAction() {
    const { owner, repo, branch } = state.gh;
    if (!owner || !repo || !branch) { toast('Lengkapi konfigurasi repositori GitHub terlebih dahulu.', 'warn'); switchTab('settings'); return; }
    if (hasAnyChanges() || (state.editor.open && state.editor.isDirty)) {
      const ok = await askConfirm({
        title: 'Muat data dari GitHub?',
        html: `<p>Data dari <strong>${esc(owner)}/${esc(repo)}@${esc(branch)}</strong> akan menggantikan data di memori. Perubahan yang belum dipublikasikan (termasuk perubahan editor) akan hilang.</p><p>Tips: unduh backup draf terlebih dahulu bila Anda ingin menyimpan perubahan lokal.</p>`,
        confirmLabel: 'Muat & timpa draf', danger: true
      });
      if (!ok) return;
    }
    const btn = $('#btnLoadRemote');
    setButtonLoading(btn, true);
    try {
      const [pText, sText] = await Promise.all([
        getRemoteFileRaw(DATA_PATHS.projects, branch),
        getRemoteFileRaw(DATA_PATHS.skills, branch)
      ]);
      if (pText == null && sText == null) throw new Error('Kedua berkas data tidak ditemukan di branch tersebut.');
      let nextProjects = null;
      let nextSkills = null;
      if (pText != null) {
        let parsed;
        try { parsed = JSON.parse(pText); } catch { throw new Error('portfolio-data.json di remote bukan JSON yang valid.'); }
        const errs = validateImportedProjects(parsed);
        if (errs.length) throw new Error(`portfolio-data.json remote belum sesuai skema v2: ${errs[0]}`);
        nextProjects = parsed.map(cleanProject);
      }
      if (sText != null) {
        let parsed;
        try { parsed = JSON.parse(sText); } catch { throw new Error('skills-data.json di remote bukan JSON yang valid.'); }
        const errs = validateImportedSkills(parsed);
        if (errs.length) throw new Error(`skills-data.json remote belum sesuai skema v2: ${errs[0]}`);
        nextSkills = parsed.map(cleanSkillCategory);
      }
      closeProjectEditor(false);
      clearAssetCaches();
      if (nextProjects) state.projects = nextProjects;
      if (nextSkills) state.skills = nextSkills;
      state.baseline = {
        projects: serializeProjects(state.projects),
        skills: serializeSkills(state.skills),
        label: `GitHub ${owner}/${repo}@${branch}`,
        loadedAt: new Date()
      };
      state.editor.previewMode = 'card';
      recomputeDirty(false);
      renderAll();
      await captureRemoteBaseline({ silent: true });
      toast(`Data dari ${owner}/${repo}@${branch} berhasil dimuat sebagai basis draf baru.`, 'success', 4200);
    } catch (err) {
      const msg = err && err.status !== undefined ? explainGhError(err) : (err && err.message) || 'Kesalahan tidak diketahui.';
      toast(`Gagal memuat data dari GitHub: ${msg}`, 'error', 6200);
    } finally { setButtonLoading(btn, false); }
  }

  /* ------------------------------------------------------------------------
     Data loading
     ------------------------------------------------------------------------ */
  async function fetchJsonNoStore(url) {
    const res = await fetch(`${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  async function loadLocalData({ sourceLabel = 'Berkas lokal' } = {}) {
    closeProjectEditor(false);
    clearAssetCaches();
    let projectsRaw;
    let skillsRaw;
    let label = sourceLabel;
    try {
      [projectsRaw, skillsRaw] = await Promise.all([fetchJsonNoStore(DATA_PATHS.projects), fetchJsonNoStore(DATA_PATHS.skills)]);
    } catch (localErr) {
      try {
        const base = 'https://muhirabazram.github.io/';
        [projectsRaw, skillsRaw] = await Promise.all([
          fetchJsonNoStore(`${base}${DATA_PATHS.projects}`),
          fetchJsonNoStore(`${base}${DATA_PATHS.skills}`)
        ]);
        label = 'Situs live (fallback)';
      } catch (remoteErr) {
        state.projects = [];
        state.skills = [];
        state.baseline = { projects: '[]', skills: '[]', label: 'Gagal memuat data', loadedAt: new Date() };
        state.loaded = true;
        recomputeDirty(false);
        renderAll();
        toast('Gagal memuat data lokal maupun fallback situs live. Periksa koneksi internet lalu muat ulang halaman.', 'error', 6200);
        return false;
      }
    }
    if (!Array.isArray(projectsRaw) || !Array.isArray(skillsRaw)) {
      state.projects = [];
      state.skills = [];
      state.baseline = { projects: '[]', skills: '[]', label: 'Format data tidak valid', loadedAt: new Date() };
      state.loaded = true;
      recomputeDirty(false);
      renderAll();
      toast('Format berkas data tidak valid (keduanya harus berupa array JSON).', 'error', 5400);
      return false;
    }
    state.projects = projectsRaw.map(cleanProject);
    state.skills = skillsRaw.map(cleanSkillCategory);
    state.baseline = {
      projects: serializeProjects(state.projects),
      skills: serializeSkills(state.skills),
      label,
      loadedAt: new Date()
    };
    state.loaded = true;
    state.editor.previewMode = 'card';
    recomputeDirty(false);
    renderAll();
    return true;
  }

  /* ------------------------------------------------------------------------
     Auth, login screen & idle timeout
     ------------------------------------------------------------------------ */
  const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];

  function showFirebaseWarning(text, disableButton = true) {
    const box = $('#loginFirebaseWarning');
    const span = $('#loginFirebaseWarningText');
    if (span) span.textContent = text;
    if (box) box.hidden = false;
    if (disableButton) {
      const btn = $('#loginSubmit');
      if (btn) btn.disabled = true;
    }
  }
  function showBootScreen() {
    const boot = $('#bootScreen');
    if (boot) boot.hidden = false;
    const login = $('#loginScreen');
    if (login) login.hidden = true;
    const app = $('#adminApp');
    if (app) app.hidden = true;
  }
  function showLoginScreen() {
    const boot = $('#bootScreen');
    if (boot) boot.hidden = true;
    const login = $('#loginScreen');
    if (login) login.hidden = false;
    const app = $('#adminApp');
    if (app) app.hidden = true;
    document.title = 'Masuk — Studio Console';
    closeSidebar();
  }
  function showLoginError(message) {
    const box = $('#loginError');
    const span = $('#loginErrorText');
    if (span) span.textContent = message;
    if (box) box.hidden = false;
  }
  function clearLoginError() {
    const box = $('#loginError');
    if (box) box.hidden = true;
    const span = $('#loginErrorText');
    if (span) span.textContent = '';
  }
  function mapAuthError(code) {
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
      case 'auth/invalid-email':
      case 'auth/invalid-login-credentials':
        return 'Username atau kata sandi tidak sesuai. Periksa kembali lalu coba lagi.';
      case 'auth/too-many-requests':
        return 'Terlalu banyak percobaan masuk. Tunggu beberapa menit lalu coba lagi.';
      case 'auth/user-disabled':
        return 'Akun administrator ini dinonaktifkan.';
      case 'auth/network-request-failed':
        return 'Tidak dapat terhubung ke layanan autentikasi. Periksa koneksi internet Anda.';
      case 'auth/operation-not-allowed':
        return 'Metode login email/password belum diaktifkan di Firebase Console.';
      default:
        return 'Gagal masuk. Periksa koneksi internet Anda lalu coba lagi.';
    }
  }
  function resetLoginButton() {
    const btn = $('#loginSubmit');
    if (btn) {
      btn.classList.remove('is-loading');
      btn.disabled = !state.firebaseReady ? true : false;
    }
    const label = $('#loginSubmitLabel');
    if (label) label.textContent = 'Masuk ke Console';
  }
  async function handleLoginSubmit(event) {
    event.preventDefault();
    clearLoginError();
    if (!state.firebaseReady) {
      showLoginError('Modul autentikasi belum siap. Periksa koneksi internet Anda lalu muat ulang halaman ini.');
      return;
    }
    const rawUser = $('#loginUsername').value.trim();
    const password = $('#loginPassword').value;
    if (!rawUser) { showLoginError('Username atau email admin wajib diisi.'); $('#loginUsername').focus(); return; }
    if (!password) { showLoginError('Kata sandi wajib diisi.'); $('#loginPassword').focus(); return; }
    const email = rawUser.includes('@') ? rawUser : `${rawUser.toLowerCase()}@${ADMIN_EMAIL_DOMAIN}`;
    const btn = $('#loginSubmit');
    const label = $('#loginSubmitLabel');
    setButtonLoading(btn, true);
    if (label) label.textContent = 'Memeriksa kredensial…';
    try {
      await state.auth.signInWithEmailAndPassword(email, password);
    } catch (err) {
      showLoginError(mapAuthError(err && err.code));
      $('#loginPassword').select();
    } finally {
      setButtonLoading(btn, false);
      if (label) label.textContent = 'Masuk ke Console';
    }
  }

  function writeActivity(now = Date.now()) {
    state.lastActivityWrite = now;
    try { localStorage.setItem(ACTIVITY_KEY, String(now)); } catch { /* ignore */ }
  }
  function onUserActivity() {
    const now = Date.now();
    if (now - state.lastActivityWrite < 2000) return;
    writeActivity(now);
  }
  function startActivityTracking() {
    writeActivity();
    if (!state.activityBound) {
      ACTIVITY_EVENTS.forEach((evt) => window.addEventListener(evt, onUserActivity, { passive: true }));
      state.activityBound = true;
    }
    if (state.idleTimer) clearInterval(state.idleTimer);
    state.idleTimer = setInterval(checkIdle, 60 * 1000);
  }
  function teardownActivityTracking() {
    if (state.activityBound) {
      ACTIVITY_EVENTS.forEach((evt) => window.removeEventListener(evt, onUserActivity));
      state.activityBound = false;
    }
    if (state.idleTimer) { clearInterval(state.idleTimer); state.idleTimer = null; }
  }
  function checkIdle() {
    if (!state.user) return;
    let last = 0;
    try { last = Number(localStorage.getItem(ACTIVITY_KEY) || 0); } catch { last = state.lastActivityWrite; }
    if (last && Date.now() - last > SESSION_TIMEOUT_MS) {
      teardownActivityTracking();
      if (!state.gh.remember) {
        try { sessionStorage.removeItem(STORAGE_KEYS.token); } catch { /* ignore */ }
        state.gh.token = '';
      }
      toast('Sesi berakhir karena tidak ada aktivitas selama 1 jam. Silakan masuk kembali.', 'warn', 5200);
      if (state.auth) state.auth.signOut();
    }
  }

  function resetAppData() {
    closeProjectEditor(false);
    clearAssetCaches();
    state.projects = [];
    state.skills = [];
    state.loaded = false;
    state.initializing = false;
    state.dirty = { projects: false, skills: false };
    state.baseline = { projects: '[]', skills: '[]', label: 'Belum dimuat', loadedAt: null };
    state.remoteBase = null;
    state.publishBusy = false;
    state.list = { query: '', category: 'all' };
    state.tab = 'dashboard';
    destroyAnalyticsCharts();
    state.analytics = { loaded: false, loading: false, error: null, logs: [], range: 30, lang: 'all', charts: {}, updatedAt: null };
    const search = $('#projectListSearch'); if (search) search.value = '';
    const catSel = $('#projectListCategory'); if (catSel) catSel.value = 'all';
    const langSel = $('#analyticsLang'); if (langSel) langSel.value = 'all';
  }

  function onLoggedIn(user) {
    const alreadyActive = state.user && state.user.uid === user.uid && (state.initializing || state.loaded);
    state.user = user;
    const emailSpan = $('#userEmail');
    if (emailSpan) emailSpan.textContent = user.email || `${ADMIN_EMAIL_DOMAIN}`;
    if (alreadyActive) return;
    state.initializing = true;
    if (state.bootTimer) { clearTimeout(state.bootTimer); state.bootTimer = null; }
    const boot = $('#bootScreen'); if (boot) boot.hidden = true;
    const login = $('#loginScreen'); if (login) login.hidden = true;
    const app = $('#adminApp'); if (app) app.hidden = false;
    clearLoginError();
    const pwd = $('#loginPassword'); if (pwd) pwd.value = '';
    const warn = $('#loginFirebaseWarning'); if (warn) warn.hidden = true;
    resetLoginButton();
    startActivityTracking();
    populateGithubForm();
    state.tab = 'dashboard';
    switchTab('dashboard');
    (async () => {
      try {
        await loadLocalData({ sourceLabel: 'Berkas lokal' });
        await captureRemoteBaseline({ silent: true });
      } finally {
        state.initializing = false;
      }
    })();
  }

  function onLoggedOut() {
    state.user = null;
    teardownActivityTracking();
    $$('dialog[open]').forEach((d) => { try { d.close('cancel'); } catch { /* ignore */ } });
    if (state.confirmResolver) { const r = state.confirmResolver; state.confirmResolver = null; r(false); }
    resetAppData();
    showLoginScreen();
    clearLoginError();
    if (state.firebaseReady) {
      const warn = $('#loginFirebaseWarning'); if (warn) warn.hidden = true;
    }
    resetLoginButton();
    syncModalState();
  }

  async function handleLogoutClick() {
    const dirty = hasAnyChanges() || (state.editor.open && state.editor.isDirty);
    if (dirty) {
      const ok = await askConfirm({
        title: 'Keluar dari Studio Console?',
        html: '<p>Masih ada perubahan yang belum dipublikasikan. Jika keluar sekarang, draf di memori akan hilang.</p><p>Unduh backup terlebih dahulu di Pengaturan bila ingin menyimpannya.</p>',
        confirmLabel: 'Tetap keluar', danger: true
      });
      if (!ok) return;
    }
    try {
      if (!state.gh.remember) {
        try { sessionStorage.removeItem(STORAGE_KEYS.token); } catch { /* ignore */ }
        state.gh.token = '';
        state.gh.remember = false;
      }
      if (state.auth) await state.auth.signOut(); else onLoggedOut();
    } catch {
      toast('Gagal keluar. Coba lagi.', 'error');
    }
  }

  function initFirebase() {
    const hasFirebase = typeof window.firebase !== 'undefined' && window.firebase.initializeApp && window.firebase.auth;
    if (!hasFirebase) {
      showLoginScreen();
      showFirebaseWarning('Skrip Firebase gagal dimuat. Periksa koneksi internet Anda lalu muat ulang halaman ini.');
      return;
    }
    try {
      if (!window.firebase.apps || !window.firebase.apps.length) window.firebase.initializeApp(FIREBASE_CONFIG);
      state.auth = window.firebase.auth();
      state.firebaseReady = true;
      try { state.db = window.firebase.firestore ? window.firebase.firestore() : null; } catch { state.db = null; }
      state.auth.onAuthStateChanged((user) => {
        if (user) onLoggedIn(user);
        else onLoggedOut();
      });
    } catch (err) {
      state.firebaseReady = false;
      showLoginScreen();
      showFirebaseWarning('Inisialisasi Firebase gagal. Periksa konfigurasi atau koneksi lalu muat ulang halaman.');
    }
  }

  /* ------------------------------------------------------------------------
     Small UI helpers & settings actions
     ------------------------------------------------------------------------ */
  function togglePasswordVisibility(inputId, buttonId) {
    const input = document.getElementById(inputId);
    const btn = document.getElementById(buttonId);
    if (!input || !btn) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.innerHTML = `<i class="bi ${show ? 'bi-eye-slash' : 'bi-eye'}"></i>`;
    const noun = inputId === 'ghToken' ? 'token' : 'kata sandi';
    const label = show ? `Sembunyikan ${noun}` : `Tampilkan ${noun}`;
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }
  async function clearSavedToken() {
    const hasToken = Boolean(state.gh.token || ($('#ghToken') && $('#ghToken').value.trim()));
    if (!hasToken) { toast('Tidak ada token tersimpan untuk dihapus.', 'info'); return; }
    const ok = await askConfirm({
      title: 'Hapus token GitHub tersimpan?',
      html: '<p>Token akan dihapus dari <code>localStorage</code> dan <code>sessionStorage</code> browser ini. Anda perlu memasukkannya kembali untuk memublikasikan perubahan.</p>',
      confirmLabel: 'Hapus token', danger: true
    });
    if (!ok) return;
    try {
      localStorage.removeItem(STORAGE_KEYS.token);
      sessionStorage.removeItem(STORAGE_KEYS.token);
    } catch { /* ignore */ }
    state.gh.token = '';
    state.gh.remember = false;
    state.remoteBase = null;
    const tokenInput = $('#ghToken'); if (tokenInput) { tokenInput.value = ''; tokenInput.type = 'password'; }
    const eye = $('#toggleGhToken'); if (eye) { eye.innerHTML = '<i class="bi bi-eye"></i>'; eye.setAttribute('aria-label', 'Tampilkan token'); }
    const remember = $('#ghRemember'); if (remember) remember.checked = false;
    renderSettings();
    renderDirtyIndicators();
    renderGhStatus('info', 'Token dihapus', 'Token GitHub telah dihapus dari browser ini.');
    toast('Token GitHub tersimpan telah dihapus.', 'info', 3200);
  }

  function handleQuickAction(action) {
    if (action === 'new-project') requestOpenProjectEditor(null);
    else if (action === 'skills') switchTab('skills');
    else if (action === 'analytics') switchTab('analytics');
    else if (action === 'backup') downloadBackupBundle();
  }

  function resolveConfirm(value) {
    const dlg = $('#confirmDialog');
    const resolver = state.confirmResolver;
    state.confirmResolver = null;
    if (dlg && dlg.open) closeDialog(dlg, value ? 'confirm' : 'cancel');
    if (resolver) resolver(Boolean(value));
  }

  async function handleUploadInput(input, btn, handler) {
    const files = Array.from(input.files || []);
    if (!files.length) return;
    if (btn) { btn.classList.add('is-loading'); btn.disabled = true; }
    try { await handler(files); }
    finally {
      input.value = '';
      if (btn) { btn.classList.remove('is-loading'); btn.disabled = false; }
    }
  }

  /* ------------------------------------------------------------------------
     CV generator — 100% client-side, local-only private fields
     ------------------------------------------------------------------------ */
  const DEFAULT_CV_PROFILE = {
    lang: 'id', phone: '', summary: '', education: '', experience: '', certifications: ''
  };

  function cvLang() {
    const sel = $('#cvLang');
    const v = sel ? sel.value : 'id';
    return v === 'en' ? 'en' : 'id';
  }
  function cvText(value) {
    return String(value == null ? '' : value)
      .replace(/\r/g, '')
      .replace(/[\[\]<>]/g, '')
      .trim();
  }
  function cvSafeUrl(value) {
    const v = str(value).trim();
    if (/^mailto:[^\s@]+@[^\s@]+$/i.test(v)) return v;
    return isValidHttpUrl(v) ? v : '';
  }
  function cvLines(value) {
    return String(value || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  }
  function cvLoadProfile() {
    const saved = safeGetJson(STORAGE_KEYS.cvProfile) || {};
    return Object.assign({}, DEFAULT_CV_PROFILE, saved);
  }
  function cvSaveProfile(profile) {
    safeSetJson(STORAGE_KEYS.cvProfile, profile);
  }
  function cvPopulateForm() {
    const p = cvLoadProfile();
    const set = (id, value) => { const el = $('#' + id); if (el) el.value = value == null ? '' : String(value); };
    set('cvLang', p.lang);
    set('cvPhone', p.phone);
    set('cvSummary', p.summary);
    set('cvEducation', p.education);
    set('cvExperience', p.experience);
    set('cvCertifications', p.certifications);
  }
  function cvProfileFromForm() {
    return {
      lang: cvLang(),
      phone: ($('#cvPhone')?.value || '').trim(),
      summary: ($('#cvSummary')?.value || '').trim(),
      education: ($('#cvEducation')?.value || '').trim(),
      experience: ($('#cvExperience')?.value || '').trim(),
      certifications: ($('#cvCertifications')?.value || '').trim()
    };
  }
  function cvMapEducation(raw) {
    const map = { SD: null, SMP: null, SMA: null, PT: null };
    const extra = [];
    cvLines(raw).forEach((line) => {
      const parts = line.split('|').map((s) => s.trim());
      const head = (parts[0] || '').toUpperCase();
      const entry = { label: parts[0] || '', school: parts[1] || '', year: parts[2] || '' };
      if (/^SD\b/.test(head)) map.SD = entry;
      else if (/^SMP\b/.test(head)) map.SMP = entry;
      else if (/^(SMA|SMK)\b/.test(head)) map.SMA = entry;
      else if (/^(S1|D3|D4|S2|PT|PERGURUAN)\b/.test(head)) map.PT = entry;
      else extra.push(entry);
    });
    return { map, extra };
  }
  function buildCvMarkdown() {
    const profile = cvProfileFromForm();
    const lang = profile.lang === 'en' ? 'en' : 'id';
    const copy = CV_COPY[lang];
    const lines = [];

    lines.push(`# ${CV_OWNER.name}`);
    lines.push(copy.role);
    const contacts = [
      `[${CV_OWNER.email}](mailto:${CV_OWNER.email})`,
      `[muhirabazram.github.io](${CV_OWNER.site})`
    ];
    if (profile.phone) contacts.push(cvText(profile.phone));
    contacts.push(cvText(CV_OWNER.location));
    CV_OWNER.socials.forEach((s) => {
      const url = cvSafeUrl(s.url);
      if (url) contacts.push(`[${s.label}](${url})`);
    });
    lines.push(contacts.join(' · '));
    lines.push('');

    lines.push(`## ${copy.summaryLabel}`);
    lines.push(profile.summary ? cvText(profile.summary) : copy.summary);
    lines.push('');

    lines.push(`## ${copy.education}`);
    const { map, extra } = cvMapEducation(profile.education);
    copy.levels.forEach((level) => {
      const item = map[level.key];
      lines.push(`- **${level.label}**`);
      lines.push(`  - ${copy.school}: ${item ? cvText(item.school) : ''}`.trimEnd());
      lines.push(`  - ${copy.year}: ${item ? cvText(item.year) : ''}`.trimEnd());
    });
    extra.forEach((item) => {
      lines.push(`- **${cvText(item.label) || 'Lainnya'}**`);
      lines.push(`  - ${copy.school}: ${cvText(item.school)}`.trimEnd());
      lines.push(`  - ${copy.year}: ${cvText(item.year)}`.trimEnd());
    });
    lines.push('');

    lines.push(`## ${copy.experience}`);
    const expLines = cvLines(profile.experience);
    if (expLines.length) {
      expLines.forEach((line) => {
        const parts = line.split('|').map((s) => s.trim());
        const head = cvText(parts[0]);
        const org = parts[1] ? cvText(parts[1]) : copy.orgBlank;
        const year = parts[2] ? ` (${cvText(parts[2])})` : '';
        const detail = parts[3] ? ` — ${cvText(parts[3])}` : '';
        lines.push(`- **${head || copy.roleBlank}** — ${org}${year}${detail}`);
      });
    } else {
      lines.push(`- **${copy.roleBlank}** — ${copy.orgBlank} | ${copy.year}: `);
      lines.push(`  - ${copy.descBlank}: `);
      lines.push(`- **${copy.roleBlank}** — ${copy.orgBlank} | ${copy.year}: `);
      lines.push(`  - ${copy.descBlank}: `);
    }
    lines.push('');

    lines.push(`## ${copy.projects}`);
    const featured = state.projects
      .filter((p) => p.featured)
      .sort((a, b) => {
        const ai = CV_FEATURED_ORDER.indexOf(a.id);
        const bi = CV_FEATURED_ORDER.indexOf(b.id);
        if (ai !== -1 || bi !== -1) return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
        return String(b.date || '').localeCompare(String(a.date || ''));
      });
    const projects = (featured.length ? featured : sortByDateDesc(state.projects)).slice(0, 5);
    if (projects.length) {
      projects.forEach((p) => {
        const title = cvText(lang === 'en' ? (p.title_en || p.title_id) : (p.title_id || p.title_en));
        const desc = cvText(lang === 'en' ? (p.desc_en || p.desc_id) : (p.desc_id || p.desc_en));
        const tools = (p.tools || []).slice(0, 4).map(cvText).filter(Boolean).join(', ');
        const url = cvSafeUrl(p.project_url);
        const suffix = [p.date ? cvText(p.date) : '', tools ? `Tools: ${tools}` : '', url ? `[Link](${url})` : ''].filter(Boolean).join(' · ');
        lines.push(`- **${title}**${suffix ? ` (${suffix})` : ''}`);
        if (desc) lines.push(`  - ${desc}`);
      });
    } else {
      lines.push(`- ${copy.notFilled}`);
    }
    lines.push('');

    lines.push(`## ${copy.skills}`);
    if (state.skills.length) {
      state.skills.forEach((c) => {
        const label = cvText(lang === 'en' ? (c.title_en || c.title_id) : (c.title_id || c.title_en));
        const items = (c.items || []).map((it) => cvText(it.name)).filter(Boolean).join(', ');
        if (label && items) lines.push(`- **${label}:** ${items}`);
      });
    } else {
      lines.push(`- ${copy.notFilled}`);
    }
    lines.push('');

    lines.push(`## ${copy.certificates}`);
    const certs = cvLines(profile.certifications);
    if (certs.length) certs.forEach((line) => lines.push(`- ${cvText(line)}`));
    else lines.push(`- ${copy.notFilled}`);

    return `${lines.join('\n')}\n`;
  }
  function cvInline(raw) {
    let text = esc(raw);
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, label, rawUrl) => {
      const url = String(rawUrl).replace(/&amp;/g, '&');
      if (!cvSafeUrl(url)) return label;
      return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    });
    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    return text;
  }
  function renderCvMarkdownToHtml(md) {
    const lines = String(md || '').split(/\r?\n/);
    let html = '';
    let inList = false;
    let afterTitle = false;
    const closeList = () => { if (inList) { html += '</ul>'; inList = false; } };
    lines.forEach((raw) => {
      const line = raw.trimEnd();
      if (!line.trim()) { closeList(); return; }
      const heading = line.match(/^(#{1,3})\s+(.+)$/);
      if (heading) {
        closeList();
        const level = heading[1].length;
        html += `<h${level}>${cvInline(heading[2])}</h${level}>`;
        if (level === 1) afterTitle = true;
        return;
      }
      if (/^---+\s*$/.test(line)) { closeList(); html += '<hr>'; return; }
      const bullet = line.match(/^(\s*)-\s+(.+)$/);
      if (bullet) {
        if (!inList) { html += '<ul>'; inList = true; }
        html += `<li${bullet[1].length >= 2 ? ' class="cv-sub"' : ''}>${cvInline(bullet[2])}</li>`;
        return;
      }
      closeList();
      const isContact = afterTitle && /mailto:|muhirabazram\.github\.io/i.test(line);
      html += `<p${isContact ? ' class="cv-head-contact"' : ''}>${cvInline(line)}</p>`;
    });
    closeList();
    return html;
  }
  function cvStandaloneHtml(bodyHtml, lang) {
    const docLang = lang === 'en' ? 'en' : 'id';
    return `<!doctype html><html lang="${docLang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CV — ${esc(CV_OWNER.name)}</title><style>
      *{box-sizing:border-box}body{margin:0;background:#eef1ef;color:#14181b;font-family:Georgia,'Times New Roman',serif;line-height:1.62}
      main{max-width:820px;margin:24px auto;background:#fff;padding:48px 54px;box-shadow:0 18px 50px rgba(0,0,0,.12)}
      h1{font-family:Arial,Helvetica,sans-serif;font-size:1.9rem;margin:0 0 4px;letter-spacing:-.03em}
      h2{font-family:Arial,Helvetica,sans-serif;font-size:.78rem;text-transform:uppercase;letter-spacing:.14em;color:#1f4d35;border-bottom:1px solid #cbd5cf;padding-bottom:5px;margin:24px 0 10px}
      h3{font-family:Arial,Helvetica,sans-serif;font-size:1rem;margin:14px 0 4px}
      p{margin:0 0 8px}.cv-head-contact{font-family:Arial,Helvetica,sans-serif;font-size:.78rem;color:#415049}
      ul{margin:0 0 8px;padding-left:18px}li{margin-bottom:4px}li.cv-sub{list-style:none;margin-left:-14px;color:#4b5752;font-size:.94rem}
      a{color:#1f4d35;text-decoration:underline}hr{border:0;border-top:1px solid #d6ded9;margin:16px 0}
      @media print{body{background:#fff}main{box-shadow:none;margin:0;max-width:none;padding:0}}
    </style></head><body><main>${bodyHtml}</main></body></html>`;
  }
  function cvSetStatus(message) {
    const el = $('#cvStatus');
    if (el) el.textContent = message || '';
  }
  function cvSaveCurrentMarkdown() {
    const editor = $('#cvMarkdown');
    if (!editor) return '';
    const value = editor.value;
    try { localStorage.setItem(STORAGE_KEYS.cvMarkdown, value); } catch { /* ignore */ }
    cvSetStatus(`Draf tersimpan lokal pukul ${formatDateTime(new Date())}. Tidak dipublikasikan ke repositori.`);
    return value;
  }
  function renderCvPreview() {
    const editor = $('#cvMarkdown');
    const preview = $('#cvPreview');
    if (!editor || !preview) return;
    preview.innerHTML = renderCvMarkdownToHtml(editor.value);
  }
  function ensureCvLoaded(force = false) {
    if (!state.cv.initialized) { cvPopulateForm(); state.cv.initialized = true; }
    const editor = $('#cvMarkdown');
    if (!editor) return;
    let saved = null;
    try { saved = localStorage.getItem(STORAGE_KEYS.cvMarkdown); } catch { /* ignore */ }
    if (force || !editor.value) {
      editor.value = (force ? '' : saved) || buildCvMarkdown();
      if (!force && !saved) {
        try { localStorage.setItem(STORAGE_KEYS.cvMarkdown, editor.value); } catch { /* ignore */ }
        cvSetStatus('CV otomatis dibuat dari data web + template kosong. Tersimpan lokal di browser ini.');
      } else if (force) {
        cvSaveCurrentMarkdown();
      }
    }
    renderCvPreview();
  }
  function renderCv() { ensureCvLoaded(false); }
  function cvApplyFields() {
    cvSaveProfile(cvProfileFromForm());
    ensureCvLoaded(true);
    toast('Kolom tambahan diterapkan ke draf CV (tersimpan lokal).', 'success', 3200);
  }
  async function cvRegenerate() {
    const ok = await askConfirm({
      title: 'Isi ulang CV?',
      html: '<p>Draf CV yang sedang Anda edit akan diganti dengan versi terbaru dari data portofolio dan kolom tambahan. Data pribadi tambahan tetap tersimpan lokal.</p>',
      confirmLabel: 'Isi ulang'
    });
    if (!ok) return;
    cvApplyFields();
  }
  async function cvClearDraft() {
    const ok = await askConfirm({
      title: 'Hapus draf CV lokal?',
      html: '<p>Draf CV dan isian tambahan di perangkat ini akan dihapus, lalu CV baru dibuat ulang dari data web. Data di GitHub tidak berubah.</p>',
      confirmLabel: 'Hapus draf', danger: true
    });
    if (!ok) return;
    try { localStorage.removeItem(STORAGE_KEYS.cvMarkdown); localStorage.removeItem(STORAGE_KEYS.cvProfile); } catch { /* ignore */ }
    cvPopulateForm();
    ensureCvLoaded(true);
    toast('Draf lokal dihapus dan CV dibuat ulang dari data web.', 'info', 3200);
  }
  function cvDownload(kind) {
    const md = $('#cvMarkdown')?.value || '';
    if (!md.trim()) { toast('Draf CV masih kosong.', 'warn'); return; }
    const base = 'cv-muhammad-irfan-abdul-aziz-ramdani';
    if (kind === 'md') {
      downloadTextFile(`${base}.md`, md, 'text/plain');
    } else {
      const html = cvStandaloneHtml(renderCvMarkdownToHtml(md), cvLang());
      downloadTextFile(`${base}.html`, html, 'text/html');
    }
    toast(`Berkas CV .${kind} diunduh ke perangkat ini.`, 'success', 3200);
  }
  function cvPrint() {
    const md = $('#cvMarkdown')?.value || '';
    if (!md.trim()) { toast('Draf CV masih kosong.', 'warn'); return; }
    const html = cvStandaloneHtml(renderCvMarkdownToHtml(md), cvLang());
    const win = window.open('', '_blank');
    if (!win) { toast('Popup diblokir browser. Izinkan popup atau gunakan tombol Unduh .html.', 'error', 4200); return; }
    win.document.open();
    win.document.write(html);
    win.document.close();
    window.setTimeout(() => { try { win.focus(); win.print(); } catch { /* ignore */ } }, 250);
  }
  function initCvEvents() {
    ['cvLang', 'cvPhone', 'cvSummary', 'cvEducation', 'cvExperience', 'cvCertifications'].forEach((id) => {
      const el = $('#' + id);
      if (el) el.addEventListener('input', () => {
        cvSaveProfile(cvProfileFromForm());
        cvSetStatus('Isian tambahan tersimpan lokal. Klik “Terapkan kolom ke draf CV” untuk memperbarui draf.');
      });
    });
    const editor = $('#cvMarkdown');
    if (editor) editor.addEventListener('input', () => {
      renderCvPreview();
      window.clearTimeout(state.cv.saveTimer);
      state.cv.saveTimer = window.setTimeout(cvSaveCurrentMarkdown, 450);
    });
    const bind = (id, fn) => { const el = $('#' + id); if (el) el.addEventListener('click', fn); };
    bind('btnCvGenerate', cvRegenerate);
    bind('btnCvApplyFields', cvApplyFields);
    bind('btnCvDownloadMd', () => cvDownload('md'));
    bind('btnCvDownloadHtml', () => cvDownload('html'));
    bind('btnCvPrint', cvPrint);
    bind('btnCvClear', cvClearDraft);
  }

  /* ------------------------------------------------------------------------
     Event bindings
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Login
    const loginForm = $('#loginForm');
    if (loginForm) loginForm.addEventListener('submit', handleLoginSubmit);
    const toggleLogin = $('#toggleLoginPassword');
    if (toggleLogin) toggleLogin.addEventListener('click', () => togglePasswordVisibility('loginPassword', 'toggleLoginPassword'));
    const lu = $('#loginUsername'); if (lu) lu.addEventListener('input', clearLoginError);
    const lp = $('#loginPassword'); if (lp) lp.addEventListener('input', clearLoginError);

    // Sidebar & navigation
    $$('.adm-nav-link').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab'))));
    const sidebarToggle = $('#sidebarToggle');
    if (sidebarToggle) sidebarToggle.addEventListener('click', () => {
      const app = $('#adminApp');
      if (app && app.classList.contains('sidebar-open')) closeSidebar(); else openSidebar();
    });
    const backdrop = $('#sidebarBackdrop'); if (backdrop) backdrop.addEventListener('click', closeSidebar);
    const logoutBtn = $('#btnLogout'); if (logoutBtn) logoutBtn.addEventListener('click', handleLogoutClick);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        const app = $('#adminApp');
        if (app && app.classList.contains('sidebar-open')) closeSidebar();
      }
    });
    $$('[data-goto]').forEach((btn) => btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-goto');
      if (target === 'projects') { requestOpenProjectEditor(null); return; }
      switchTab(target);
    }));
    $$('[data-quick]').forEach((btn) => btn.addEventListener('click', () => handleQuickAction(btn.getAttribute('data-quick'))));
    const dashRecent = $('#dashRecent');
    if (dashRecent) dashRecent.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-open-project]');
      if (!btn) return;
      requestOpenProjectEditor(btn.getAttribute('data-open-project'));
    });

    // Topbar
    const publishBtn = $('#publishBtn'); if (publishBtn) publishBtn.addEventListener('click', openPublishDialog);

    // Projects list
    const addBtn = $('#btnAddProject'); if (addBtn) addBtn.addEventListener('click', () => requestOpenProjectEditor(null));
    const searchInput = $('#projectListSearch');
    if (searchInput) {
      const runSearch = debounce(() => { state.list.query = searchInput.value; renderProjectsList(); }, 150);
      searchInput.addEventListener('input', runSearch);
      searchInput.addEventListener('search', () => { state.list.query = searchInput.value; renderProjectsList(); });
    }
    const catFilter = $('#projectListCategory');
    if (catFilter) catFilter.addEventListener('change', () => { state.list.category = catFilter.value; renderProjectsList(); });
    const projectsList = $('#projectsList'); if (projectsList) projectsList.addEventListener('click', handleProjectsListClick);

    // Project editor
    const backBtn = $('#editorBackBtn'); if (backBtn) backBtn.addEventListener('click', backToProjectsList);
    const resetBtn = $('#editorResetBtn'); if (resetBtn) resetBtn.addEventListener('click', resetEditorToBase);
    const saveBtn = $('#editorSaveBtn'); if (saveBtn) saveBtn.addEventListener('click', () => applyProjectDraft());
    const savePubBtn = $('#editorSavePublishBtn'); if (savePubBtn) savePubBtn.addEventListener('click', saveDraftAndPublish);
    const projectForm = $('#projectForm');
    if (projectForm) {
      projectForm.addEventListener('input', onProjectFormInput);
      projectForm.addEventListener('change', onProjectFormInput);
    }
    const pid = $('#pId'); if (pid) pid.addEventListener('blur', onProjectIdBlur);
    $$('[data-preview-mode]').forEach((btn) => btn.addEventListener('click', () => {
      if (!state.editor.open) return;
      state.editor.previewMode = btn.getAttribute('data-preview-mode') === 'detail' ? 'detail' : 'card';
      $$('[data-preview-mode]').forEach((b) => b.classList.toggle('is-active', b === btn));
      renderProjectPreview();
    }));
    const uploadThumbBtn = $('#btnUploadThumb');
    const thumbInput = $('#thumbFileInput');
    if (uploadThumbBtn && thumbInput) {
      uploadThumbBtn.addEventListener('click', () => thumbInput.click());
      thumbInput.addEventListener('change', () => handleUploadInput(thumbInput, uploadThumbBtn, (files) => uploadThumbnailFile(files[0])));
    }
    const uploadMainBtn = $('#btnUploadMain');
    const mainInput = $('#mainFileInput');
    if (uploadMainBtn && mainInput) {
      uploadMainBtn.addEventListener('click', () => mainInput.click());
      mainInput.addEventListener('change', () => handleUploadInput(mainInput, uploadMainBtn, (files) => uploadMainImageFile(files[0])));
    }
    const addGalleryBtn = $('#btnAddGallery');
    const galleryInput = $('#galleryFileInput');
    if (addGalleryBtn && galleryInput) {
      addGalleryBtn.addEventListener('click', () => galleryInput.click());
      galleryInput.addEventListener('change', () => handleUploadInput(galleryInput, addGalleryBtn, (files) => uploadGalleryFiles(files)));
    }
    const useMainBtn = $('#btnUseMainInGallery'); if (useMainBtn) useMainBtn.addEventListener('click', useMainMediaInGallery);
    const galleryList = $('#galleryEditorList'); if (galleryList) galleryList.addEventListener('click', onGalleryListClick);

    // Skills
    const addCategoryBtn = $('#btnAddCategory'); if (addCategoryBtn) addCategoryBtn.addEventListener('click', () => openCategoryDialog());
    const skillsGrid = $('#skillsAdminGrid'); if (skillsGrid) skillsGrid.addEventListener('click', handleSkillsGridClick);
    const categoryForm = $('#categoryForm'); if (categoryForm) categoryForm.addEventListener('submit', onCategorySubmit);
    const skillForm = $('#skillForm'); if (skillForm) skillForm.addEventListener('submit', onSkillSubmit);
    const catIcon = $('#catIcon'); if (catIcon) catIcon.addEventListener('input', () => updateCategoryIconPreview(catIcon.value));

    // Analytics
    $$('.adm-range-btn').forEach((btn) => btn.addEventListener('click', () => {
      const value = btn.getAttribute('data-range');
      state.analytics.range = value === 'all' ? 'all' : Number(value);
      renderAnalytics();
    }));
    const analyticsLang = $('#analyticsLang');
    if (analyticsLang) analyticsLang.addEventListener('change', () => { state.analytics.lang = analyticsLang.value; renderAnalytics(); });
    const refreshAnalytics = $('#btnRefreshAnalytics'); if (refreshAnalytics) refreshAnalytics.addEventListener('click', () => loadAnalytics());
    const exportAnalyticsCsv = $('#btnExportAnalyticsCsv'); if (exportAnalyticsCsv) exportAnalyticsCsv.addEventListener('click', exportAnalyticsCsvFile);
    const analyticsContent = $('#analyticsContent');
    if (analyticsContent) analyticsContent.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-analytics-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-analytics-action');
      if (action === 'retry') loadAnalytics();
      else if (action === 'reset-filter') { state.analytics.range = 30; state.analytics.lang = 'all'; renderAnalytics(); }
    });

    // CV generator (local-only)
    initCvEvents();

    // Settings
    const githubForm = $('#githubForm');
    if (githubForm) githubForm.addEventListener('submit', (event) => { event.preventDefault(); saveGhConfigFromForm(true); });
    const saveGithub = $('#btnSaveGithub'); if (saveGithub) saveGithub.addEventListener('click', () => saveGhConfigFromForm(true));
    const testGithub = $('#btnTestGithub'); if (testGithub) testGithub.addEventListener('click', testGithubConnection);
    const clearToken = $('#btnClearToken'); if (clearToken) clearToken.addEventListener('click', clearSavedToken);
    const toggleGh = $('#toggleGhToken'); if (toggleGh) toggleGh.addEventListener('click', () => togglePasswordVisibility('ghToken', 'toggleGhToken'));
    const publishSettings = $('#btnPublishSettings'); if (publishSettings) publishSettings.addEventListener('click', openPublishDialog);
    const discardBtn = $('#btnDiscardChanges'); if (discardBtn) discardBtn.addEventListener('click', discardAllChanges);
    const reloadLocal = $('#btnReloadLocal'); if (reloadLocal) reloadLocal.addEventListener('click', reloadLocalDataWithConfirm);
    const loadRemote = $('#btnLoadRemote'); if (loadRemote) loadRemote.addEventListener('click', loadRemoteDataAction);
    const dlBackup = $('#btnDownloadBackup'); if (dlBackup) dlBackup.addEventListener('click', downloadBackupBundle);
    const dlProjects = $('#btnDownloadProjects'); if (dlProjects) dlProjects.addEventListener('click', downloadProjectsFile);
    const dlSkills = $('#btnDownloadSkills'); if (dlSkills) dlSkills.addEventListener('click', downloadSkillsFile);
    const importBtn = $('#btnImportBackup');
    const importInput = $('#importFileInput');
    if (importBtn && importInput) {
      importBtn.addEventListener('click', () => importInput.click());
      importInput.addEventListener('change', async () => {
        const file = importInput.files && importInput.files[0];
        if (!file) return;
        try { await handleImportFile(file); }
        finally { importInput.value = ''; }
      });
    }

    // Dialogs
    $$('[data-close-dialog]').forEach((btn) => btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-close-dialog');
      if (id === 'publishDialog' && state.publishBusy) return;
      closeDialog(document.getElementById(id));
    }));
    $$('dialog.adm-dialog').forEach((dlg) => {
      dlg.addEventListener('close', syncModalState);
      dlg.addEventListener('click', (event) => {
        if (event.target !== dlg) return;
        if (dlg.id === 'confirmDialog') { resolveConfirm(false); return; }
        if (dlg.id === 'publishDialog') { if (!state.publishBusy) closeDialog(dlg); return; }
        closeDialog(dlg);
      });
    });
    const confirmDlg = $('#confirmDialog');
    if (confirmDlg) {
      confirmDlg.addEventListener('cancel', (event) => { event.preventDefault(); resolveConfirm(false); });
      confirmDlg.addEventListener('close', () => {
        if (confirmDlg.open) return;
        if (state.confirmResolver) {
          const resolver = state.confirmResolver;
          state.confirmResolver = null;
          resolver(confirmDlg.returnValue === 'confirm');
        }
      });
    }
    const confirmOk = $('#confirmOkBtn'); if (confirmOk) confirmOk.addEventListener('click', () => resolveConfirm(true));
    const confirmCancel = $('#confirmCancelBtn'); if (confirmCancel) confirmCancel.addEventListener('click', () => resolveConfirm(false));
    const publishDlg = $('#publishDialog');
    if (publishDlg) publishDlg.addEventListener('cancel', (event) => { if (state.publishBusy) event.preventDefault(); });
    const publishCancel = $('#publishCancelBtn'); if (publishCancel) publishCancel.addEventListener('click', () => { if (!state.publishBusy) closeDialog(publishDlg); });
    const publishConfirm = $('#publishConfirmBtn'); if (publishConfirm) publishConfirm.addEventListener('click', executePublish);

    // Broken image safety net
    document.addEventListener('error', (event) => {
      const target = event.target;
      if (target && target.tagName === 'IMG') {
        target.classList.add('img-broken');
        target.style.visibility = 'hidden';
      }
    }, true);

    // Warn before leaving with unsaved changes
    window.addEventListener('beforeunload', (event) => {
      if (hasAnyChanges() || (state.editor.open && state.editor.isDirty)) {
        event.preventDefault();
        event.returnValue = '';
      }
    });
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */
  function init() {
    migrateLegacyStorage();
    loadGhConfig();
    populateGithubForm();
    bindEvents();
    initFirebase();
    state.bootTimer = window.setTimeout(() => {
      const boot = $('#bootScreen');
      if (boot && !boot.hidden) {
        showLoginScreen();
        showFirebaseWarning('Layanan autentikasi belum merespons. Periksa koneksi internet Anda lalu muat ulang halaman ini.', false);
      }
    }, 9000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
