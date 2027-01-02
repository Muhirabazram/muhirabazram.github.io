/* ==========================================================================
   Muhammad Irfan Abdul Aziz Ramdani — Portfolio front-end
   No dependencies. Data is loaded from /data/*.json and rendered client-side.
   ========================================================================== */
(function () {
  'use strict';

  const I18N = window.PortfolioI18n || {};
  const BASE_URL = 'https://muhirabazram.github.io/';
  const DATA_URL = 'data/portfolio-data.json';
  const SKILLS_URL = 'data/skills-data.json';
  const EMAIL = 'muhammadirfanaar@gmail.com';
  const PAGE_SIZE = 9;
  const CATEGORY_ORDER = ['design', '3ddesign', 'web', 'mobile', 'video', 'photo'];
  const FEATURED_ORDER = ['babakaran-sate', 'jobportal', 'kartini-poster', 'red-gaming-room', 'kemasdulu'];
  const HERO_COLLAGE_IDS = ['babakaran-sate', 'jobportal', 'kemasdulu'];
  // Only CamoHunt has a playable demo link shown as an extra button in the modal.
  const PROJECT_DEMO_URLS = Object.freeze({
    camohunt: 'https://muhirabazram.github.io/CamoHunt/'
  });
  const SKILL_ICONS = {
    'web-dev': 'code',
    'mobile-dev': 'phone',
    'design-art': 'palette',
    'media-video': 'film',
    'three-d-creative': 'cube',
  };

  const root = document.documentElement;
  // Animasi selalu aktif penuh saat halaman dibuka; tidak ada tombol on/off.
  const prefersReducedMotion = false;

  const state = {
    lang: root.dataset.lang === 'id' ? 'id' : 'en',
    theme: root.dataset.theme === 'light' ? 'light' : 'dark',
    projects: [],
    projectsLoaded: false,
    loadError: false,
    skills: [],
    skillsLoaded: false,
    skillsError: false,
    category: 'all',
    query: '',
    sort: 'newest',
    visible: PAGE_SIZE,
    gridRenderedOnce: false,
    activeSkill: 'all',
    skillsVisible: false,
    globe: {
      items: [],
      yaw: -0.35,
      pitch: 0.16,
      spin: 0.0026,
      inertia: 0,
      dragging: false,
      lastX: 0,
      lastY: 0,
      raf: 0,
      visible: true,
      canvas: null,
      ctx: null,
      dpr: 1,
      width: 0,
      height: 0,
      colors: null,
      theme: '',
      filterStart: 0,
      filterHold: 1700,
      scatterLayout: null,
      scatterKey: ''
    },
    heroStatsAnimated: false,
    modalProjectId: null,
    modalHistoryOwned: false,
    galleryIndex: 0,
    lightboxIndex: 0,
    formStatusType: null,
    mobileMenuOpen: false,
    roleIndex: 0,
    roleTimer: null,
    roleChangeTimer: null,
    roleToken: 0,
  };

  /* ---------- Small helpers ---------- */
  const $ = (selector, ctx) => (ctx || document).querySelector(selector);
  const $$ = (selector, ctx) => Array.from((ctx || document).querySelectorAll(selector));

  function getPath(obj, path) {
    if (!obj || !path) return undefined;
    return String(path).split('.').reduce((acc, part) => (acc == null ? undefined : acc[part]), obj);
  }

  function t(key, vars) {
    let value = getPath(I18N[state.lang], key);
    if (value === undefined || value === null) value = getPath(I18N.en, key);
    if (value === undefined || value === null) return key;
    if (typeof value !== 'string') return value;
    if (vars) {
      return value.replace(/\{(\w+)\}/g, (match, name) => (vars[name] !== undefined ? String(vars[name]) : match));
    }
    return value;
  }

  function escapeHTML(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function icon(name, extraClass) {
    return '<svg class="icon' + (extraClass ? ' ' + extraClass : '') + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function uniqueStrings(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const item of list) {
      const value = String(item == null ? '' : item).trim();
      if (!value) continue;
      const key = value.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(value);
    }
    return out;
  }

  function normalizeSearch(value) {
    return String(value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeDate(value) {
    const raw = String(value == null ? '' : value).trim();
    const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) return match[1] + '-' + match[2] + '-' + match[3];
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, '0');
      const d = String(parsed.getDate()).padStart(2, '0');
      return y + '-' + m + '-' + d;
    }
    return '';
  }

  function safeHttpUrl(value) {
    const raw = String(value == null ? '' : value).trim();
    return /^https?:\/\//i.test(raw) ? raw : '';
  }

  function safeAssetUrl(value) {
    const raw = String(value == null ? '' : value).trim();
    if (!raw) return '';
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
      return /^https?:/i.test(raw) ? raw : '';
    }
    return raw;
  }

  function isEmbedType(type) {
    return type === 'youtube' || type === 'drive' || type === 'instagram';
  }

  function formatDate(iso, withFallback) {
    if (!iso) return withFallback ? '—' : '';
    const date = new Date(iso + 'T00:00:00');
    if (Number.isNaN(date.getTime())) return iso;
    try {
      return new Intl.DateTimeFormat(state.lang === 'id' ? 'id-ID' : 'en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(date);
    } catch (err) {
      return iso;
    }
  }

  function localTitle(p) {
    if (!p) return '';
    return state.lang === 'id' ? (p.title_id || p.title_en) : (p.title_en || p.title_id);
  }

  function localDesc(p) {
    if (!p) return '';
    return state.lang === 'id' ? (p.desc_id || p.desc_en) : (p.desc_en || p.desc_id);
  }

  function localLongDesc(p) {
    if (!p) return '';
    return state.lang === 'id'
      ? (p.detailed_desc_id || p.detailed_desc_en || p.desc_id || p.desc_en || '')
      : (p.detailed_desc_en || p.detailed_desc_id || p.desc_en || p.desc_id || '');
  }

  function localSkillTitle(cat) {
    return state.lang === 'id' ? (cat.title_id || cat.title_en) : (cat.title_en || cat.title_id);
  }

  function skillIconName(cat) {
    return SKILL_ICONS[cat.id] || 'sparkles';
  }

  function getYouTubeId(url) {
    const raw = String(url || '').trim();
    if (!raw) return null;
    try {
      const parsed = new URL(raw, window.location.href);
      const host = parsed.hostname.replace(/^www\./, '');
      if (host === 'youtu.be') return parsed.pathname.split('/').filter(Boolean)[0] || null;
      if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
        if (parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/shorts/') || parsed.pathname.startsWith('/live/')) {
          return parsed.pathname.split('/').filter(Boolean)[1] || null;
        }
        return parsed.searchParams.get('v') || null;
      }
    } catch (err) { /* fall through to regex */ }
    const match = raw.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{6,})/);
    return match ? match[1] : null;
  }

  function getDriveId(url) {
    const raw = String(url || '').trim();
    if (!raw) return null;
    const match = raw.match(/\/d\/([A-Za-z0-9_-]{10,})/) || raw.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
    return match ? match[1] : null;
  }

  function getInstagramInfo(url) {
    const raw = String(url || '').trim();
    if (!raw) return null;
    try {
      const parsed = new URL(raw, window.location.href);
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && ['p', 'reel', 'tv'].includes(parts[0])) {
        return { type: parts[0], code: parts[1] };
      }
    } catch (err) { /* ignore */ }
    const match = raw.match(/instagram\.com\/(p|reel|tv)\/([A-Za-z0-9_-]+)/);
    return match ? { type: match[1], code: match[2] } : null;
  }

  /* ---------- Normalisation ---------- */
  function normalizeProject(raw, index) {
    if (!raw || typeof raw !== 'object') return null;
    const id = String(raw.id == null ? '' : raw.id).trim() || 'project-' + (index + 1);
    const titleEn = String(raw.title_en || raw.title || raw.title_id || '').trim() || 'Untitled project';
    const titleId = String(raw.title_id || raw.title || titleEn).trim();
    let categories = Array.isArray(raw.categories) ? raw.categories.map((c) => String(c).trim()).filter(Boolean) : [];
    categories = categories.filter((c, i) => categories.indexOf(c) === i);
    const knownCategories = categories.filter((c) => CATEGORY_ORDER.includes(c));
    if (knownCategories.length) categories = knownCategories;
    if (!categories.length) categories = ['design'];

    let mediaType = String(raw.media_type || 'image').trim().toLowerCase();
    if (mediaType === 'drive_video') mediaType = 'drive';
    const allowedTypes = ['image', 'video', 'youtube', 'drive', 'instagram'];
    if (!allowedTypes.includes(mediaType)) mediaType = 'image';

    const thumbnail = safeAssetUrl(raw.thumbnail || raw.media_url || '');
    let mediaUrl = safeAssetUrl(raw.media_url || raw.thumbnail || '');
    if (!mediaUrl && mediaType !== 'image') {
      // keep empty; modal shows graceful fallback
    }
    const galleryRaw = Array.isArray(raw.gallery) ? raw.gallery : (Array.isArray(raw.slider_images) ? raw.slider_images : []);
    const gallery = galleryRaw.map(safeAssetUrl).filter(Boolean);

    const projectUrl = safeHttpUrl(raw.project_url || '');
    const date = normalizeDate(raw.date);
    const tools = uniqueStrings(raw.tools);
    const tags = uniqueStrings(raw.tags);

    return {
      id,
      title_en: titleEn,
      title_id: titleId,
      desc_en: String(raw.desc_en || raw.desc || raw.desc_id || '').trim(),
      desc_id: String(raw.desc_id || raw.desc || raw.desc_en || '').trim(),
      detailed_desc_en: String(raw.detailed_desc_en || '').trim(),
      detailed_desc_id: String(raw.detailed_desc_id || '').trim(),
      categories,
      tools,
      tags,
      date,
      featured: Boolean(raw.featured),
      thumbnail,
      media_type: mediaType,
      media_url: mediaUrl,
      gallery,
      project_url: projectUrl,
    };
  }

  function normalizeSkillCategory(raw, index) {
    if (!raw || typeof raw !== 'object') return null;
    const id = String(raw.id == null ? '' : raw.id).trim() || 'skill-' + (index + 1);
    const items = Array.isArray(raw.items)
      ? raw.items.map((item) => {
          if (!item || typeof item !== 'object') return null;
          const name = String(item.name || '').trim();
          if (!name) return null;
          const levelNumber = Number(item.level);
          const level = Number.isFinite(levelNumber) ? clamp(Math.round(levelNumber), 0, 100) : 0;
          return { name, level };
        }).filter(Boolean)
      : [];
    return {
      id,
      title_en: String(raw.title_en || raw.title || raw.title_id || id).trim(),
      title_id: String(raw.title_id || raw.title || raw.title_en || id).trim(),
      icon: String(raw.icon || ''),
      items,
    };
  }

  /* ---------- UI: language & theme ---------- */
  function setMeta(id, attr, value) {
    const el = document.getElementById(id);
    if (el) el.setAttribute(attr, value);
  }

  function applyLanguage(lang, options) {
    const opts = options || {};
    if (!I18N[lang]) lang = 'en';
    state.lang = lang;
    root.setAttribute('lang', lang);
    root.setAttribute('data-lang', lang);

    const year = new Date().getFullYear();

    $$('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (key === 'footer.rights') {
        el.textContent = t(key, { year });
        return;
      }
      const value = getPath(I18N[lang], key);
      const fallback = getPath(I18N.en, key);
      const resolved = value !== undefined && value !== null ? value : fallback;
      if (typeof resolved === 'string' || typeof resolved === 'number') el.textContent = String(resolved);
    });

    $$('[data-i18n-aria]').forEach((el) => {
      const value = getPath(I18N[lang], el.dataset.i18nAria);
      if (typeof value === 'string') el.setAttribute('aria-label', value);
    });
    $$('[data-i18n-placeholder]').forEach((el) => {
      const value = getPath(I18N[lang], el.dataset.i18nPlaceholder);
      if (typeof value === 'string') el.setAttribute('placeholder', value);
    });
    $$('[data-i18n-alt]').forEach((el) => {
      const value = getPath(I18N[lang], el.dataset.i18nAlt);
      if (typeof value === 'string') el.setAttribute('alt', value);
    });
    $$('[data-i18n-title]').forEach((el) => {
      const value = getPath(I18N[lang], el.dataset.i18nTitle);
      if (typeof value === 'string') el.setAttribute('title', value);
    });

    // Meta tags
    const title = t('meta.title');
    const desc = t('meta.description');
    document.title = title;
    setMeta('metaDescription', 'content', desc);
    setMeta('ogTitle', 'content', title);
    setMeta('ogDescription', 'content', desc);
    setMeta('twitterTitle', 'content', title);
    setMeta('twitterDescription', 'content', desc);
    setMeta('ogLocale', 'content', lang === 'id' ? 'id_ID' : 'en_US');
    setMeta('ogLocaleAlt', 'content', lang === 'id' ? 'en_US' : 'id_ID');
    const canonical = BASE_URL + (lang === 'id' ? '?lang=id' : '');
    setMeta('ogUrl', 'content', canonical);
    setMeta('canonicalLink', 'href', canonical);

    // Language toggle state
    $$('[data-lang-btn]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.langBtn === lang ? 'true' : 'false');
    });

    // Update URL parameter without reloading (keep current file path and hash)
    if (opts.updateUrl !== false) {
      try {
        const url = new URL(window.location.href);
        if (lang === 'id') url.searchParams.set('lang', 'id');
        else url.searchParams.delete('lang');
        const query = url.searchParams.toString();
        const next = url.pathname + (query ? '?' + query : '') + url.hash;
        window.history.replaceState(window.history.state, '', next);
      } catch (err) { /* ignore */ }
    }

    if (opts.persist !== false) {
      try { localStorage.setItem('mira_lang', lang); } catch (err) { /* ignore */ }
    }

    updateThemeUI();

    // Re-render dynamic sections in the new language
    if (state.projectsLoaded || state.loadError) {
      renderCategoryChips();
      renderFeatured();
      renderPortfolio();
    }
    if (state.skillsLoaded || state.skillsError) {
      renderSkills();
      if (state.skillsVisible) animateSkillBars();
    }
    if (state.modalProjectId && els.projectModal && els.projectModal.open) {
      renderModalContent(state.modalProjectId, { preserveGallery: true });
      if (els.lightbox && els.lightbox.open) updateLightbox();
    }
    initRoleTicker();
    updateLightboxStaticLabels();
    if (state.formStatusType) setFormStatus(state.formStatusType);
    closeMobileMenu(false);
  }

  function setLanguage(lang) {
    if (lang !== 'en' && lang !== 'id') return;
    applyLanguage(lang, { persist: true, updateUrl: true });
  }

  function updateThemeUI() {
    if (!els.themeToggle) return;
    const label = state.theme === 'dark' ? t('a11y.themeToLight') : t('a11y.themeToDark');
    els.themeToggle.setAttribute('aria-label', label);
    els.themeToggle.setAttribute('title', label);
    const meta = document.getElementById('themeColorMeta');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#080b0a' : '#f4f2ea');
  }

  function setTheme(theme, persist) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    root.setAttribute('data-theme', state.theme);
    if (persist !== false) {
      try { localStorage.setItem('mira_theme', state.theme); } catch (err) { /* ignore */ }
    }
    updateThemeUI();
  }

  /* ---------- Role ticker ---------- */
  function initRoleTicker() {
    window.clearInterval(state.roleTimer);
    window.clearTimeout(state.roleChangeTimer);
    state.roleToken += 1;
    const token = state.roleToken;
    const el = document.getElementById('roleTicker');
    if (!el) return;
    const roles = getPath(I18N[state.lang], 'hero.roles');
    const list = Array.isArray(roles) && roles.length ? roles : ['Web Developer'];
    state.roleIndex = 0;
    el.textContent = list[0];
    el.classList.remove('is-switching');
    if (list.length < 2 || prefersReducedMotion) return;

    state.roleTimer = window.setInterval(() => {
      if (document.hidden || token !== state.roleToken) return;
      el.classList.add('is-switching');
      state.roleChangeTimer = window.setTimeout(() => {
        if (token !== state.roleToken) return;
        state.roleIndex = (state.roleIndex + 1) % list.length;
        el.textContent = list[state.roleIndex];
        el.classList.remove('is-switching');
      }, 280);
    }, 2600);
  }

  /* ---------- Elements cache ---------- */
  const els = {};

  function cacheElements() {
    els.header = document.getElementById('siteHeader');
    els.scrollBar = document.getElementById('scrollProgressBar');
    els.menuToggle = document.getElementById('menuToggle');
    els.mobileNav = document.getElementById('mobileNav');
    els.mobileBackdrop = document.getElementById('mobileBackdrop');
    els.themeToggle = document.getElementById('themeToggle');
    els.backToTop = document.getElementById('backToTop');
    els.toastRegion = document.getElementById('toastRegion');
    els.heroStage = document.getElementById('heroStage');
    els.heroImgA = document.getElementById('heroImgA');
    els.heroImgB = document.getElementById('heroImgB');
    els.heroImgC = document.getElementById('heroImgC');
    els.statProjects = document.getElementById('statProjects');
    els.statDisciplines = document.getElementById('statDisciplines');
    els.heroProjectCount = document.getElementById('heroProjectCount');
    els.featuredBento = document.getElementById('featuredBento');
    els.categoryChips = document.getElementById('categoryChips');
    els.searchInput = document.getElementById('projectSearch');
    els.searchClear = document.getElementById('searchClear');
    els.sortSelect = document.getElementById('sortSelect');
    els.resultCount = document.getElementById('resultCount');
    els.workGrid = document.getElementById('workGrid');
    els.gridState = document.getElementById('gridState');
    els.loadMoreBtn = document.getElementById('loadMoreBtn');
    els.loadMoreLabel = document.getElementById('loadMoreLabel');
    els.skillsTabs = document.getElementById('skillsTabs');
    els.skillsContent = document.getElementById('skillsContent');
    els.tabsShell = document.getElementById('skillsTabsShell');
    els.tabsPrev = document.getElementById('skillsTabsPrev');
    els.tabsNext = document.getElementById('skillsTabsNext');
    els.contactForm = document.getElementById('contactForm');
    els.formStatus = document.getElementById('formStatus');
    els.contactSubmit = document.getElementById('contactSubmit');
    els.contactSubmitLabel = els.contactSubmit ? els.contactSubmit.querySelector('.btn-label') : null;
    els.projectModal = document.getElementById('projectModal');
    els.projectModalContent = document.getElementById('projectModalContent');
    els.projectModalClose = document.getElementById('projectModalClose');
    els.lightbox = document.getElementById('lightbox');
    els.lightboxImg = document.getElementById('lightboxImg');
    els.lightboxCaption = document.getElementById('lightboxCaption');
    els.lightboxClose = document.getElementById('lightboxClose');
    els.lightboxPrev = document.getElementById('lightboxPrev');
    els.lightboxNext = document.getElementById('lightboxNext');
    els.copyEmailBtn = document.getElementById('copyEmailBtn');
  }

  /* ---------- Toast & clipboard ---------- */
  function showToast(message) {
    if (!els.toastRegion) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = icon('check-circle') + '<span>' + escapeHTML(message) + '</span>';
    els.toastRegion.appendChild(toast);
    window.requestAnimationFrame(() => toast.classList.add('is-visible'));
    window.setTimeout(() => {
      toast.classList.remove('is-visible');
      window.setTimeout(() => toast.remove(), 350);
    }, 2600);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) { /* fall through */ }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      area.setSelectionRange(0, area.value.length);
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (err) {
      return false;
    }
  }

  /* ---------- Reveal on scroll ---------- */
  let revealObserver = null;
  let revealFallbackFrame = 0;

  function revealNodesNearViewport() {
    revealFallbackFrame = 0;
    // Reveal once the top edge actually enters the viewport. This also catches
    // fast scroll jumps that can skip an IntersectionObserver threshold.
    const triggerLine = window.innerHeight * 0.995;
    $$('.reveal:not(.is-visible)').forEach((node) => {
      const rect = node.getBoundingClientRect();
      if (rect.top < triggerLine) node.classList.add('is-visible');
    });
  }

  function scheduleRevealFallback() {
    if (prefersReducedMotion) return;
    if (revealFallbackFrame) return;
    revealFallbackFrame = window.requestAnimationFrame(revealNodesNearViewport);
  }

  function initReveals() {
    if ('IntersectionObserver' in window && !prefersReducedMotion) {
      revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
      window.addEventListener('scroll', scheduleRevealFallback, { passive: true });
      window.addEventListener('resize', scheduleRevealFallback, { passive: true });
      window.setTimeout(scheduleRevealFallback, 350);
    } else {
      revealObserver = null;
    }
  }

  function observeReveals(container) {
    const scope = container || document;
    const nodes = $$('.reveal', scope);
    if (!revealObserver) {
      nodes.forEach((node) => node.classList.add('is-visible'));
      return;
    }
    nodes.forEach((node) => {
      if (node.classList.contains('is-visible') || node.dataset.revealBound === '1') return;
      node.dataset.revealBound = '1';
      revealObserver.observe(node);
    });
    scheduleRevealFallback();
  }

  function initPointerSpotlight() {
    if (!window.matchMedia || !window.matchMedia('(pointer: fine)').matches) return;
    const selector = '.work-card, .service-card, .contact-card, .skills-content';
    let frame = 0;
    let pending = null;

    document.addEventListener('pointermove', (event) => {
      if (prefersReducedMotion || !event.target || !event.target.closest) return;
      const card = event.target.closest(selector);
      if (!card) return;
      pending = { card, x: event.clientX, y: event.clientY };
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const item = pending;
        pending = null;
        if (!item) return;
        const rect = item.card.getBoundingClientRect();
        item.card.style.setProperty('--spot-x', `${item.x - rect.left}px`);
        item.card.style.setProperty('--spot-y', `${item.y - rect.top}px`);
        item.card.classList.add('is-spotlit');
      });
    }, { passive: true });

    document.addEventListener('pointerout', (event) => {
      if (!event.target || !event.target.closest) return;
      const card = event.target.closest(selector);
      if (card && (!event.relatedTarget || !card.contains(event.relatedTarget))) {
        card.classList.remove('is-spotlit');
      }
    }, { passive: true });
  }

  /* ---------- Header, mobile menu, scroll UI ---------- */
  function openMobileMenu() {
    if (!els.menuToggle || !els.mobileNav) return;
    state.mobileMenuOpen = true;
    els.menuToggle.setAttribute('aria-expanded', 'true');
    const label = t('a11y.closeMenu');
    els.menuToggle.setAttribute('aria-label', label);
    els.menuToggle.setAttribute('title', label);
    els.mobileNav.classList.add('is-open');
    els.mobileNav.setAttribute('aria-hidden', 'false');
    if (els.mobileBackdrop) els.mobileBackdrop.hidden = false;
    document.body.classList.add('menu-open');
  }

  function closeMobileMenu(returnFocus) {
    if (!state.mobileMenuOpen) return;
    state.mobileMenuOpen = false;
    if (els.menuToggle) {
      els.menuToggle.setAttribute('aria-expanded', 'false');
      const label = t('a11y.openMenu');
      els.menuToggle.setAttribute('aria-label', label);
      els.menuToggle.setAttribute('title', label);
    }
    if (els.mobileNav) {
      els.mobileNav.classList.remove('is-open');
      els.mobileNav.setAttribute('aria-hidden', 'true');
    }
    if (els.mobileBackdrop) els.mobileBackdrop.hidden = true;
    document.body.classList.remove('menu-open');
    if (returnFocus && els.menuToggle) els.menuToggle.focus({ preventScroll: true });
  }

  function initHeader() {
    if (els.themeToggle) {
      els.themeToggle.addEventListener('click', () => setTheme(state.theme === 'dark' ? 'light' : 'dark', true));
    }
    $$('[data-lang-btn]').forEach((btn) => {
      btn.addEventListener('click', () => setLanguage(btn.dataset.langBtn));
    });
    if (els.menuToggle) {
      els.menuToggle.addEventListener('click', () => {
        if (state.mobileMenuOpen) closeMobileMenu(true);
        else openMobileMenu();
      });
    }
    if (els.mobileBackdrop) {
      els.mobileBackdrop.addEventListener('click', () => closeMobileMenu(true));
    }
    if (els.mobileNav) {
      els.mobileNav.addEventListener('click', (event) => {
        if (event.target.closest('a')) closeMobileMenu(false);
      });
    }
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && state.mobileMenuOpen) closeMobileMenu(true);
    });
    window.addEventListener('resize', () => {
      if (state.mobileMenuOpen && window.innerWidth > 1080) closeMobileMenu(false);
    });
    if (els.backToTop) {
      els.backToTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      });
    }
    window.addEventListener('scroll', onScrollRequest, { passive: true });
    window.addEventListener('resize', onScrollRequest, { passive: true });
  }

  let scrollTicking = false;

  function onScrollRequest() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      scrollTicking = false;
      handleScroll();
    });
  }

  function handleScroll() {
    const y = window.scrollY || window.pageYOffset || 0;
    if (els.header) els.header.classList.toggle('is-scrolled', y > 14);
    if (els.backToTop) els.backToTop.classList.toggle('is-visible', y > 620);
    if (els.scrollBar) {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const progress = max > 0 ? clamp(y / max, 0, 1) : 0;
      els.scrollBar.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
    }
    updateActiveNav(y);
  }

  function updateActiveNav(y) {
    const navLinks = $$('.nav-link[data-nav]');
    if (!navLinks.length) return;
    const ids = ['home', 'about', 'work', 'portfolio', 'services', 'skills', 'contact'];
    const offset = y + (window.innerHeight * 0.28);
    let currentId = 'home';
    for (const id of ids) {
      const section = document.getElementById(id);
      if (!section) continue;
      if (section.offsetTop <= offset) currentId = id;
    }
    const navId = currentId === 'portfolio' ? 'work' : currentId;
    navLinks.forEach((link) => {
      const active = link.dataset.nav === navId;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function initHeroParallax() {
    if (!els.heroStage || prefersReducedMotion) return;
    const finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) return;
    els.heroStage.addEventListener('pointermove', (event) => {
      const rect = els.heroStage.getBoundingClientRect();
      const x = clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
      const y = clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
      els.heroStage.style.setProperty('--mx', x.toFixed(3));
      els.heroStage.style.setProperty('--my', y.toFixed(3));
    });
    els.heroStage.addEventListener('pointerleave', () => {
      els.heroStage.style.setProperty('--mx', '0');
      els.heroStage.style.setProperty('--my', '0');
    });
  }

  /* ---------- Data loading ---------- */
  async function fetchJson(url) {
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) throw new Error('Request failed with HTTP ' + response.status);
    return response.json();
  }

  async function loadProjects(options) {
    const opts = options || {};
    if (opts.initial) renderGridLoading();
    state.loadError = false;
    try {
      const data = await fetchJson(DATA_URL);
      if (!Array.isArray(data)) throw new Error('Project data is not an array');
      state.projects = data.map(normalizeProject).filter(Boolean);
      state.projectsLoaded = true;
      state.loadError = false;
      state.visible = PAGE_SIZE;
      updateHeroFromData();
      renderCategoryChips();
      renderFeatured();
      renderPortfolio();
      openProjectFromDeepLink();
    } catch (err) {
      console.error('[Portfolio] Unable to load projects:', err);
      state.projects = [];
      state.projectsLoaded = false;
      state.loadError = true;
      state.visible = PAGE_SIZE;
      renderCategoryChips();
      renderFeatured();
      renderPortfolio();
    }
  }

  async function loadSkills() {
    state.skillsError = false;
    try {
      const data = await fetchJson(SKILLS_URL);
      if (!Array.isArray(data)) throw new Error('Skills data is not an array');
      state.skills = data.map(normalizeSkillCategory).filter(Boolean);
      state.skillsLoaded = true;
      state.skillsError = false;
      if (state.activeSkill !== 'all' && !state.skills.some((cat) => cat.id === state.activeSkill)) {
        state.activeSkill = 'all';
      }
      buildGlobeItems();
      renderSkills();
    } catch (err) {
      console.error('[Portfolio] Unable to load skills:', err);
      state.skills = [];
      state.skillsLoaded = false;
      state.skillsError = true;
      renderSkills();
    }
  }

  /* ---------- Hero data ---------- */
  function animateNumber(element, target, duration) {
    if (!element) return;
    const to = Number(target) || 0;
    if (prefersReducedMotion || !('requestAnimationFrame' in window)) {
      element.textContent = String(to);
      return;
    }
    const start = performance.now();
    const length = Math.max(520, duration || 1150);
    function frame(now) {
      const progress = clamp((now - start) / length, 0, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = String(Math.round(to * eased));
      if (progress < 1) window.requestAnimationFrame(frame);
      else element.textContent = String(to);
    }
    window.requestAnimationFrame(frame);
  }

  function animateHeroStats() {
    if (state.heroStatsAnimated) return;
    state.heroStatsAnimated = true;
    const stats = [els.statProjects, els.statDisciplines].filter(Boolean);
    stats.forEach((element, index) => {
      const target = parseInt(element.textContent, 10) || 0;
      if (prefersReducedMotion) {
        element.textContent = String(target);
        return;
      }
      element.textContent = '0';
      window.setTimeout(() => animateNumber(element, target), 180 + index * 150);
    });
  }

  function sortByDateDesc(list) {
    return list.slice().sort((a, b) => {
      const dateCmp = String(b.date || '').localeCompare(String(a.date || ''));
      return dateCmp || a.id.localeCompare(b.id);
    });
  }

  function getFeaturedProjects() {
    const featured = state.projects.filter((p) => p.featured);
    const ordered = featured.slice().sort((a, b) => {
      const ai = FEATURED_ORDER.indexOf(a.id);
      const bi = FEATURED_ORDER.indexOf(b.id);
      if (ai !== -1 || bi !== -1) {
        return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
      }
      return String(b.date || '').localeCompare(String(a.date || ''));
    });
    if (ordered.length) return ordered;
    return sortByDateDesc(state.projects).slice(0, 5);
  }

  function updateHeroFromData() {
    const heroImages = [els.heroImgA, els.heroImgB, els.heroImgC];
    const fallback = getFeaturedProjects();
    heroImages.forEach((img, i) => {
      if (!img) return;
      const wantedId = HERO_COLLAGE_IDS[i];
      const project = state.projects.find((p) => p.id === wantedId) || fallback[i % fallback.length];
      if (project && project.thumbnail) {
        img.src = project.thumbnail;
        delete img.dataset.fallbackApplied;
        img.classList.remove('img-broken');
      }
    });
    if (els.statProjects) els.statProjects.textContent = String(state.projects.length);
    if (els.heroProjectCount) els.heroProjectCount.textContent = String(state.projects.length);
    if (els.statDisciplines) {
      const categories = new Set();
      state.projects.forEach((p) => p.categories.forEach((c) => categories.add(c)));
      els.statDisciplines.textContent = String(categories.size);
    }
    animateHeroStats();
  }

  /* ---------- Featured bento ---------- */
  function renderFeatured() {
    const container = els.featuredBento;
    if (!container) return;
    if (state.loadError) {
      container.innerHTML =
        '<div class="grid-state" style="grid-column: 1 / -1">' +
          '<span class="grid-state-icon">' + icon('sparkles') + '</span>' +
          '<h3>' + escapeHTML(t('portfolio.loadErrorTitle')) + '</h3>' +
          '<p>' + escapeHTML(t('portfolio.loadErrorDesc')) + '</p>' +
          '<button type="button" class="btn btn-primary btn-sm" data-action="retry">' + escapeHTML(t('portfolio.retry')) + '</button>' +
        '</div>';
      return;
    }
    const items = getFeaturedProjects();
    if (!items.length) {
      container.innerHTML =
        '<div class="grid-state" style="grid-column: 1 / -1">' +
          '<span class="grid-state-icon">' + icon('images') + '</span>' +
          '<h3>' + escapeHTML(t('portfolio.emptyTitle')) + '</h3>' +
          '<p>' + escapeHTML(t('portfolio.emptyDesc')) + '</p>' +
        '</div>';
      return;
    }
    container.innerHTML = items.map((p, index) => {
      const title = localTitle(p);
      const catLabel = p.categories.map((c) => t('categories.' + c)).join(' · ');
      const toolsLabel = p.tools.slice(0, 2).join(' · ') || catLabel;
      const dateLabel = formatDate(p.date);
      const mediaBadge = p.media_type !== 'image'
        ? '<span class="pill">' + icon('play') + escapeHTML(t('media.video')) + '</span>'
        : (p.gallery.length > 1
          ? '<span class="pill">' + icon('images') + escapeHTML(t('media.gallery', { count: p.gallery.length })) + '</span>'
          : '');
      return (
        '<article class="bento-card reveal" style="--reveal-delay: ' + (index * 70) + 'ms">' +
          '<img class="bento-img" src="' + escapeHTML(p.thumbnail) + '" alt="' + escapeHTML(title) + '" width="800" height="600" loading="lazy" decoding="async">' +
          '<div class="bento-shade"></div>' +
          '<div class="bento-top">' +
            '<div class="bento-badges">' +
              (p.featured ? '<span class="pill pill--accent">' + icon('sparkles') + escapeHTML(t('work.featuredBadge')) + '</span>' : '') +
              '<span class="pill">' + escapeHTML(catLabel) + '</span>' +
            '</div>' +
            mediaBadge +
          '</div>' +
          '<div class="bento-body">' +
            '<p class="bento-meta">' + escapeHTML([dateLabel, toolsLabel].filter(Boolean).join(' · ')) + '</p>' +
            '<h3 class="bento-title">' + escapeHTML(title) + '</h3>' +
            '<p class="bento-desc">' + escapeHTML(localDesc(p)) + '</p>' +
            '<span class="bento-cta">' + escapeHTML(t('portfolio.viewProject')) + icon('arrow-up-right') + '</span>' +
          '</div>' +
          '<button type="button" class="card-hit" data-project-id="' + escapeHTML(p.id) + '" aria-label="' + escapeHTML(t('portfolio.openProject') + ': ' + title) + '"></button>' +
        '</article>'
      );
    }).join('');
    observeReveals(container);
  }

  function initFeaturedEvents() {
    if (!els.featuredBento) return;
    els.featuredBento.addEventListener('click', (event) => {
      const retry = event.target.closest('[data-action="retry"]');
      if (retry) {
        loadProjects({ initial: true });
        return;
      }
      const hit = event.target.closest('.card-hit');
      if (hit && hit.dataset.projectId) openProject(hit.dataset.projectId);
    });
  }

  /* ---------- Portfolio filtering / rendering ---------- */
  function getCategoryCounts() {
    const counts = { all: state.projects.length };
    CATEGORY_ORDER.forEach((cat) => {
      counts[cat] = state.projects.filter((p) => p.categories.includes(cat)).length;
    });
    return counts;
  }

  function renderCategoryChips() {
    if (!els.categoryChips) return;
    const counts = getCategoryCounts();
    const cats = ['all'].concat(CATEGORY_ORDER.filter((cat) => {
      if (counts[cat] > 0) return true;
      return !state.projectsLoaded && !state.loadError && (cat === 'design');
    }));
    // When data failed to load, still show all known categories with 0 counts
    const categoriesToShow = (state.loadError && !state.projects.length)
      ? ['all'].concat(CATEGORY_ORDER)
      : cats;
    els.categoryChips.innerHTML = categoriesToShow.map((cat) => {
      const active = state.category === cat;
      return (
        '<button type="button" class="chip' + (active ? ' is-active' : '') + '" data-category="' + cat + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
          '<span>' + escapeHTML(t('categories.' + cat)) + '</span>' +
          '<span class="chip-count">' + (counts[cat] || 0) + '</span>' +
        '</button>'
      );
    }).join('');
  }

  function getFilteredProjects() {
    const q = normalizeSearch(state.query);
    const tokens = q ? q.split(' ').filter(Boolean) : [];
    let list = state.projects.filter((p) => {
      if (state.category !== 'all' && !p.categories.includes(state.category)) return false;
      if (!tokens.length) return true;
      const haystack = normalizeSearch([
        p.title_en,
        p.title_id,
        p.desc_en,
        p.desc_id,
        p.detailed_desc_en,
        p.detailed_desc_id,
        p.tools.join(' '),
        p.tags.join(' '),
        p.categories.map((c) => t('categories.' + c)).join(' '),
        t('categories.' + (p.categories[0] || 'design')),
        p.media_type,
        p.media_type === 'drive' ? 'video' : '',
        p.media_type === 'instagram' ? 'video reel' : '',
        p.date,
      ].join(' '));
      return tokens.every((token) => haystack.includes(token));
    });

    if (state.sort === 'oldest') {
      list.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || a.id.localeCompare(b.id));
    } else if (state.sort === 'title') {
      const collator = new Intl.Collator(state.lang === 'id' ? 'id' : 'en', { sensitivity: 'base' });
      list.sort((a, b) => collator.compare(localTitle(a), localTitle(b)));
    } else {
      list.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || a.id.localeCompare(b.id));
    }
    return list;
  }

  function getSkeletonMarkup(count) {
    const single = '<div class="work-skeleton" aria-hidden="true"><div class="skeleton skeleton-media"></div><div class="work-skeleton-body"><div class="skeleton skeleton-line skeleton-line--sm"></div><div class="skeleton skeleton-line skeleton-line--lg"></div><div class="skeleton skeleton-line skeleton-line--md"></div><div class="skeleton skeleton-chips"></div></div></div>';
    return new Array(count + 1).join(single);
  }

  function renderGridLoading() {
    if (!els.workGrid || !els.gridState) return;
    els.workGrid.hidden = false;
    els.workGrid.setAttribute('aria-busy', 'true');
    els.workGrid.innerHTML = getSkeletonMarkup(6);
    els.gridState.hidden = true;
    els.gridState.innerHTML = '';
    if (els.loadMoreBtn) els.loadMoreBtn.hidden = true;
    if (els.resultCount) els.resultCount.textContent = '';
  }

  function getMediaBadge(p) {
    if (p.media_type === 'image') {
      if (p.gallery.length > 1) {
        return '<span class="work-badge">' + icon('images') + escapeHTML(t('media.gallery', { count: p.gallery.length })) + '</span>';
      }
      return '';
    }
    const label = p.media_type === 'video' ? t('media.video') : t('media.video');
    return '<span class="work-badge">' + icon('play') + escapeHTML(label) + '</span>';
  }

  function renderWorkCard(p, animate, index) {
    const title = localTitle(p);
    const catLabel = p.categories.map((c) => t('categories.' + c)).join(' · ');
    const toolsMeta = p.tools.slice(0, 2).join(' · ');
    const dateLabel = formatDate(p.date);
    const tags = p.tags.slice(0, 3);
    const moreTags = p.tags.length - tags.length;
    const tagsMarkup = tags.map((tag) => '<span class="tag">' + escapeHTML(tag) + '</span>').join('') +
      (moreTags > 0 ? '<span class="tag tag--more">+' + moreTags + '</span>' : '');
    return (
      '<article class="work-card' + (animate ? ' reveal' : '') + '"' + (animate ? ' style="--reveal-delay: ' + Math.min(index, 5) * 55 + 'ms"' : '') + '>' +
        '<div class="work-media">' +
          '<img src="' + escapeHTML(p.thumbnail) + '" alt="' + escapeHTML(title + ' — ' + catLabel) + '" width="800" height="600" loading="lazy" decoding="async">' +
          '<div class="work-media-top">' +
            '<div class="work-top-left">' +
              (p.featured ? '<span class="work-badge work-badge--featured">' + icon('sparkles') + escapeHTML(t('portfolio.featured')) + '</span>' : '') +
              '<span class="work-badge">' + escapeHTML(catLabel) + '</span>' +
            '</div>' +
            getMediaBadge(p) +
          '</div>' +
        '</div>' +
        '<div class="work-body">' +
          '<p class="work-meta">' +
            '<span>' + icon('calendar') + escapeHTML(dateLabel) + '</span>' +
            (toolsMeta ? '<span class="meta-dot" aria-hidden="true"></span><span>' + escapeHTML(toolsMeta) + '</span>' : '') +
          '</p>' +
          '<h3 class="work-title">' + escapeHTML(title) + '</h3>' +
          '<p class="work-desc">' + escapeHTML(localDesc(p)) + '</p>' +
          (tagsMarkup ? '<div class="work-tags">' + tagsMarkup + '</div>' : '') +
          '<span class="work-link">' + escapeHTML(t('portfolio.viewProject')) + icon('arrow-up-right') + '</span>' +
        '</div>' +
        '<button type="button" class="card-hit" data-project-id="' + escapeHTML(p.id) + '" aria-label="' + escapeHTML(t('portfolio.openProject') + ': ' + title) + '"></button>' +
      '</article>'
    );
  }

  function showGridState(type) {
    if (!els.gridState || !els.workGrid) return;
    els.workGrid.hidden = true;
    els.workGrid.setAttribute('aria-busy', 'false');
    els.workGrid.innerHTML = '';
    els.gridState.hidden = false;
    if (type === 'error') {
      els.gridState.innerHTML =
        '<span class="grid-state-icon">' + icon('sparkles') + '</span>' +
        '<h3>' + escapeHTML(t('portfolio.loadErrorTitle')) + '</h3>' +
        '<p>' + escapeHTML(t('portfolio.loadErrorDesc')) + '</p>' +
        '<button type="button" class="btn btn-primary btn-sm" data-state-action="retry">' + escapeHTML(t('portfolio.retry')) + '</button>';
    } else {
      els.gridState.innerHTML =
        '<span class="grid-state-icon">' + icon('search') + '</span>' +
        '<h3>' + escapeHTML(t('portfolio.emptyTitle')) + '</h3>' +
        '<p>' + escapeHTML(t('portfolio.emptyDesc')) + '</p>' +
        '<button type="button" class="btn btn-primary btn-sm" data-state-action="reset">' + escapeHTML(t('portfolio.reset')) + '</button>';
    }
    if (els.loadMoreBtn) els.loadMoreBtn.hidden = true;
  }

  function renderPortfolio() {
    if (!els.workGrid || !els.gridState) return;

    if (els.searchClear) els.searchClear.hidden = !state.query;
    if (els.resultCount) {
      if (state.loadError) els.resultCount.textContent = '';
    }

    if (state.loadError) {
      showGridState('error');
      if (els.resultCount) els.resultCount.textContent = '';
      return;
    }

    if (!state.projectsLoaded) return;

    const filtered = getFilteredProjects();
    const total = filtered.length;
    const shown = Math.min(state.visible, total);
    const hasFilters = state.category !== 'all' || state.query.trim() !== '';

    if (total === 0) {
      showGridState('empty');
      if (els.resultCount) els.resultCount.textContent = t('portfolio.resultsFor', { total });
      return;
    }

    els.gridState.hidden = true;
    els.gridState.innerHTML = '';
    els.workGrid.hidden = false;
    els.workGrid.setAttribute('aria-busy', 'false');

    const animate = !state.gridRenderedOnce;
    const slice = filtered.slice(0, shown);
    els.workGrid.innerHTML = slice.map((p, i) => renderWorkCard(p, animate, i)).join('');
    state.gridRenderedOnce = true;
    if (animate) observeReveals(els.workGrid);

    if (els.resultCount) {
      els.resultCount.textContent = t('portfolio.showing', { shown, total });
    }

    if (els.loadMoreBtn) {
      const canCollapse = total > PAGE_SIZE && shown >= total;
      const canExpand = shown < total;
      if (canExpand || canCollapse) {
        els.loadMoreBtn.hidden = false;
        els.loadMoreBtn.classList.toggle('is-expanded', canCollapse);
        if (els.loadMoreLabel) {
          els.loadMoreLabel.textContent = canExpand
            ? t('portfolio.loadMore', { remaining: total - shown })
            : t('portfolio.showLess');
        }
        els.loadMoreBtn.setAttribute('aria-expanded', canExpand ? 'false' : 'true');
      } else {
        els.loadMoreBtn.hidden = true;
        els.loadMoreBtn.classList.remove('is-expanded');
      }
    }
  }

  function resetFilters() {
    window.clearTimeout(searchDebounce);
    state.category = 'all';
    state.query = '';
    state.sort = 'newest';
    state.visible = PAGE_SIZE;
    if (els.searchInput) els.searchInput.value = '';
    if (els.sortSelect) els.sortSelect.value = 'newest';
    if (els.searchClear) els.searchClear.hidden = true;
    renderCategoryChips();
    renderPortfolio();
  }

  let searchDebounce = null;

  function initPortfolioEvents() {
    if (els.categoryChips) {
      els.categoryChips.addEventListener('click', (event) => {
        const chip = event.target.closest('.chip');
        if (!chip) return;
        const category = chip.dataset.category || 'all';
        if (state.category === category) return;
        state.category = category;
        state.visible = PAGE_SIZE;
        renderCategoryChips();
        renderPortfolio();
      });
    }

    if (els.searchInput) {
      els.searchInput.addEventListener('input', () => {
        const hasValue = Boolean(els.searchInput.value);
        if (els.searchClear) els.searchClear.hidden = !hasValue;
        window.clearTimeout(searchDebounce);
        searchDebounce = window.setTimeout(() => {
          state.query = els.searchInput.value.trim();
          state.visible = PAGE_SIZE;
          if (els.searchClear) els.searchClear.hidden = !state.query;
          renderPortfolio();
        }, 160);
      });
      els.searchInput.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && els.searchInput.value) {
          window.clearTimeout(searchDebounce);
          els.searchInput.value = '';
          state.query = '';
          state.visible = PAGE_SIZE;
          if (els.searchClear) els.searchClear.hidden = true;
          renderPortfolio();
        }
      });
    }

    if (els.searchClear) {
      els.searchClear.addEventListener('click', () => {
        window.clearTimeout(searchDebounce);
        if (els.searchInput) {
          els.searchInput.value = '';
          els.searchInput.focus();
        }
        state.query = '';
        state.visible = PAGE_SIZE;
        els.searchClear.hidden = true;
        renderPortfolio();
      });
    }

    if (els.sortSelect) {
      els.sortSelect.addEventListener('change', () => {
        state.sort = els.sortSelect.value || 'newest';
        state.visible = PAGE_SIZE;
        renderPortfolio();
      });
    }

    if (els.workGrid) {
      els.workGrid.addEventListener('click', (event) => {
        const hit = event.target.closest('.card-hit');
        if (hit && hit.dataset.projectId) openProject(hit.dataset.projectId);
      });
    }

    if (els.gridState) {
      els.gridState.addEventListener('click', (event) => {
        const btn = event.target.closest('[data-state-action]');
        if (!btn) return;
        if (btn.dataset.stateAction === 'reset') resetFilters();
        else if (btn.dataset.stateAction === 'retry') loadProjects({ initial: true });
      });
    }

    if (els.loadMoreBtn) {
      els.loadMoreBtn.addEventListener('click', () => {
        const filtered = getFilteredProjects();
        const total = filtered.length;
        if (state.visible < total) {
          state.visible += PAGE_SIZE;
        } else {
          state.visible = PAGE_SIZE;
          const portfolioSection = document.getElementById('portfolio');
          if (portfolioSection) {
            window.scrollTo({
              top: Math.max(0, portfolioSection.offsetTop - 80),
              behavior: prefersReducedMotion ? 'auto' : 'smooth',
            });
          }
        }
        renderPortfolio();
      });
    }
  }

  const GLOBE_LATITUDES = [-0.78, -0.4, 0, 0.4, 0.78];

  function seededRand(seed) {
    let t = (seed + 0x6d2b79f5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function buildGlobeItems() {
    const flat = [];
    state.skills.forEach((cat) => {
      cat.items.forEach((entry) => flat.push({ name: entry.name, catId: cat.id, catTitle: localSkillTitle(cat) }));
    });
    const total = flat.length || 1;
    // Fibonacci sphere gives even coverage; a seeded shuffle assigns positions
    // randomly while staying identical across reloads (no category banding).
    const points = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < total; i++) {
      const y = 1 - (i / Math.max(1, total - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      points.push({ x: Math.cos(theta) * r, y, z: Math.sin(theta) * r });
    }
    for (let i = points.length - 1; i > 0; i--) {
      const j = Math.floor(seededRand(20260102 + i * 37) * (i + 1));
      const tmp = points[i]; points[i] = points[j]; points[j] = tmp;
    }
    const items = flat.map((entry, i) => {
      const base = points[i] || { x: 0, y: 0, z: 1 };
      return {
        name: entry.name,
        catId: entry.catId,
        catTitle: entry.catTitle,
        base: { x: base.x, y: base.y, z: base.z },
        cur: { x: base.x, y: base.y, z: base.z },
        scatterAngle: seededRand(7001 + i * 53) * Math.PI * 2,
        scatterRadius: Math.sqrt(0.08 + seededRand(9001 + i * 71) * 0.92),
        order: i,
        total
      };
    });
    state.globe.items = items;
    state.globe.theme = '';
    state.globe.scatterKey = '';
  }

  function globeColors() {
    const g = state.globe;
    if (g.colors && g.theme === state.theme) return g.colors;
    const cs = window.getComputedStyle(root);
    const get = (name) => cs.getPropertyValue(name).trim();
    g.colors = {
      accent: get('--accent') || '#c8ff4d',
      accentInk: get('--accent-ink') || '#0b1006',
      surface: get('--surface') || '#111714',
      surface2: get('--surface-2') || '#161e1a',
      textStrong: get('--text-strong') || '#f3f5ef',
      textMuted: get('--text-muted') || '#98a49c',
      border: get('--border-strong') || 'rgba(255,255,255,0.16)'
    };
    g.theme = state.theme;
    return g.colors;
  }

  function rotateGlobePoint(p, yaw, pitch) {
    const x1 = p.x * Math.cos(yaw) + p.z * Math.sin(yaw);
    const z1 = -p.x * Math.sin(yaw) + p.z * Math.cos(yaw);
    const y2 = p.y * Math.cos(pitch) - z1 * Math.sin(pitch);
    const z2 = p.y * Math.sin(pitch) + z1 * Math.cos(pitch);
    return { x: x1, y: y2, z: z2 };
  }

  function layoutGlobeScatter(items, ctx, R, compact) {
    const count = items.length || 1;
    const fontPx = compact
      ? (count > 10 ? 10.5 : count > 7 ? 11.5 : 12.5)
      : (count > 10 ? 12.5 : count > 7 ? 14 : 15.5);
    const padX = compact ? 9 : 12;
    const padY = compact ? 6 : 8;
    const persp = 3.3 / (3.3 - 0.78);
    ctx.font = `700 ${fontPx}px "Space Grotesk", "Plus Jakarta Sans", system-ui, sans-serif`;
    const boxes = items.map((item) => {
      const rad = item.scatterRadius * R * (compact ? 0.56 : 0.66);
      return {
        item,
        w: ctx.measureText(item.name).width + padX * 2,
        h: fontPx + padY * 2,
        x: Math.cos(item.scatterAngle) * rad,
        y: Math.sin(item.scatterAngle) * rad
      };
    });
    const maxDist = R * (compact ? 0.68 : 0.74);
    for (let iter = 0; iter < 90; iter++) {
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i];
          const b = boxes[j];
          const dx = b.x - a.x || 0.01;
          const dy = b.y - a.y || 0.01;
          const ox = (a.w + b.w) / 2 + 7 - Math.abs(dx);
          const oy = (a.h + b.h) / 2 + 6 - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            if (ox < oy) {
              const push = (ox / 2 + 1) * (dx >= 0 ? 1 : -1);
              a.x -= push; b.x += push;
            } else {
              const push = (oy / 2 + 1) * (dy >= 0 ? 1 : -1);
              a.y -= push; b.y += push;
            }
          }
        }
      }
      boxes.forEach((b) => {
        b.x *= 0.996;
        b.y *= 0.996;
        const d = Math.hypot(b.x, b.y);
        if (d > maxDist) { b.x = (b.x / d) * maxDist; b.y = (b.y / d) * maxDist; }
      });
    }
    const map = new Map();
    boxes.forEach((b) => {
      const rr = Math.min(0.82, Math.hypot(b.x, b.y) / R);
      map.set(b.item, {
        x: b.x / (R * persp),
        y: b.y / (R * persp),
        z: Math.sqrt(1 - rr * rr)
      });
    });
    return { map, fontPx, padX, padY };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawGlobeGuides(ctx, cx, cy, R, F, yaw, pitch, colors, filtered) {
    ctx.save();
    const grad = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.25);
    grad.addColorStop(0, 'rgba(200,255,77,0.075)');
    grad.addColorStop(0.55, 'rgba(64,196,160,0.035)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1;
    ctx.globalAlpha = filtered ? 0.45 : 0.6;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.02, 0, Math.PI * 2);
    ctx.stroke();

    // Curved latitude bands — the spherical "text sphere" structure.
    GLOBE_LATITUDES.forEach((lat) => {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= 72; i++) {
        const lon = (i / 72) * Math.PI * 2;
        const p = rotateGlobePoint({
          x: Math.cos(lat) * Math.sin(lon),
          y: Math.sin(lat),
          z: Math.cos(lat) * Math.cos(lon)
        }, yaw, pitch);
        const s = F / (F - p.z * R);
        const sx = cx + p.x * R * s;
        const sy = cy + p.y * R * s;
        if (!started) { ctx.moveTo(sx, sy); started = true; }
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    });

    // Two meridian arcs for depth.
    [0, Math.PI / 2].forEach((lon) => {
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const lat = -Math.PI / 2 + (i / 48) * Math.PI;
        const p = rotateGlobePoint({
          x: Math.cos(lat) * Math.sin(lon),
          y: Math.sin(lat),
          z: Math.cos(lat) * Math.cos(lon)
        }, yaw, pitch);
        const s = F / (F - p.z * R);
        const sx = cx + p.x * R * s;
        const sy = cy + p.y * R * s;
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawSkillsGlobe() {
    const g = state.globe;
    const canvas = g.canvas;
    if (!canvas || !g.ctx) return;
    const ctx = g.ctx;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (g.width !== w || g.height !== h || g.dpr !== dpr) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      g.width = w; g.height = h; g.dpr = dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const colors = globeColors();
    const cx = w / 2;
    const cy = h / 2;
    const R = Math.min(w * 0.42, h * 0.44);
    const F = R * 3.3;
    const filtered = state.activeSkill !== 'all';
    const compact = w < 520;
    const gathering = filtered && (performance.now() - g.filterStart < g.filterHold);

    if (!g.dragging) {
      g.yaw += g.spin + g.inertia;
      g.inertia *= 0.93;
      if (Math.abs(g.inertia) < 0.00005) g.inertia = 0;
    }

    drawGlobeGuides(ctx, cx, cy, R, F, g.yaw, g.pitch, colors, filtered);

    const visible = g.items.filter((item) => !filtered || item.catId === state.activeSkill);
    const layoutKey = filtered ? `${state.activeSkill}|${w}|${compact}` : '';
    if (filtered && g.scatterKey !== layoutKey) {
      g.scatterLayout = layoutGlobeScatter(visible, ctx, R, compact);
      g.scatterKey = layoutKey;
    }
    const drawList = [];

    visible.forEach((item) => {
      const frontPos = gathering && g.scatterLayout ? g.scatterLayout.map.get(item) : null;
      const target = frontPos
        ? frontPos
        : rotateGlobePoint(item.base, g.yaw, g.pitch);
      if (!gathering && target.z < -0.05) return;
      const ease = gathering ? 0.13 : 0.3;
      item.cur.x += (target.x - item.cur.x) * ease;
      item.cur.y += (target.y - item.cur.y) * ease;
      item.cur.z += (target.z - item.cur.z) * ease;

      const p = item.cur;
      const s = F / (F - p.z * R);
      if (s <= 0.15) return;
      drawList.push({
        item,
        sx: cx + p.x * R * s,
        sy: cy + p.y * R * s,
        z: p.z,
        s
      });
    });

    drawList.sort((a, b) => a.z - b.z);

    const baseFont = compact ? 11.5 : 13.5;
    drawList.forEach((entry) => {
      const depth = clamp((entry.z + 1) / 2, 0, 1);
      const size = filtered
        ? Math.round((g.scatterLayout ? g.scatterLayout.fontPx : 14.5) * (0.88 + clamp(entry.s, 0.7, 1.5) * 0.14))
        : Math.round(baseFont * (0.82 + clamp(entry.s, 0.7, 1.5) * 0.3));
      const weight = filtered ? '700' : '600';
      ctx.font = `${weight} ${size}px "Space Grotesk", "Plus Jakarta Sans", system-ui, sans-serif`;
      const padX = filtered ? (gathering && g.scatterLayout ? g.scatterLayout.padX : 10) : 9;
      const padY = filtered ? (gathering && g.scatterLayout ? g.scatterLayout.padY : 7) : 5;
      const textW = ctx.measureText(entry.item.name).width;
      const boxW = textW + padX * 2;
      const boxH = size + padY * 2;
      const x = entry.sx - boxW / 2;
      const y = entry.sy - boxH / 2;

      ctx.save();
      ctx.globalAlpha = gathering ? 1 : 0.28 + clamp((entry.z + 0.05) / 1.05, 0, 1) * 0.72;

      if (filtered) {
        ctx.shadowColor = 'rgba(200,255,77,0.38)';
        ctx.shadowBlur = 8 + depth * 6;
        ctx.fillStyle = colors.accent;
        roundRectPath(ctx, x, y, boxW, boxH, boxH / 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = colors.accentInk;
      } else {
        ctx.fillStyle = colors.surface;
        roundRectPath(ctx, x, y, boxW, boxH, boxH / 2);
        ctx.fill();
        ctx.strokeStyle = depth > 0.62 ? colors.border : 'rgba(140,155,145,0.12)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = depth > 0.55 ? colors.textStrong : colors.textMuted;
      }

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillText(entry.item.name, entry.sx, entry.sy + 0.5);
      ctx.restore();
    });
  }

  function startSkillsGlobe() {
    const g = state.globe;
    if (g.raf || !g.visible || !g.canvas) return;
    const frame = () => {
      drawSkillsGlobe();
      g.raf = window.requestAnimationFrame(frame);
    };
    g.raf = window.requestAnimationFrame(frame);
  }

  function stopSkillsGlobe() {
    const g = state.globe;
    if (g.raf) {
      window.cancelAnimationFrame(g.raf);
      g.raf = 0;
    }
  }

  function initSkillsGlobe() {
    const g = state.globe;
    if (g.canvas) return;
    const canvas = document.getElementById('skillsGlobeCanvas');
    if (!canvas) return;
    g.canvas = canvas;
    g.ctx = canvas.getContext('2d');
    g.colors = null;

    const setAngles = (event) => {
      const dx = event.clientX - g.lastX;
      const dy = event.clientY - g.lastY;
      g.lastX = event.clientX;
      g.lastY = event.clientY;
      g.yaw += dx * 0.008;
      g.pitch = clamp(g.pitch + dy * 0.004, -0.65, 0.65);
      g.inertia = clamp(dx * 0.00035, -0.025, 0.025);
    };

    canvas.addEventListener('pointerdown', (event) => {
      g.dragging = true;
      g.lastX = event.clientX;
      g.lastY = event.clientY;
      g.inertia = 0;
      canvas.classList.add('is-dragging');
      try { canvas.setPointerCapture(event.pointerId); } catch { /* ignore */ }
    });
    canvas.addEventListener('pointermove', (event) => { if (g.dragging) setAngles(event); });
    const endDrag = () => { g.dragging = false; canvas.classList.remove('is-dragging'); };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('lostpointercapture', endDrag);

    g.visible = true;
    startSkillsGlobe();
  }

  function renderSkills() {
    if (!els.skillsTabs || !els.skillsContent) return;

    if (state.skillsError) {
      stopSkillsGlobe();
      els.skillsTabs.innerHTML = '';
      els.skillsContent.removeAttribute('aria-labelledby');
      els.skillsContent.innerHTML =
        '<div class="grid-state" style="border:0; padding:24px 8px; background:transparent">' +
          '<span class="grid-state-icon">' + icon('sparkles') + '</span>' +
          '<h3>' + escapeHTML(t('portfolio.loadErrorTitle')) + '</h3>' +
          '<p>' + escapeHTML(t('portfolio.loadErrorDesc')) + '</p>' +
          '<button type="button" class="btn btn-primary btn-sm" data-action="retry-skills">' + escapeHTML(t('portfolio.retry')) + '</button>' +
        '</div>';
      return;
    }

    if (!state.skillsLoaded || !state.skills.length) return;
    if (state.activeSkill !== 'all' && !state.skills.some((cat) => cat.id === state.activeSkill)) {
      state.activeSkill = 'all';
    }

    const totalItems = state.skills.reduce((sum, cat) => sum + cat.items.length, 0);
    const allSelected = state.activeSkill === 'all';
    const active = state.skills.find((cat) => cat.id === state.activeSkill) || null;
    const activeIndex = active ? String(state.skills.indexOf(active) + 1).padStart(2, '0') : '00';
    const visibleNames = active
      ? active.items.map((item) => item.name)
      : state.skills.flatMap((cat) => cat.items.map((item) => item.name));

    const allTab =
      '<button type="button" class="skills-tab" role="tab" id="skill-tab-all" aria-selected="' + (allSelected ? 'true' : 'false') + '" aria-controls="skillsContent" tabindex="' + (allSelected ? '0' : '-1') + '" data-skill-id="all">' +
        icon('sparkles') +
        '<span>' + escapeHTML(t('skills.all')) + '</span>' +
        '<span class="skills-tab-count" aria-hidden="true">' + totalItems + '</span>' +
      '</button>';

    els.skillsTabs.innerHTML = allTab + state.skills.map((cat) => {
      const selected = cat.id === state.activeSkill;
      return (
        '<button type="button" class="skills-tab" role="tab" id="skill-tab-' + escapeHTML(cat.id) + '" aria-selected="' + (selected ? 'true' : 'false') + '" aria-controls="skillsContent" tabindex="' + (selected ? '0' : '-1') + '" data-skill-id="' + escapeHTML(cat.id) + '">' +
          icon(skillIconName(cat)) +
          '<span>' + escapeHTML(localSkillTitle(cat)) + '</span>' +
          '<span class="skills-tab-count" aria-hidden="true">' + cat.items.length + '</span>' +
        '</button>'
      );
    }).join('');

    stopSkillsGlobe();
    state.globe.canvas = null;
    state.globe.ctx = null;
    state.globe.width = 0;
    state.globe.height = 0;
    state.globe.dpr = 0;
    state.globe.layoutKey = '';

    const title = active ? localSkillTitle(active) : t('skills.all');
    const count = active ? active.items.length : totalItems;
    els.skillsContent.setAttribute('aria-labelledby', 'skill-tab-' + state.activeSkill);
    els.skillsContent.innerHTML =
      '<div class="skills-panel-head">' +
        '<span class="skills-panel-icon">' + icon(active ? skillIconName(active) : 'sparkles') + '</span>' +
        '<div class="skills-panel-heading">' +
          '<h3 class="skills-panel-title">' + escapeHTML(title) + '</h3>' +
          '<p class="skills-panel-sub">' + escapeHTML(t('skills.visibleCount', { count })) + '</p>' +
        '</div>' +
        '<span class="skills-panel-index" aria-hidden="true">' + activeIndex + '</span>' +
      '</div>' +
      '<div class="skills-globe-wrap">' +
        '<canvas id="skillsGlobeCanvas" class="skills-globe-canvas" role="img" aria-label="' + escapeHTML(t('skills.globeLabel')) + '"></canvas>' +
        '<p class="skills-globe-caption">' + icon('arrow-right') + '<span>' + escapeHTML(t('skills.globeHint')) + '</span></p>' +
        '<ul class="sr-only" aria-label="' + escapeHTML(title) + '">' +
          visibleNames.map((name) => '<li>' + escapeHTML(name) + '</li>').join('') +
        '</ul>' +
      '</div>';

    initSkillsGlobe();
    startSkillsGlobe();
    updateTabsArrows();
  }

  function animateSkillBars() {
    // Globe animation is managed by its own requestAnimationFrame loop.
  }

  function initSkillsEvents() {
    if (els.skillsTabs) {
      els.skillsTabs.addEventListener('click', (event) => {
        const tab = event.target.closest('.skills-tab');
        if (!tab || !tab.dataset.skillId) return;
        if (itemIsActiveTab(tab)) return;
        setSkillFilter(tab.dataset.skillId);
      });
      els.skillsTabs.addEventListener('keydown', (event) => {
        const tab = event.target.closest('.skills-tab');
        if (!tab) return;
        const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        const tabs = $$('.skills-tab', els.skillsTabs);
        const currentIndex = tabs.indexOf(tab);
        if (currentIndex < 0 || !tabs.length) return;
        let nextIndex = currentIndex;
        if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
        else if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;
        setSkillFilter(tabs[nextIndex].dataset.skillId);
      });
    }
    if (els.skillsContent) {
      els.skillsContent.addEventListener('click', (event) => {
        if (event.target.closest('[data-action="retry-skills"]')) loadSkills();
      });
    }
    initTabsArrows();
  }

  function setSkillFilter(id) {
    state.activeSkill = id;
    state.globe.filterStart = performance.now();
    state.globe.scatterKey = '';
    renderSkills();
    if (state.skillsVisible) animateSkillBars();
    focusActiveSkillTab();
    updateTabsArrows();
  }

  function itemIsActiveTab(tab) {
    return tab.dataset.skillId === state.activeSkill;
  }

  function updateTabsArrows() {
    const tabs = els.skillsTabs;
    const shell = els.tabsShell;
    const prev = els.tabsPrev;
    const next = els.tabsNext;
    if (!tabs || !shell || !prev || !next) return;
    const maxScroll = tabs.scrollWidth - tabs.clientWidth;
    const show = maxScroll > 4;
    const atStart = tabs.scrollLeft <= 4;
    const atEnd = tabs.scrollLeft >= maxScroll - 4;
    prev.hidden = !show || atStart;
    next.hidden = !show || atEnd;
    shell.classList.toggle('has-scroll', show);
    shell.classList.toggle('at-start', atStart);
    shell.classList.toggle('at-end', atEnd);
  }

  function initTabsArrows() {
    const tabs = els.skillsTabs;
    const prev = els.tabsPrev;
    const next = els.tabsNext;
    if (!tabs || !prev || !next) return;
    const step = () => Math.max(180, Math.round(tabs.clientWidth * 0.62));
    prev.addEventListener('click', () => tabs.scrollBy({ left: -step(), behavior: 'smooth' }));
    next.addEventListener('click', () => tabs.scrollBy({ left: step(), behavior: 'smooth' }));
    tabs.addEventListener('scroll', updateTabsArrows, { passive: true });
    window.addEventListener('resize', updateTabsArrows);
    updateTabsArrows();
  }

  function focusActiveSkillTab() {
    if (!els.skillsTabs) return;
    const active = $$('.skills-tab', els.skillsTabs).find((tab) => tab.dataset.skillId === state.activeSkill);
    if (active) active.focus({ preventScroll: true });
  }

  function initSkillsObserver() {
    const panel = $('.skills-panel');
    if (!panel) return;
    if (!('IntersectionObserver' in window) || prefersReducedMotion) {
      state.skillsVisible = true;
      animateSkillBars();
      return;
    }
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          state.skillsVisible = true;
          animateSkillBars();
          obs.disconnect();
        }
      });
    }, { threshold: 0.18 });
    observer.observe(panel);
  }

  /* ---------- Contact form ---------- */
  function setFormStatus(type) {
    state.formStatusType = type || null;
    if (!els.formStatus) return;
    if (!type) {
      els.formStatus.className = 'form-status';
      els.formStatus.textContent = '';
      return;
    }
    els.formStatus.className = 'form-status is-' + type;
    els.formStatus.textContent = t('contact.' + type);
  }

  function initContact() {
    if (!els.contactForm) return;
    els.contactForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!els.contactForm.checkValidity()) {
        els.contactForm.reportValidity();
        return;
      }
      const honeypot = els.contactForm.elements.botcheck;
      if (honeypot && honeypot.checked) return;

      els.contactSubmit.classList.add('is-loading');
      els.contactSubmit.disabled = true;
      if (els.contactSubmitLabel) els.contactSubmitLabel.textContent = t('contact.sending');
      setFormStatus(null);

      try {
        const formData = new FormData(els.contactForm);
        const response = await fetch(els.contactForm.action, {
          method: 'POST',
          body: formData,
          headers: { Accept: 'application/json' },
        });
        let data = null;
        try { data = await response.json(); } catch (err) { /* ignore non-json */ }
        if (!response.ok || (data && data.success === false)) throw new Error('Web3Forms submission failed');
        setFormStatus('success');
        els.contactForm.reset();
      } catch (err) {
        console.error('[Portfolio] Contact form error:', err);
        setFormStatus('error');
      } finally {
        els.contactSubmit.classList.remove('is-loading');
        els.contactSubmit.disabled = false;
        if (els.contactSubmitLabel) els.contactSubmitLabel.textContent = t('contact.submit');
      }
    });
  }

  function initCopyEmail() {
    if (!els.copyEmailBtn) return;
    els.copyEmailBtn.addEventListener('click', async () => {
      const ok = await copyText(EMAIL);
      if (!ok) return;
      showToast(t('toast.emailCopied'));
      els.copyEmailBtn.classList.add('is-copied');
      window.setTimeout(() => els.copyEmailBtn.classList.remove('is-copied'), 1800);
    });
  }

  /* ---------- Project modal ---------- */
  function findProject(id) {
    return state.projects.find((p) => p.id === id) || null;
  }

  function getProjectIdFromHash() {
    const match = (window.location.hash || '').match(/^#project\/(.+)$/);
    if (!match) return null;
    try {
      return decodeURIComponent(match[1]);
    } catch (err) {
      return match[1];
    }
  }

  function setRootModalClass() {
    const anyOpen = Boolean((els.projectModal && els.projectModal.open) || (els.lightbox && els.lightbox.open));
    root.classList.toggle('modal-open', anyOpen);
  }

  function getModalImages(p) {
    if (!p || p.media_type !== 'image') return [];
    const list = p.gallery.length ? p.gallery.slice() : [p.media_url || p.thumbnail].filter(Boolean);
    return list;
  }

  function openProject(id, options) {
    const opts = options || {};
    const project = findProject(id);
    if (!project) return;
    const alreadyOpenSame = els.projectModal.open && state.modalProjectId === id;

    if (!alreadyOpenSame) {
      state.modalProjectId = id;
      state.galleryIndex = 0;
      closeLightboxInternal();
      renderModalContent(id);
      if (!els.projectModal.open) els.projectModal.showModal();
    }
    setRootModalClass();

    if (opts.historyMode === 'push') {
      const hash = '#project/' + encodeURIComponent(id);
      if (window.location.hash !== hash || !(window.history.state && window.history.state.modal)) {
        window.history.pushState({ modal: true, project: id }, '', hash);
      }
      state.modalHistoryOwned = true;
    } else if (opts.historyMode === 'none') {
      state.modalHistoryOwned = Boolean(opts.historyOwned);
    }
    closeMobileMenu(false);
    document.body.classList.add('modal-open');
  }

  function renderModalContent(id, options) {
    const opts = options || {};
    const p = findProject(id);
    if (!p || !els.projectModalContent) return;
    const previousScrollTop = els.projectModalContent.scrollTop;
    if (!opts.preserveGallery) state.galleryIndex = 0;

    const title = localTitle(p);
    const desc = localDesc(p);
    const longDesc = localLongDesc(p);
    const dateLabel = formatDate(p.date, true);
    const catLabels = p.categories.map((c) => t('categories.' + c));
    const neighbors = getModalNeighbors(id);

    const paragraphs = String(longDesc || desc || '')
      .split(/\n+/)
      .map((part) => part.trim())
      .filter(Boolean);
    const longDescMarkup = paragraphs.length
      ? paragraphs.map((part) => '<p>' + escapeHTML(part) + '</p>').join('')
      : '<p>' + escapeHTML(desc) + '</p>';

    const toolsMarkup = p.tools.length
      ? '<div class="modal-fact"><dt>' + escapeHTML(t('modal.tools')) + '</dt><dd><div class="modal-chips">' +
          p.tools.map((tool) => '<span class="modal-chip">' + escapeHTML(tool) + '</span>').join('') +
        '</div></dd></div>'
      : '';
    const tagsMarkup = p.tags.length
      ? '<div class="modal-fact"><dt>' + escapeHTML(t('modal.tags')) + '</dt><dd><div class="modal-chips">' +
          p.tags.map((tag) => '<span class="modal-chip modal-chip--accent">' + escapeHTML(tag) + '</span>').join('') +
        '</div></dd></div>'
      : '';
    const categoriesMarkup = catLabels.length
      ? '<div class="modal-fact"><dt>' + escapeHTML(t('modal.categories')) + '</dt><dd>' + escapeHTML(catLabels.join(', ')) + '</dd></div>'
      : '';

    const demoUrl = PROJECT_DEMO_URLS[p.id] || '';
    const demoLinkMarkup = demoUrl
      ? '<a class="btn btn-primary" href="' + escapeHTML(demoUrl) + '" target="_blank" rel="noopener noreferrer">' +
          icon('play') + '<span>' + escapeHTML(t('modal.demoLink')) + '</span>' +
        '</a>'
      : '';
    const projectLinkMarkup = p.project_url
      ? '<a class="btn ' + (demoUrl ? 'btn-outline' : 'btn-primary') + '" href="' + escapeHTML(p.project_url) + '" target="_blank" rel="noopener noreferrer">' +
          escapeHTML(t('modal.projectLink')) + icon('external') +
        '</a>'
      : '';

    const navMarkup = neighbors.total > 1
      ? '<button type="button" class="modal-nav modal-nav--prev" data-modal-nav="prev" aria-label="' + escapeHTML(t('modal.prev')) + '">' +
          icon('arrow-left') + '<span>' + escapeHTML(neighbors.prev ? localTitle(neighbors.prev) : '') + '</span>' +
        '</button>' +
        '<button type="button" class="modal-nav modal-nav--next" data-modal-nav="next" aria-label="' + escapeHTML(t('modal.next')) + '">' +
          '<span>' + escapeHTML(neighbors.next ? localTitle(neighbors.next) : '') + '</span>' + icon('arrow-right') +
        '</button>'
      : '';

    els.projectModalContent.innerHTML =
      '<div class="project-modal-head">' +
        '<div class="modal-meta-row">' +
          (p.featured ? '<span class="modal-pill modal-pill--accent">' + icon('sparkles') + escapeHTML(t('work.featuredBadge')) + '</span>' : '') +
          catLabels.map((label) => '<span class="modal-pill">' + escapeHTML(label) + '</span>').join('') +
          '<span class="modal-pill">' + icon('calendar') + escapeHTML(dateLabel) + '</span>' +
        '</div>' +
        '<h2 id="projectModalTitle">' + escapeHTML(title) + '</h2>' +
        '<p class="modal-summary">' + escapeHTML(desc) + '</p>' +
      '</div>' +
      '<div class="project-modal-body">' +
        '<div class="modal-media-col" id="modalMediaCol">' + renderModalMedia(p) + '</div>' +
        '<aside class="modal-side">' +
          '<div class="modal-longdesc">' + longDescMarkup + '</div>' +
          '<dl class="modal-facts">' +
            '<div class="modal-fact"><dt>' + icon('calendar') + escapeHTML(t('modal.date')) + '</dt><dd>' + escapeHTML(dateLabel) + '</dd></div>' +
            categoriesMarkup +
            toolsMarkup +
            tagsMarkup +
          '</dl>' +
          '<div class="modal-actions">' +
            demoLinkMarkup +
            projectLinkMarkup +
            '<button type="button" class="btn btn-outline" data-modal-action="copy-link">' + icon('copy') + '<span>' + escapeHTML(t('modal.copyLink')) + '</span></button>' +
          '</div>' +
        '</aside>' +
      '</div>' +
      (navMarkup ? '<div class="project-modal-foot">' + navMarkup + '</div>' : '');

    const scroller = els.projectModalContent;
    scroller.scrollTop = opts.preserveGallery ? previousScrollTop : 0;
  }

  function renderModalMedia(p) {
    const title = localTitle(p);

    if (p.media_type === 'image') {
      const images = getModalImages(p);
      if (!images.length) {
        return '<div class="modal-media-viewer"><div class="modal-media-fallback">' + icon('images') + '<span>' + escapeHTML(t('modal.mediaUnavailable')) + '</span></div></div>';
      }
      const index = clamp(state.galleryIndex, 0, images.length - 1);
      state.galleryIndex = index;
      const total = images.length;
      const current = images[index];
      const altText = title + ' — ' + t('modal.imageOf', { current: index + 1, total });
      const hasGallery = total > 1;
      const navButtons = hasGallery
        ? '<button type="button" class="gallery-nav gallery-nav--prev" data-gallery="prev" aria-label="' + escapeHTML(t('modal.galleryPrev')) + '">' + icon('chevron-left') + '</button>' +
          '<button type="button" class="gallery-nav gallery-nav--next" data-gallery="next" aria-label="' + escapeHTML(t('modal.galleryNext')) + '">' + icon('chevron-right') + '</button>' +
          '<span class="gallery-counter">' + escapeHTML(t('modal.imageOf', { current: index + 1, total })) + '</span>'
        : '';
      const thumbs = hasGallery
        ? '<div class="gallery-thumbs" aria-label="' + escapeHTML(t('modal.imageOf', { current: index + 1, total })) + '">' +
            images.map((src, i) => (
              '<button type="button" class="gallery-thumb' + (i === index ? ' is-active' : '') + '" data-gallery-index="' + i + '" aria-label="' + escapeHTML(t('modal.imageOf', { current: i + 1, total })) + '" aria-current="' + (i === index ? 'true' : 'false') + '">' +
                '<img src="' + escapeHTML(src) + '" alt="" loading="lazy" decoding="async">' +
              '</button>'
            )).join('') +
          '</div>'
        : '';
      return (
        '<div class="modal-media-viewer">' +
          '<button type="button" class="modal-image-btn" data-modal-action="zoom" aria-label="' + escapeHTML(t('modal.openImage')) + '">' +
            '<img class="modal-image" src="' + escapeHTML(current) + '" alt="' + escapeHTML(altText) + '" width="1600" height="1200" decoding="async">' +
            '<span class="image-zoom-hint">' + icon('zoom') + '<span>' + escapeHTML(t('media.image')) + '</span></span>' +
          '</button>' +
          navButtons +
        '</div>' +
        thumbs
      );
    }

    if (p.media_type === 'video') {
      if (!p.media_url) return renderMediaFallback(p);
      const mime = /\.webm(\?|$)/i.test(p.media_url) ? 'video/webm' : (/\.ogv(\?|$)/i.test(p.media_url) ? 'video/ogg' : 'video/mp4');
      return (
        '<div class="modal-media-viewer">' +
          '<video class="modal-video" controls preload="metadata" playsinline poster="' + escapeHTML(p.thumbnail) + '">' +
            '<source src="' + escapeHTML(p.media_url) + '" type="' + mime + '">' +
            escapeHTML(t('modal.videoUnsupported')) +
          '</video>' +
        '</div>'
      );
    }

    let embedUrl = '';
    let variant = '';

    if (p.media_type === 'youtube') {
      const videoId = getYouTubeId(p.media_url || p.project_url);
      if (videoId) embedUrl = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(videoId) + '?rel=0';
      variant = 'video';
    } else if (p.media_type === 'drive') {
      const driveId = getDriveId(p.media_url) || getDriveId(p.project_url);
      if (driveId) embedUrl = 'https://drive.google.com/file/d/' + encodeURIComponent(driveId) + '/preview';
      variant = 'video';
    } else if (p.media_type === 'instagram') {
      const info = getInstagramInfo(p.media_url || p.project_url);
      if (info) embedUrl = 'https://www.instagram.com/' + info.type + '/' + encodeURIComponent(info.code) + '/embed/';
      variant = 'vertical';
    }

    if (!embedUrl) return renderMediaFallback(p);

    let originalUrl = '';
    if (p.media_type === 'youtube') {
      const youtubeId = getYouTubeId(p.media_url || p.project_url);
      originalUrl = youtubeId ? 'https://www.youtube.com/watch?v=' + encodeURIComponent(youtubeId) : (p.media_url || '');
    } else if (p.media_type === 'drive') {
      const driveId = getDriveId(p.media_url) || getDriveId(p.project_url);
      originalUrl = driveId ? 'https://drive.google.com/file/d/' + encodeURIComponent(driveId) + '/view' : (p.media_url || p.project_url || '');
    } else if (p.media_type === 'instagram') {
      originalUrl = p.media_url || p.project_url || '';
    }
    const originalLink = /^https?:\/\//i.test(originalUrl)
      ? '<a class="btn btn-outline btn-sm modal-original-link" href="' + escapeHTML(originalUrl) + '" target="_blank" rel="noopener noreferrer">' +
          icon('external') + '<span>' + escapeHTML(t('modal.openOriginal')) + '</span>' +
        '</a>'
      : '';

    return (
      '<div class="modal-embed-block">' +
        '<div class="modal-media-viewer">' +
          '<div class="embed-wrap' + (variant === 'vertical' ? ' embed-wrap--vertical' : '') + '">' +
            '<iframe src="' + escapeHTML(embedUrl) + '" title="' + escapeHTML(title) + '" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
          '</div>' +
        '</div>' +
        originalLink +
      '</div>'
    );
  }

  function renderMediaFallback(p) {
    return (
      '<div class="modal-media-viewer">' +
        '<div class="modal-media-fallback">' +
          icon('film') +
          '<span>' + escapeHTML(t('modal.mediaUnavailable')) + '</span>' +
          (p.project_url
            ? '<a class="btn btn-outline btn-sm" href="' + escapeHTML(p.project_url) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(t('modal.projectLink')) + icon('external') + '</a>'
            : '') +
        '</div>' +
      '</div>'
    );
  }

  function updateModalMedia() {
    const p = findProject(state.modalProjectId);
    const col = document.getElementById('modalMediaCol');
    if (!p || !col) return;
    col.innerHTML = renderModalMedia(p);
  }

  function moveGallery(direction) {
    const p = findProject(state.modalProjectId);
    if (!p || p.media_type !== 'image') return;
    const images = getModalImages(p);
    if (images.length < 2) return;
    state.galleryIndex = (state.galleryIndex + direction + images.length) % images.length;
    updateModalMedia();
  }

  function getModalNeighbors(id) {
    let list = [];
    if (state.projectsLoaded) {
      list = getFilteredProjects();
      if (!list.some((p) => p.id === id)) list = [];
    }
    if (!list.length) list = sortByDateDesc(state.projects);
    const index = list.findIndex((p) => p.id === id);
    if (index < 0 || list.length < 2) return { prev: null, next: null, total: list.length };
    return {
      prev: list[(index - 1 + list.length) % list.length],
      next: list[(index + 1) % list.length],
      total: list.length,
    };
  }

  function navigateModal(direction) {
    if (!state.modalProjectId) return;
    const neighbors = getModalNeighbors(state.modalProjectId);
    const target = direction === 'prev' ? neighbors.prev : neighbors.next;
    if (!target) return;
    state.galleryIndex = 0;
    state.modalProjectId = target.id;
    closeLightboxInternal();
    renderModalContent(target.id);
    const hash = '#project/' + encodeURIComponent(target.id);
    if (state.modalHistoryOwned) {
      window.history.replaceState({ modal: true, project: target.id }, '', hash);
    } else {
      window.history.replaceState(window.history.state, '', hash);
    }
  }

  async function copyProjectLink(button) {
    const id = state.modalProjectId;
    if (!id) return;
    const base = window.location.href.split('#')[0];
    const url = base + '#project/' + encodeURIComponent(id);
    const ok = await copyText(url);
    if (!ok) return;
    showToast(t('toast.linkCopied'));
    if (button) {
      const label = button.querySelector('span');
      if (label) {
        const original = label.textContent;
        label.textContent = t('modal.copied');
        window.setTimeout(() => {
          if (label.isConnected) label.textContent = original;
        }, 1800);
      }
    }
  }

  function requestCloseProject() {
    if (!els.projectModal || !els.projectModal.open) return;
    if (state.modalHistoryOwned) {
      window.history.back();
    } else {
      hideProject();
      try {
        const url = new URL(window.location.href);
        url.hash = '';
        window.history.replaceState(window.history.state, '', url.pathname + url.search);
      } catch (err) { /* ignore */ }
    }
  }

  function hideProject() {
    closeLightboxInternal();
    state.modalHistoryOwned = false;
    if (els.projectModal && els.projectModal.open) els.projectModal.close();
    state.modalProjectId = null;
    state.galleryIndex = 0;
    setRootModalClass();
    document.body.classList.remove('modal-open');
  }

  function openProjectFromDeepLink() {
    const id = getProjectIdFromHash();
    if (!id) return;
    if (findProject(id)) {
      openProject(id, { historyMode: 'none', historyOwned: false });
      try {
        window.history.replaceState(null, '', window.location.href);
      } catch (err) { /* ignore */ }
    } else {
      try {
        const url = new URL(window.location.href);
        url.hash = '';
        window.history.replaceState(window.history.state, '', url.pathname + url.search);
      } catch (err) { /* ignore */ }
    }
  }

  function handlePopState() {
    const id = getProjectIdFromHash();
    if (id && findProject(id)) {
      const st = window.history.state;
      const owned = Boolean(st && st.modal && st.project === id);
      openProject(id, { historyMode: 'none', historyOwned: owned });
    } else {
      state.modalHistoryOwned = false;
      if (els.projectModal && els.projectModal.open) hideProject();
    }
  }

  /* ---------- Lightbox ---------- */
  function updateLightboxStaticLabels() {
    if (els.lightboxPrev) els.lightboxPrev.setAttribute('aria-label', t('modal.galleryPrev'));
    if (els.lightboxNext) els.lightboxNext.setAttribute('aria-label', t('modal.galleryNext'));
  }

  function openLightbox(index) {
    const p = findProject(state.modalProjectId);
    if (!p || p.media_type !== 'image') return;
    const images = getModalImages(p);
    if (!images.length) return;
    state.lightboxIndex = clamp(index, 0, images.length - 1);
    state.galleryIndex = state.lightboxIndex;
    updateLightbox();
    if (els.lightbox && !els.lightbox.open) els.lightbox.showModal();
    setRootModalClass();
  }

  function updateLightbox() {
    const p = findProject(state.modalProjectId);
    if (!p || !els.lightboxImg) return;
    const images = getModalImages(p);
    if (!images.length) return;
    const index = clamp(state.lightboxIndex, 0, images.length - 1);
    state.lightboxIndex = index;
    const total = images.length;
    const title = localTitle(p);
    els.lightboxImg.src = images[index];
    els.lightboxImg.alt = title + ' — ' + t('modal.imageOf', { current: index + 1, total });
    if (els.lightboxCaption) {
      els.lightboxCaption.textContent = title + ' · ' + t('modal.imageOf', { current: index + 1, total });
    }
    const multi = total > 1;
    if (els.lightboxPrev) els.lightboxPrev.hidden = !multi;
    if (els.lightboxNext) els.lightboxNext.hidden = !multi;
  }

  function moveLightbox(direction) {
    const p = findProject(state.modalProjectId);
    if (!p || p.media_type !== 'image') return;
    const images = getModalImages(p);
    if (images.length < 2) return;
    state.lightboxIndex = (state.lightboxIndex + direction + images.length) % images.length;
    state.galleryIndex = state.lightboxIndex;
    updateLightbox();
  }

  function closeLightboxInternal() {
    if (els.lightbox && els.lightbox.open) els.lightbox.close();
  }

  function initModalEvents() {
    if (!els.projectModal) return;

    if (els.projectModalClose) els.projectModalClose.addEventListener('click', requestCloseProject);

    els.projectModal.addEventListener('cancel', (event) => {
      event.preventDefault();
      requestCloseProject();
    });

    els.projectModal.addEventListener('click', (event) => {
      if (event.target === els.projectModal) requestCloseProject();
    });

    els.projectModal.addEventListener('close', () => {
      const hadModal = Boolean(state.modalProjectId);
      if (els.projectModalContent) els.projectModalContent.innerHTML = '';
      state.modalProjectId = null;
      state.galleryIndex = 0;
      setRootModalClass();
      if (!els.lightbox || !els.lightbox.open) document.body.classList.remove('modal-open');
      // Return focus to the originating card when closed without history navigation
      if (hadModal) {
        const active = document.activeElement;
        if (!active || active === document.body) {
          const card = $('.card-hit');
          if (card) card.focus({ preventScroll: true });
        }
      }
    });

    if (els.projectModalContent) {
      els.projectModalContent.addEventListener('click', (event) => {
        const galleryBtn = event.target.closest('[data-gallery]');
        if (galleryBtn) {
          moveGallery(galleryBtn.dataset.gallery === 'prev' ? -1 : 1);
          return;
        }
        const thumb = event.target.closest('[data-gallery-index]');
        if (thumb) {
          state.galleryIndex = Number(thumb.dataset.galleryIndex) || 0;
          updateModalMedia();
          return;
        }
        const navBtn = event.target.closest('[data-modal-nav]');
        if (navBtn) {
          navigateModal(navBtn.dataset.modalNav);
          return;
        }
        const actionBtn = event.target.closest('[data-modal-action]');
        if (!actionBtn) return;
        if (actionBtn.dataset.modalAction === 'zoom') openLightbox(state.galleryIndex);
        else if (actionBtn.dataset.modalAction === 'copy-link') copyProjectLink(actionBtn);
      });

      // touch swipe for modal galleries
      let touchStartX = 0;
      let touchStartY = 0;
      let touchTracking = false;
      els.projectModalContent.addEventListener('touchstart', (event) => {
        if (!event.target.closest('#modalMediaCol') || event.touches.length !== 1) return;
        const p = findProject(state.modalProjectId);
        if (!p || getModalImages(p).length < 2) return;
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
        touchTracking = true;
      }, { passive: true });
      els.projectModalContent.addEventListener('touchend', (event) => {
        if (!touchTracking || !event.changedTouches.length) return;
        touchTracking = false;
        const dx = event.changedTouches[0].clientX - touchStartX;
        const dy = event.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) moveGallery(dx < 0 ? 1 : -1);
      }, { passive: true });
    }

    if (els.lightbox) {
      els.lightbox.addEventListener('click', (event) => {
        if (event.target === els.lightbox) els.lightbox.close();
      });
      els.lightbox.addEventListener('close', () => {
        if (els.projectModal && els.projectModal.open) {
          updateModalMedia();
          const zoomBtn = $('[data-modal-action="zoom"]', els.projectModalContent);
          if (zoomBtn) zoomBtn.focus({ preventScroll: true });
        }
        setRootModalClass();
        if (!els.projectModal || !els.projectModal.open) document.body.classList.remove('modal-open');
      });
    }
    if (els.lightboxClose) els.lightboxClose.addEventListener('click', closeLightboxInternal);
    if (els.lightboxPrev) els.lightboxPrev.addEventListener('click', () => moveLightbox(-1));
    if (els.lightboxNext) els.lightboxNext.addEventListener('click', () => moveLightbox(1));

    document.addEventListener('keydown', (event) => {
      if (els.lightbox && els.lightbox.open) {
        if (event.key === 'ArrowLeft') { event.preventDefault(); moveLightbox(-1); }
        else if (event.key === 'ArrowRight') { event.preventDefault(); moveLightbox(1); }
        return;
      }
      if (els.projectModal && els.projectModal.open) {
        const p = findProject(state.modalProjectId);
        if (!p) return;
        if (event.key === 'ArrowLeft' && getModalImages(p).length > 1) {
          event.preventDefault();
          moveGallery(-1);
        } else if (event.key === 'ArrowRight' && getModalImages(p).length > 1) {
          event.preventDefault();
          moveGallery(1);
        }
      }
    });

    window.addEventListener('popstate', handlePopState);
  }

  /* ---------- Global error fallback for images ---------- */
  function initImageFallback() {
    document.addEventListener('error', (event) => {
      const target = event.target;
      if (target && target.tagName === 'IMG' && !target.dataset.fallbackApplied) {
        target.dataset.fallbackApplied = '1';
        target.classList.add('img-broken');
      }
    }, true);
  }

  /* ---------- Init ---------- */
  function init() {
    cacheElements();
    state.theme = root.dataset.theme === 'light' ? 'light' : 'dark';
    state.lang = root.dataset.lang === 'id' ? 'id' : 'en';

    initReveals();
    initPointerSpotlight();
    initHeader();
    initHeroParallax();
    initFeaturedEvents();
    initPortfolioEvents();
    initSkillsEvents();
    initSkillsObserver();
    initContact();
    initCopyEmail();
    initModalEvents();
    initImageFallback();
    observeReveals(document);

    applyLanguage(state.lang, { persist: false, updateUrl: false });
    handleScroll();

    loadProjects({ initial: true }).catch(() => {}).finally(() => animateHeroStats());
    loadSkills();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
