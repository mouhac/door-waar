import {
  DOMAIN_CATALOG,
  DEFAULT_USER_PROFILE,
  isProfilePersonalized,
  normalizeText,
  filterAndRankJobs,
  generateApplicationPitch,
  generateInterviewQuestions,
  analyzeRawJobPost,
  analyzeCandidateCvText,
  computeSkillGap,
  sanitizeUrl,
  isDirectOfferUrl,
  detectDomains,
  formatStructuredDescription
} from './scoring.js';
import {
  PROFILES_STORAGE_KEY,
  LEGACY_PROFILE_STORAGE_KEY,
  PROFILE_PRESETS,
  SENEGAL_CITIES,
  createEmptyProfile,
  createProfileFromPreset,
  loadProfilesStore,
  saveProfilesStore,
  getActiveProfile,
  setActiveProfile,
  upsertProfile,
  addNewProfile,
  deleteProfile
} from './profiles.js';
import {
  buildOfferPermalink,
  buildFilterPermalink,
  parseUrlState,
  syncUrlState,
  getDomainInfo,
  renderLinkPreviewCard,
  renderRadarLinkPreview,
  markOfferViewed,
  getOfferViewMeta,
  buildShareLinks,
  copyTextToClipboard,
  bindLinkPreviewActions
} from './link-preview.js';
import {
  CRM_STATUSES,
  getCrmStatusMeta,
  normalizeTrackerEntry,
  updateTrackerEntry,
  needsFollowUp,
  exportTrackerToCsv,
  exportWorkspaceBackup,
  parseWorkspaceBackup
} from './crm.js';
import { buildSocialRadarChannels } from './social-radar.js';
import { iconSvg } from './icons.js';

const STORAGE_KEYS = {
  PROFILES: PROFILES_STORAGE_KEY,
  LEGACY_PROFILE: LEGACY_PROFILE_STORAGE_KEY,
  TRACKER: 'doorwaar_tracker_v2',
  IMPORTED: 'doorwaar_imported_v2'
};

const PAGE_SIZE = 10;

const PRESET_ICON_MAP = {
  briefcase: 'briefcase',
  utensils: 'storefront',
  'shopping-bag': 'briefcase',
  wrench: 'cube',
  truck: 'map-pin',
  'heart-pulse': 'seal-check',
  calculator: 'chart-bar',
  cpu: 'code'
};

const AVATAR_PALETTES = [
  '#309689', '#0F766E', '#111827', '#2563EB', '#0E7490', '#4338CA', '#B45309'
];

const EXPERIENCE_OPTIONS = [
  { id: 'all', label: 'Tous niveaux' },
  { id: 'stage', label: 'Stage / Étudiant' },
  { id: 'junior', label: 'Débutant / Junior' },
  { id: 'confirme', label: 'Confirmé (2–5 ans)' },
  { id: 'senior', label: 'Senior (5+ ans)' }
];

const TIMEFRAME_OPTIONS = [
  { id: 'all', label: 'Toutes les dates' },
  { id: 'today', label: "Aujourd'hui" },
  { id: 'week', label: '7 derniers jours' },
  { id: 'month', label: '30 derniers jours' }
];

const initialStore = loadProfilesStore(STORAGE_KEYS.PROFILES, STORAGE_KEYS.LEGACY_PROFILE);

const state = {
  jobs: [],
  meta: null,
  profilesStore: initialStore,
  profile: syncProfileFields(getActiveProfile(initialStore)),
  tracker: normalizeTrackerMap(loadJson(STORAGE_KEYS.TRACKER, {})),
  importedJobs: loadJson(STORAGE_KEYS.IMPORTED, []),
  currentPage: 'home', // 'home' | 'jobs' | 'detail' | 'about' | 'contact'
  previousPage: 'jobs',
  page: 1,
  categoriesExpanded: false,
  sidebarCatsExpanded: false,
  sectorFilterQuery: '',
  activeProfileTab: 'metier',
  openOfferId: null,
  activeModalId: null,
  lastFocusedElement: null,
  filters: {
    search: '',
    timeframe: 'all',
    domain: 'all',
    workMode: 'all',
    source: 'all',
    educationFilter: 'all',
    experienceFilter: 'all',
    sortBy: 'priority',
    onlyForProfile: false,
    onlySaved: false,
    onlyFollowUp: false,
    showHidden: false
  }
};

/* ----------------------------- Utilities ----------------------------- */

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function syncProfileFields(raw) {
  const base = structuredClone(DEFAULT_USER_PROFILE);
  if (!raw || typeof raw !== 'object') return base;
  const preferredCity = typeof raw.preferredCity === 'string'
    ? raw.preferredCity
    : (typeof raw.city === 'string' ? raw.city : '');
  const merged = {
    ...base,
    ...raw,
    targetRole: typeof raw.targetRole === 'string' ? raw.targetRole : '',
    preferredCity,
    city: preferredCity,
    fullName: typeof raw.fullName === 'string' ? raw.fullName : '',
    phone: typeof raw.phone === 'string' ? raw.phone : '',
    portfolioUrl: typeof raw.portfolioUrl === 'string' ? raw.portfolioUrl : '',
    selectedDomains: Array.isArray(raw.selectedDomains) ? raw.selectedDomains : [],
    customSkills: Array.isArray(raw.customSkills) ? raw.customSkills : []
  };
  merged.isConfigured = Boolean(
    merged.isConfigured
    || merged.targetRole.trim()
    || merged.selectedDomains.length > 0
    || merged.customSkills.length > 0
    || merged.preferredCity.trim()
  );
  return merged;
}

function persistActiveProfile(patch = {}) {
  const nextProfile = syncProfileFields({
    ...state.profile,
    ...patch
  });
  if (typeof patch.targetRole === 'string') {
    const cleanRole = patch.targetRole.trim();
    if (cleanRole && (!nextProfile.name || nextProfile.name === 'Explorer tous les métiers' || nextProfile.name.startsWith('Profil '))) {
      nextProfile.name = cleanRole;
    } else if (!cleanRole && nextProfile.selectedDomains.length === 0 && nextProfile.customSkills.length === 0) {
      nextProfile.name = 'Explorer tous les métiers';
      nextProfile.isConfigured = false;
    }
  }
  state.profilesStore = upsertProfile(state.profilesStore, nextProfile);
  saveProfilesStore(STORAGE_KEYS.PROFILES, state.profilesStore);
  state.profile = syncProfileFields(getActiveProfile(state.profilesStore));
  return state.profile;
}

function normalizeTrackerMap(rawMap) {
  const out = {};
  if (!rawMap || typeof rawMap !== 'object') return out;
  for (const [id, entry] of Object.entries(rawMap)) {
    out[id] = normalizeTrackerEntry(entry);
  }
  return out;
}

function getTrackerEntry(jobId) {
  return normalizeTrackerEntry(state.tracker[jobId]);
}

function setTrackerPatch(jobId, patch) {
  state.tracker[jobId] = updateTrackerEntry(state.tracker[jobId], patch);
  saveJson(STORAGE_KEYS.TRACKER, state.tracker);
  return state.tracker[jobId];
}

function escapeHtml(str = '') {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitials(company = 'DW') {
  const words = String(company).trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return String(company).slice(0, 2).toUpperCase() || 'DW';
}

function getAvatarColor(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

function formatFrenchDate(isoStr) {
  if (!isoStr) return 'Récent';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr;
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
}

function formatAgeLabel(ageDays) {
  if (ageDays <= 0) return "Aujourd'hui";
  if (ageDays === 1) return 'Hier';
  return `Il y a ${ageDays} j`;
}

function debounce(fn, delayMs = 180) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delayMs);
  };
}

function getAllJobs() {
  return [...state.importedJobs, ...state.jobs];
}

function getPresetIconName(rawIcon) {
  return PRESET_ICON_MAP[rawIcon] || rawIcon || 'briefcase';
}

function getDomainLabel(domainId) {
  const found = DOMAIN_CATALOG.find((d) => d.id === domainId);
  return found ? found.shortLabel : 'Tous secteurs';
}

function showNotice(message, durationMs = 4500) {
  const el = document.getElementById('sync-toast');
  if (!el) return;
  if (!message) {
    el.hidden = true;
    el.textContent = '';
    return;
  }
  el.textContent = message;
  el.hidden = false;
  if (durationMs > 0) {
    clearTimeout(showNotice._timer);
    showNotice._timer = setTimeout(() => {
      if (el.textContent === message) {
        el.hidden = true;
        el.textContent = '';
      }
    }, durationMs);
  }
}

function triggerFileDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ----------------------------- 5-Page Router & URL Sync ----------------------------- */

function updateBrowserUrl(replace = true) {
  try {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';

    if (state.currentPage === 'detail' && state.openOfferId) {
      url.searchParams.set('offre', state.openOfferId);
    } else if (state.currentPage === 'jobs') {
      url.searchParams.set('page', 'jobs');
      const filterUrl = new URL(buildFilterPermalink(state.filters));
      filterUrl.searchParams.forEach((v, k) => url.searchParams.set(k, v));
    } else if (state.currentPage === 'about') {
      url.searchParams.set('page', 'about');
    } else if (state.currentPage === 'contact') {
      url.searchParams.set('page', 'contact');
    }

    if (replace) {
      window.history.replaceState({ page: state.currentPage, offerId: state.openOfferId }, '', url.href);
    } else {
      window.history.pushState({ page: state.currentPage, offerId: state.openOfferId }, '', url.href);
    }
  } catch {
    // Fallback to link-preview sync
    syncUrlState({ offerId: state.openOfferId || '', filters: state.filters, replace });
  }
}

function navigateToPage(pageName, { pushHistory = true, scrollTop = true } = {}) {
  const valid = ['home', 'jobs', 'detail', 'about', 'contact'].includes(pageName) ? pageName : 'home';
  if (valid !== 'detail') {
    state.previousPage = valid;
    state.openOfferId = null;
  }
  state.currentPage = valid;

  ['home', 'jobs', 'detail', 'about', 'contact'].forEach((p) => {
    const el = document.getElementById(`view-${p}`);
    if (el) el.hidden = p !== valid;
  });

  // Header overlay look on Home, solid black on inner pages
  const header = document.getElementById('site-header');
  if (header) {
    header.classList.toggle('is-hero-overlay', valid === 'home');
  }

  // Active nav highlight
  const navHighlight = valid === 'detail' ? 'jobs' : valid;
  document.querySelectorAll('.main-nav .nav-link[data-nav-page]').forEach((link) => {
    const active = link.dataset.navPage === navHighlight;
    link.classList.toggle('active', active);
    link.setAttribute('aria-current', active ? 'page' : 'false');
  });

  if (valid === 'home') {
    renderHomeView();
  } else if (valid === 'jobs') {
    renderJobsView();
  } else if (valid === 'contact') {
    renderSocialRadar();
  }

  updateBrowserUrl(!pushHistory);

  if (scrollTop) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function openJobDetailPage(jobId, { pushHistory = true } = {}) {
  const all = filterAndRankJobs(getAllJobs(), {}, state.profile);
  const job = all.find((j) => j.id === jobId);
  if (!job) {
    showNotice("Cette offre n'est plus active dans le catalogue actuel.", 4500);
    navigateToPage('jobs', { pushHistory: false });
    return;
  }

  markOfferViewed(job.id);
  if (state.currentPage !== 'detail') {
    state.previousPage = state.currentPage || 'jobs';
  }
  state.openOfferId = job.id;
  renderJobDetailPage(job, all);
  navigateToPage('detail', { pushHistory, scrollTop: true });
}

/* ----------------------------- Shared Figma Horizontal Job Card ----------------------------- */

function renderFigmaJobRowCard(job) {
  const { score, education, ageDays, salary, risk, domains } = job._analysis;
  const tracked = getTrackerEntry(job.id);
  const statusMeta = getCrmStatusMeta(tracked.status);
  const followUpDue = needsFollowUp(tracked);
  const viewMeta = getOfferViewMeta(job.id);
  const domainInfo = getDomainInfo(job.url, job.source);
  const permalink = buildOfferPermalink(job.id);
  const primarySector = domains.length > 0 ? getDomainLabel(domains[0]) : 'Tous secteurs';

  const modeLabel = job.workMode === 'remote'
    ? 'Télétravail'
    : job.workMode === 'hybrid'
      ? 'Hybride'
      : (job.contractType || 'Temps plein');

  const salaryOrEdu = salary?.hasSalary && salary.display
    ? salary.display
    : (education.level === 'non-precise' ? (job.contractType || 'Accessible') : education.label);

  const personalized = isProfilePersonalized(state.profile);

  return `
    <article class="job-row-card ${tracked.applied ? 'is-applied' : ''}" data-job-card-id="${escapeHtml(job.id)}">
      <div class="job-row-top">
        <div class="job-badges-row">
          <span class="time-pill">${escapeHtml(formatAgeLabel(ageDays))}</span>
          ${personalized ? `<span class="score-pill">${score}% match</span>` : ''}
          ${tracked.status !== 'none' ? `<span class="crm-pill crm-pill-${escapeHtml(tracked.status)}">${escapeHtml(statusMeta.label)}</span>` : ''}
          ${followUpDue ? '<span class="vigilance-pill">Relance J+5</span>' : ''}
          ${risk?.level === 'caution' ? '<span class="vigilance-pill">Vigilance</span>' : ''}
          ${viewMeta.viewed ? `<span class="viewed-pill">${escapeHtml(viewMeta.label)}</span>` : ''}
        </div>

        <div class="job-row-top-actions">
          <button
            type="button"
            class="icon-action-btn ${tracked.saved ? 'active' : ''}"
            data-action="toggle-save"
            data-job-id="${escapeHtml(job.id)}"
            aria-label="${tracked.saved ? 'Retirer des favoris' : 'Ajouter aux favoris'}"
            aria-pressed="${Boolean(tracked.saved)}"
            title="${tracked.saved ? 'Retirer des favoris' : 'Ajouter aux favoris'}"
          >
            ${iconSvg('bookmark-simple', 'icon', 17)}
          </button>
          <button
            type="button"
            class="icon-action-btn"
            data-action="toggle-hide"
            data-job-id="${escapeHtml(job.id)}"
            aria-label="${tracked.hidden ? 'Restaurer cette offre' : 'Masquer cette offre'}"
            title="${tracked.hidden ? 'Restaurer cette offre' : 'Masquer cette offre'}"
          >
            ${iconSvg(tracked.hidden ? 'arrows-clockwise' : 'x', 'icon', 15)}
          </button>
          ${job.isUserImported ? `
            <button
              type="button"
              class="icon-action-btn icon-action-danger"
              data-action="delete-imported"
              data-job-id="${escapeHtml(job.id)}"
              aria-label="Supprimer cette annonce importée"
              title="Supprimer cette annonce importée"
            >
              ${iconSvg('x', 'icon', 14)}
            </button>
          ` : ''}
        </div>
      </div>

      <div class="job-row-main">
        <div class="company-logo-circle" style="background:${getAvatarColor(job.company)}" aria-hidden="true">
          ${escapeHtml(getInitials(job.company))}
        </div>
        <div class="job-row-titles">
          <h3 class="job-row-title">
            <button type="button" data-action="open-detail" data-job-id="${escapeHtml(job.id)}">
              ${escapeHtml(job.title)}
            </button>
          </h3>
          <span class="job-row-company">${escapeHtml(job.company || 'Recruteur')}</span>
        </div>
      </div>

      <div class="job-row-bottom">
        <div class="job-meta-and-link">
          <div class="job-meta-strip">
            <span class="job-meta-chip">
              ${iconSvg('briefcase', 'icon', 16)}
              <span>${escapeHtml(primarySector)}</span>
            </span>
            <span class="job-meta-chip">
              ${iconSvg('clock', 'icon', 16)}
              <span>${escapeHtml(modeLabel)}</span>
            </span>
            <span class="job-meta-chip">
              ${iconSvg('graduation-cap', 'icon', 16)}
              <span>${escapeHtml(salaryOrEdu)}</span>
            </span>
            <span class="job-meta-chip">
              ${iconSvg('map-pin', 'icon', 16)}
              <span>${escapeHtml(job.location || 'Dakar, Sénégal')}</span>
            </span>
          </div>

          <div class="job-link-strip">
            <span class="job-link-host">
              ${iconSvg('seal-check', 'icon', 13)}
              <span>${escapeHtml(domainInfo.platformLabel)}</span>
              ${domainInfo.host ? `<span class="job-link-domain">• ${escapeHtml(domainInfo.host)}</span>` : ''}
            </span>
            <button
              type="button"
              class="link-mini-btn"
              data-action="copy-permalink"
              data-copy-url="${escapeHtml(permalink)}"
              title="Copier le permalien de cette offre"
            >
              ${iconSvg('copy', 'icon', 12)}
              <span>Lien</span>
            </button>
            ${domainInfo.safeUrl ? `
              <a
                class="link-mini-btn"
                href="${escapeHtml(domainInfo.safeUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                title="Ouvrir l'annonce officielle sur ${escapeHtml(domainInfo.platformLabel)}"
              >
                <span>Source</span>
                ${iconSvg('arrow-square-out', 'icon', 12)}
              </a>
            ` : ''}
          </div>
        </div>

        <button
          type="button"
          class="btn btn-teal job-row-cta"
          data-action="open-detail"
          data-job-id="${escapeHtml(job.id)}"
        >
          Voir l'offre
        </button>
      </div>
    </article>
  `;
}

/* ----------------------------- PAGE 1 : HOME RENDERING ----------------------------- */

function renderHomeView() {
  const visibleJobs = getAllJobs().filter((j) => !getTrackerEntry(j.id).hidden);
  const ranked = filterAndRankJobs(visibleJobs, { sortBy: 'priority' }, state.profile);
  const personalized = isProfilePersonalized(state.profile);

  // Hero 3 Circular Stats
  const uniqueCompanies = new Set(visibleJobs.map((j) => (j.company || '').trim().toLowerCase()).filter(Boolean)).size;
  const heroJobsEl = document.getElementById('hero-stat-jobs');
  const heroCompEl = document.getElementById('hero-stat-companies');
  const kpiOffersEl = document.getElementById('kpi-total-offers');
  if (heroJobsEl) heroJobsEl.textContent = String(visibleJobs.length);
  if (heroCompEl) heroCompEl.textContent = `${uniqueCompanies}+`;
  if (kpiOffersEl) kpiOffersEl.textContent = `${visibleJobs.length}+`;

  // Recent Jobs Section (5 top/recent jobs matching Homepage.png)
  const recentTitle = document.getElementById('home-recent-title');
  const recentSub = document.getElementById('home-recent-sub');
  if (recentTitle && recentSub) {
    if (personalized && state.profile.targetRole) {
      recentTitle.textContent = `Offres Récentes — Profil « ${state.profile.targetRole} »`;
      recentSub.textContent = 'Sélection classée en priorité selon votre métier et vos secteurs, avec liens directs vérifiés.';
    } else {
      recentTitle.textContent = 'Offres Récentes Disponibles';
      recentSub.textContent = 'Les dernières opportunités vérifiées au Sénégal et en télétravail — liens directs et permaliens prêts à partager.';
    }
  }

  const recentContainer = document.getElementById('home-recent-jobs');
  if (recentContainer) {
    recentContainer.innerHTML = ranked.slice(0, 5).map((job) => renderFigmaJobRowCard(job)).join('');
  }

  // Browse by Category (8 cards on 4×2 Figma grid, expandable to 16)
  renderHomeCategories(ranked);
}

function renderHomeCategories(allRanked) {
  const container = document.getElementById('home-category-grid');
  const expandBtn = document.getElementById('btn-expand-categories');
  if (!container) return;

  const domainCards = DOMAIN_CATALOG.map((domain) => {
    const count = allRanked.filter((j) => j._analysis.domains.includes(domain.id)).length;
    return {
      id: domain.id,
      count,
      html: `
        <button
          type="button"
          class="category-tile-figma"
          data-home-category="domain"
          data-category-value="${escapeHtml(domain.id)}"
        >
          <span class="cat-icon-teal">${iconSvg(domain.icon, 'icon', 34)}</span>
          <span class="cat-name">${escapeHtml(domain.shortLabel)}</span>
          <span class="cat-count-pill">${count} offre${count > 1 ? 's' : ''}</span>
        </button>
      `
    };
  });

  const ordered = [...domainCards].sort((a, b) => b.count - a.count);
  const remoteCount = allRanked.filter((j) => j.workMode === 'remote').length;
  const remoteCardHtml = `
    <button
      type="button"
      class="category-tile-figma"
      data-home-category="remote"
      data-category-value="remote"
    >
      <span class="cat-icon-teal">${iconSvg('globe-hemisphere-west', 'icon', 34)}</span>
      <span class="cat-name">Télétravail &amp; Remote</span>
      <span class="cat-count-pill">${remoteCount} offre${remoteCount > 1 ? 's' : ''}</span>
    </button>
  `;

  const totalCount = ordered.length + 1;
  const displayed = state.categoriesExpanded
    ? [...ordered.map((c) => c.html), remoteCardHtml]
    : [...ordered.slice(0, 7).map((c) => c.html), remoteCardHtml];

  container.innerHTML = displayed.join('');

  if (expandBtn) {
    expandBtn.setAttribute('aria-expanded', String(state.categoriesExpanded));
    const span = expandBtn.querySelector('span');
    if (span) {
      span.textContent = state.categoriesExpanded
        ? 'Réduire la liste des secteurs'
        : `Voir tous les secteurs (${totalCount})`;
    }
  }
}

/* ----------------------------- PAGE 2 : JOBS + SIDEBAR RENDERING ----------------------------- */

function renderJobsSidebar(visibleAllRanked) {
  // Categories list with live counts (5 shown + Show More -> 15)
  const catList = document.getElementById('sidebar-categories-list');
  const moreBtn = document.getElementById('btn-sidebar-more-cats');
  if (catList) {
    const items = DOMAIN_CATALOG.map((d) => ({
      ...d,
      count: visibleAllRanked.filter((j) => j._analysis.domains.includes(d.id)).length
    })).sort((a, b) => (Number(b.id === state.filters.domain) - Number(a.id === state.filters.domain)) || (b.count - a.count));

    const slice = state.sidebarCatsExpanded ? items : items.slice(0, 6);
    catList.innerHTML = `
      <label class="filter-check-row">
        <span class="filter-check-left">
          <input type="radio" name="sidebar-domain" value="all" ${state.filters.domain === 'all' ? 'checked' : ''} />
          <span>Tous les secteurs</span>
        </span>
        <span class="filter-count-chip">${visibleAllRanked.length}</span>
      </label>
    ` + slice.map((d) => `
      <label class="filter-check-row">
        <span class="filter-check-left">
          <input type="radio" name="sidebar-domain" value="${escapeHtml(d.id)}" ${state.filters.domain === d.id ? 'checked' : ''} />
          <span>${escapeHtml(d.shortLabel)}</span>
        </span>
        <span class="filter-count-chip">${d.count}</span>
      </label>
    `).join('');

    if (moreBtn) {
      moreBtn.textContent = state.sidebarCatsExpanded
        ? 'Afficher moins'
        : `Voir plus (${DOMAIN_CATALOG.length} secteurs)`;
    }
  }

  // Experience list with live counts
  const expList = document.getElementById('sidebar-experience-list');
  if (expList) {
    expList.innerHTML = EXPERIENCE_OPTIONS.map((opt) => {
      const count = opt.id === 'all'
        ? visibleAllRanked.length
        : visibleAllRanked.filter((j) => j._analysis.experience?.id === opt.id).length;
      return `
        <label class="filter-check-row">
          <span class="filter-check-left">
            <input type="radio" name="sidebar-exp" value="${escapeHtml(opt.id)}" ${state.filters.experienceFilter === opt.id ? 'checked' : ''} />
            <span>${escapeHtml(opt.label)}</span>
          </span>
          <span class="filter-count-chip">${count}</span>
        </label>
      `;
    }).join('');
  }

  // Timeframe list with live counts
  const tfList = document.getElementById('sidebar-timeframe-list');
  if (tfList) {
    tfList.innerHTML = TIMEFRAME_OPTIONS.map((opt) => {
      const count = opt.id === 'all'
        ? visibleAllRanked.length
        : visibleAllRanked.filter((j) => {
            const age = j._analysis.ageDays;
            if (opt.id === 'today') return age <= 1;
            if (opt.id === 'week') return age <= 7;
            if (opt.id === 'month') return age <= 31;
            return true;
          }).length;
      return `
        <label class="filter-check-row">
          <span class="filter-check-left">
            <input type="radio" name="sidebar-timeframe" value="${escapeHtml(opt.id)}" ${state.filters.timeframe === opt.id ? 'checked' : ''} />
            <span>${escapeHtml(opt.label)}</span>
          </span>
          <span class="filter-count-chip">${count}</span>
        </label>
      `;
    }).join('');
  }

  // Education radios sync
  document.querySelectorAll('input[name="edu-filter"]').forEach((r) => {
    r.checked = r.value === state.filters.educationFilter;
  });

  // Active tag highlight
  document.querySelectorAll('#sidebar-tags-wrap .sidebar-tag-chip').forEach((btn) => {
    const active = normalizeText(state.filters.search) === normalizeText(btn.dataset.tagSearch || '');
    btn.classList.toggle('active', active);
  });

  // Sync sidebar input/selects
  const searchEl = document.getElementById('jobs-search-input');
  if (searchEl && document.activeElement !== searchEl) searchEl.value = state.filters.search;
  const wmEl = document.getElementById('filter-workmode');
  if (wmEl) wmEl.value = state.filters.workMode;
  const srcEl = document.getElementById('filter-source');
  if (srcEl) srcEl.value = state.filters.source;
  const sortEl = document.getElementById('filter-sort');
  if (sortEl) sortEl.value = state.filters.sortBy;
}

function renderTopCompanies(visibleAllRanked) {
  const container = document.getElementById('top-companies-grid');
  if (!container) return;

  const bySource = new Map();
  for (const job of visibleAllRanked) {
    const src = job.source || 'Direct';
    bySource.set(src, (bySource.get(src) || 0) + 1);
  }

  const descriptions = {
    Concoursn: 'Concours, recrutements ONG, banques et entreprises au Sénégal.',
    CoinAfrique: 'Annonces directes de proximité : commerce, métiers manuels, PME.',
    Senjob: 'Portail historique d’offres CDI, CDD et stages à Dakar et régions.',
    'Expat-Dakar': 'Offres quotidiennes vérifiées dans tous les quartiers de Dakar.',
    Jobicy: 'Postes 100 % télétravail ouverts à l’international.',
    Arbeitnow: 'Opportunités Tech & Business en remote Europe et monde.',
    Remotive: 'Sélection d’entreprises internationales en télétravail.'
  };

  const top4 = Array.from(bySource.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  container.innerHTML = top4.map(([name, count]) => `
    <button type="button" class="top-company-card" data-filter-top-source="${escapeHtml(name)}">
      <span class="top-company-badge">${escapeHtml(getInitials(name))}</span>
      <h3>${escapeHtml(name)}</h3>
      <p>${escapeHtml(descriptions[name] || 'Offres actives vérifiées et actualisées automatiquement.')}</p>
      <span class="cat-count-pill">${count} offre${count > 1 ? 's' : ''} ouverte${count > 1 ? 's' : ''}</span>
    </button>
  `).join('');
}

function renderJobsPagination(totalItems, totalPages) {
  const bar = document.getElementById('pagination-bar');
  if (!bar) return;

  if (totalPages <= 1) {
    bar.hidden = true;
    bar.innerHTML = '';
    return;
  }

  const windowPages = new Set([1, totalPages, state.page - 1, state.page, state.page + 1]);
  const sortedPages = Array.from(windowPages).filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);

  const numButtons = [];
  let prev = 0;
  for (const p of sortedPages) {
    if (prev && p - prev > 1) {
      numButtons.push('<span class="pg-ellipsis">…</span>');
    }
    numButtons.push(`
      <button
        type="button"
        class="pg-num ${p === state.page ? 'active' : ''}"
        data-page="${p}"
        aria-current="${p === state.page ? 'page' : 'false'}"
      >
        ${p}
      </button>
    `);
    prev = p;
  }

  bar.hidden = false;
  bar.innerHTML = `
    <div class="pg-left">
      <button type="button" class="pg-nav-btn" data-page="${state.page - 1}" ${state.page <= 1 ? 'disabled' : ''}>
        ← Précédent
      </button>
    </div>
    <div class="pg-numbers">
      ${numButtons.join('')}
    </div>
    <div class="pg-right">
      <button type="button" class="pg-nav-btn" data-page="${state.page + 1}" ${state.page >= totalPages ? 'disabled' : ''}>
        Suivant →
      </button>
    </div>
  `;
}

function renderRoleRadarFallback(rankedCount) {
  const box = document.getElementById('role-radar-fallback');
  if (!box) return;

  const activeTerm = (state.filters.search || '').trim() || (state.filters.onlyForProfile ? (state.profile.targetRole || '').trim() : '');
  const shouldShow = Boolean(activeTerm && rankedCount <= 2 && !state.filters.onlySaved && !state.filters.showHidden);

  if (!shouldShow) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }

  const city = (state.profile.preferredCity || state.profile.city || '').trim() || 'Sénégal';
  const channels = getActiveRadarChannels().filter((c) =>
    ['coinafrique', 'expat-dakar', 'senjob', 'facebook-posts', 'google-jobs'].includes(c.id)
  );

  box.hidden = false;
  box.innerHTML = `
    <div class="role-radar-head">
      <div>
        <h3>Élargir la recherche en direct pour <span class="time-pill">${escapeHtml(activeTerm)}</span> (${escapeHtml(city)})</h3>
        <p>
          ${rankedCount === 0
            ? "Aucune offre locale pour ce métier n'est encore indexée aujourd'hui — lancez la recherche pré-remplie en 1 clic sur les grands sites et groupes sénégalais :"
            : "Peu d'offres locales indexées aujourd'hui pour ce métier — complétez en direct sur les portails et réseaux sénégalais :"}
        </p>
      </div>
    </div>
    <div class="role-radar-links">
      ${channels.map((ch) => `
        <a class="btn btn-outline btn-xs" href="${escapeHtml(ch.url)}" target="_blank" rel="noopener noreferrer">
          ${iconSvg(ch.icon || 'globe', 'icon', 14)}
          <span>${escapeHtml(ch.name.replace(/\s*\(Priorité #\d+\)/, ''))}</span>
          ${iconSvg('arrow-square-out', 'icon', 12)}
        </a>
      `).join('')}
    </div>
  `;
}

function renderJobsView() {
  const allJobs = getAllJobs();
  const personalized = isProfilePersonalized(state.profile);
  const hiddenIds = new Set(
    Object.entries(state.tracker)
      .filter(([, entry]) => normalizeTrackerEntry(entry).hidden)
      .map(([id]) => id)
  );

  if (!personalized && state.filters.onlyForProfile) {
    state.filters.onlyForProfile = false;
  }

  const visibleAll = allJobs.filter((j) => !hiddenIds.has(j.id));
  const visibleAllRanked = filterAndRankJobs(visibleAll, {}, state.profile);
  const profileMatches = personalized
    ? visibleAllRanked.filter((j) => j._analysis.matchesProfile)
    : visibleAllRanked;

  renderJobsSidebar(visibleAllRanked);
  renderTopCompanies(visibleAllRanked);

  let ranked = filterAndRankJobs(allJobs, state.filters, state.profile);
  if (state.filters.showHidden) {
    ranked = ranked.filter((j) => hiddenIds.has(j.id));
  } else {
    ranked = ranked.filter((j) => !hiddenIds.has(j.id));
  }

  if (state.filters.onlyFollowUp) {
    ranked = ranked.filter((j) => needsFollowUp(getTrackerEntry(j.id)));
  } else if (state.filters.onlySaved) {
    ranked = ranked.filter((j) => {
      const t = getTrackerEntry(j.id);
      return t.status !== 'none' || t.saved || t.applied || t.notes.trim().length > 0;
    });
  }

  // Follow-up banner
  const due = visibleAll.filter((j) => needsFollowUp(getTrackerEntry(j.id)));
  const fuBanner = document.getElementById('followup-banner');
  const fuText = document.getElementById('followup-banner-text');
  if (fuBanner && fuText) {
    fuBanner.hidden = due.length === 0;
    if (due.length > 0) {
      fuText.textContent = `Relance recommandée (J+5) : ${due.length} candidature${due.length > 1 ? 's' : ''} envoyée${due.length > 1 ? 's' : ''} sans mise à jour depuis 5 jours.`;
    }
  }

  // Scope pill counters & active states
  const trackedEntries = Object.values(state.tracker).map(normalizeTrackerEntry);
  const trackedCount = trackedEntries.filter((t) => !t.hidden && (t.status !== 'none' || t.saved || t.applied)).length;

  document.getElementById('scope-all-count').textContent = String(visibleAll.length);
  document.getElementById('scope-profile-count').textContent = String(personalized ? profileMatches.length : 0);
  document.getElementById('saved-count').textContent = String(trackedCount);
  const profileLabelEl = document.getElementById('scope-profile-label');
  if (profileLabelEl) {
    const roleTxt = (state.profile.targetRole || '').trim();
    profileLabelEl.textContent = personalized && roleTxt ? `Pour « ${roleTxt} »` : 'Pour mon profil';
  }

  const hiddenBtn = document.getElementById('btn-only-hidden');
  const hiddenCountEl = document.getElementById('hidden-count');
  if (hiddenBtn && hiddenCountEl) {
    hiddenCountEl.textContent = String(hiddenIds.size);
    hiddenBtn.hidden = hiddenIds.size === 0 && !state.filters.showHidden;
  }

  const isAllScope = !state.filters.onlyForProfile && !state.filters.onlySaved && !state.filters.showHidden && !state.filters.onlyFollowUp;
  document.getElementById('btn-scope-all').classList.toggle('active', isAllScope);
  document.getElementById('btn-scope-all').setAttribute('aria-pressed', String(isAllScope));
  document.getElementById('btn-scope-profile').classList.toggle('active', state.filters.onlyForProfile);
  document.getElementById('btn-scope-profile').setAttribute('aria-pressed', String(state.filters.onlyForProfile));
  document.getElementById('btn-only-saved').classList.toggle('active', state.filters.onlySaved);
  document.getElementById('btn-only-saved').setAttribute('aria-pressed', String(state.filters.onlySaved));
  if (hiddenBtn) {
    hiddenBtn.classList.toggle('active', state.filters.showHidden);
    hiddenBtn.setAttribute('aria-pressed', String(state.filters.showHidden));
  }

  // Page banner title
  const pageTitle = document.getElementById('jobs-page-title');
  const pageSub = document.getElementById('jobs-page-subtitle');
  if (pageTitle && pageSub) {
    if (state.filters.onlySaved) {
      pageTitle.textContent = 'Suivi & Favoris';
      pageSub.textContent = 'Retrouvez vos candidatures enregistrées, vos statuts CRM et vos notes privées.';
    } else if (state.filters.onlyForProfile && personalized) {
      pageTitle.textContent = `Offres — ${state.profile.targetRole || state.profile.name}`;
      pageSub.textContent = 'Sélection filtrée selon votre profil métier, vos secteurs et vos compétences.';
    } else if (state.filters.domain !== 'all') {
      pageTitle.textContent = getDomainLabel(state.filters.domain);
      pageSub.textContent = 'Offres vérifiées dans ce secteur au Sénégal et en télétravail.';
    } else {
      pageTitle.textContent = "Offres d'emploi";
      pageSub.textContent = 'Explorez toutes les opportunités actives au Sénégal et en télétravail, ou filtrez selon votre profil métier.';
    }
  }

  renderRoleRadarFallback(ranked.length);

  const grid = document.getElementById('jobs-grid');
  const empty = document.getElementById('empty-state');
  const countText = document.getElementById('results-count-text');

  if (ranked.length === 0) {
    if (countText) countText.textContent = '0 résultat';
    grid.innerHTML = '';
    empty.hidden = false;
    renderJobsPagination(0, 0);
    return;
  }

  const totalPages = Math.max(1, Math.ceil(ranked.length / PAGE_SIZE));
  if (state.page > totalPages) state.page = totalPages;
  const pageStart = (state.page - 1) * PAGE_SIZE;
  const pageSlice = ranked.slice(pageStart, pageStart + PAGE_SIZE);

  if (countText) {
    countText.textContent = `Affichage ${pageStart + 1}–${pageStart + pageSlice.length} sur ${ranked.length} résultats`;
  }

  empty.hidden = true;
  grid.innerHTML = pageSlice.map((job) => renderFigmaJobRowCard(job)).join('');
  renderJobsPagination(ranked.length, totalPages);
}

/* ----------------------------- PAGE 3 : FULL JOB DETAILS (Job Details.png) ----------------------------- */

function renderJobDetailPage(job, allRanked) {
  const container = document.getElementById('job-detail-page-body');
  if (!container) return;

  const { score, tier, education, skills, reasons, risk, salary, experience, ageDays, domains } = job._analysis;
  const tracked = getTrackerEntry(job.id);
  const followUpDue = needsFollowUp(tracked);
  const skillGap = computeSkillGap(skills, state.profile.customSkills || []);
  const interviewQs = generateInterviewQuestions(job, job._analysis);
  const safeUrl = sanitizeUrl(job.url);
  const directOfferUrl = isDirectOfferUrl(safeUrl) ? safeUrl : '';
  const mailtoApply = job.applyEmail
    ? `mailto:${encodeURIComponent(job.applyEmail)}?subject=${encodeURIComponent(`Candidature — ${job.title}`)}`
    : '';
  const primaryApplyUrl = directOfferUrl || mailtoApply || safeUrl;
  const share = buildShareLinks(job);

  let currentFormat = 'email';
  const getPitch = (fmt) => generateApplicationPitch(job, job._analysis, state.profile, fmt);
  let currentPitch = getPitch(currentFormat);

  const structured = formatStructuredDescription(job.description || job._summary);
  const primarySector = domains.length > 0 ? getDomainLabel(domains[0]) : 'Tous secteurs';
  const modeLabel = job.workMode === 'remote'
    ? '100% Télétravail'
    : job.workMode === 'hybrid'
      ? 'Hybride'
      : (job.contractType || 'Temps plein');

  const fullLinkPreview = renderLinkPreviewCard(job, {
    variant: 'full',
    showShare: true,
    showThumbnail: true,
    showViewStatus: true
  });

  const altSourcesHtml = Array.isArray(job.alternateSources) && job.alternateSources.length > 0
    ? `
      <div class="alt-sources-bar">
        <span>Également publiée sur :</span>
        ${job.alternateSources.map((alt) => `
          <a class="alt-source-link" href="${escapeHtml(sanitizeUrl(alt.url))}" target="_blank" rel="noopener noreferrer">
            <span>${escapeHtml(alt.source)}</span>
            ${iconSvg('arrow-square-out', 'icon', 12)}
          </a>
        `).join('')}
      </div>
    `
    : '';

  const vigilanceHtml = risk?.level === 'caution' && risk.flags?.length > 0
    ? `
      <div class="vigilance-box" role="note">
        <div class="vigilance-header">
          ${iconSvg('seal-check', 'icon', 16)}
          <span>Vigilance recommandée avant de postuler</span>
        </div>
        <ul class="vigilance-list">
          ${risk.flags.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
        </ul>
        <p class="vigilance-footnote">
          Ne payez jamais de frais de dossier ou de transfert Mobile Money pour accéder à un emploi.
        </p>
      </div>
    `
    : '';

  const whatsappDirectPhone = job.applyPhone ? job.applyPhone.replace(/[^0-9]/g, '') : '';
  const whatsappDirectUrl = whatsappDirectPhone.length >= 9
    ? `https://wa.me/${whatsappDirectPhone.startsWith('221') ? whatsappDirectPhone : `221${whatsappDirectPhone}`}?text=${encodeURIComponent(getPitch('whatsapp'))}`
    : '';

  // Related Jobs (3 offers in same primary sector)
  const relatedJobs = allRanked
    .filter((other) => other.id !== job.id && !getTrackerEntry(other.id).hidden)
    .sort((a, b) => {
      const aMatch = a._analysis.domains.some((d) => domains.includes(d)) ? 1 : 0;
      const bMatch = b._analysis.domains.some((d) => domains.includes(d)) ? 1 : 0;
      return (bMatch - aMatch) || (b._analysis.score - a._analysis.score);
    })
    .slice(0, 3);

  const allTags = Array.from(new Set([
    modeLabel,
    primarySector,
    ...(skills || []).slice(0, 5)
  ])).filter(Boolean);

  container.innerHTML = `
    <!-- Top Header Block (Exact Job Details.png Top) -->
    <div class="detail-header-card">
      <div class="job-row-top">
        <div class="job-badges-row">
          <span class="time-pill">${escapeHtml(formatAgeLabel(ageDays))}</span>
          <span class="score-pill">${escapeHtml(tier.label)} • ${score}/100</span>
          ${followUpDue ? '<span class="vigilance-pill">Relance J+5</span>' : ''}
          ${risk?.level === 'caution' ? '<span class="vigilance-pill">Vigilance</span>' : ''}
        </div>
        <div class="job-row-top-actions">
          <button
            type="button"
            id="btn-detail-bookmark"
            class="icon-action-btn ${tracked.saved ? 'active' : ''}"
            aria-label="${tracked.saved ? 'Retirer des favoris' : 'Ajouter aux favoris'}"
            aria-pressed="${Boolean(tracked.saved)}"
          >
            ${iconSvg('bookmark-simple', 'icon', 18)}
          </button>
          <button
            type="button"
            id="btn-detail-hide"
            class="icon-action-btn"
            aria-label="${tracked.hidden ? 'Restaurer cette offre' : 'Masquer cette offre'}"
            title="${tracked.hidden ? 'Restaurer cette offre' : 'Masquer cette offre'}"
          >
            ${iconSvg(tracked.hidden ? 'arrows-clockwise' : 'x', 'icon', 16)}
          </button>
        </div>
      </div>

      <div class="detail-title-row">
        <div class="company-logo-circle company-logo-lg" style="background:${getAvatarColor(job.company)}" aria-hidden="true">
          ${escapeHtml(getInitials(job.company))}
        </div>
        <div class="detail-title-copy">
          <h1>${escapeHtml(job.title)}</h1>
          <p class="detail-company-name">${escapeHtml(job.company || 'Recruteur')} • Source : ${escapeHtml(job.source)}</p>
        </div>
      </div>

      <div class="detail-header-bottom">
        <div class="job-meta-strip">
          <span class="job-meta-chip">${iconSvg('briefcase', 'icon', 17)}<span>${escapeHtml(primarySector)}</span></span>
          <span class="job-meta-chip">${iconSvg('clock', 'icon', 17)}<span>${escapeHtml(modeLabel)}</span></span>
          <span class="job-meta-chip">${iconSvg('graduation-cap', 'icon', 17)}<span>${escapeHtml(salary?.hasSalary ? salary.display : education.label)}</span></span>
          <span class="job-meta-chip">${iconSvg('map-pin', 'icon', 17)}<span>${escapeHtml(job.location || 'Dakar, Sénégal')}</span></span>
        </div>

        ${primaryApplyUrl ? `
          <a
            class="btn btn-teal detail-apply-cta"
            href="${escapeHtml(primaryApplyUrl)}"
            ${primaryApplyUrl.startsWith('mailto:') ? '' : 'target="_blank" rel="noopener noreferrer"'}
          >
            <span>Postuler maintenant</span>
            ${iconSvg('arrow-square-out', 'icon', 16)}
          </a>
        ` : ''}
      </div>
    </div>

    <!-- 2-Column Body (Left Content + Right Mint Sidebar Cards) -->
    <div class="detail-two-col">
      <!-- LEFT COLUMN -->
      <div class="detail-main-col">
        ${vigilanceHtml}
        ${fullLinkPreview}
        ${altSourcesHtml}

        <div class="detail-block">
          <h2>Description du poste</h2>
          <p class="detail-lead">${escapeHtml(job._summary)}</p>
          ${structured.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
        </div>

        ${structured.bullets.length > 0 ? `
          <div class="detail-block">
            <h2>Missions &amp; Points clés</h2>
            <ul class="check-list-teal">
              ${structured.bullets.map((b) => `
                <li>
                  ${iconSvg('check', 'icon', 16)}
                  <span>${escapeHtml(b)}</span>
                </li>
              `).join('')}
            </ul>
          </div>
        ` : ''}

        ${reasons.length > 0 ? `
          <div class="detail-block">
            <h2>Pourquoi cette opportunité se démarque</h2>
            <ul class="check-list-teal">
              ${reasons.map((r) => `
                <li>
                  ${iconSvg('check', 'icon', 16)}
                  <span>${escapeHtml(r)}</span>
                </li>
              `).join('')}
            </ul>
          </div>
        ` : ''}

        ${skills.length > 0 ? `
          <div class="detail-block">
            <div class="skill-gap-head">
              <h2 style="margin:0;">Compétences recherchées</h2>
              <span class="time-pill">${Math.round(skillGap.matchRatio * 100)}% aligné</span>
            </div>
            <div class="skill-gap-list">
              ${skillGap.matched.map((s) => `<span class="skill-matched">${iconSvg('check', 'icon', 13)}<span>${escapeHtml(s)}</span></span>`).join('')}
              ${skillGap.missing.map((s) => `<span class="skill-missing"><span>À préparer : ${escapeHtml(s)}</span></span>`).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Tags Mint Pills (Exact Figma Job Details) -->
        <div class="detail-block">
          <h3>Tags :</h3>
          <div class="detail-tags-row">
            ${allTags.map((t) => `<span class="time-pill">${escapeHtml(t)}</span>`).join('')}
          </div>
        </div>

        <!-- Share Job Row (Exact Figma Job Details) -->
        <div class="detail-share-row">
          <strong>Partager l'offre :</strong>
          <button
            type="button"
            class="share-circle-btn"
            data-action="copy-permalink"
            data-copy-url="${escapeHtml(share.permalink)}"
            title="Copier le permalien"
            aria-label="Copier le permalien"
          >
            ${iconSvg('copy', 'icon', 15)}
          </button>
          <a class="share-circle-btn" href="${escapeHtml(share.whatsappUrl)}" target="_blank" rel="noopener noreferrer" title="Partager sur WhatsApp" aria-label="Partager sur WhatsApp">
            ${iconSvg('paper-plane-tilt', 'icon', 15)}
          </a>
          <a class="share-circle-btn" href="${escapeHtml(share.linkedinUrl)}" target="_blank" rel="noopener noreferrer" title="Partager sur LinkedIn" aria-label="Partager sur LinkedIn">
            ${iconSvg('linkedin-logo', 'icon', 15)}
          </a>
        </div>

        <!-- Préparation Entretien (3 questions probables) -->
        <div class="detail-block">
          <h2>Préparation d'entretien (3 questions probables)</h2>
          <div class="interview-cards-stack">
            ${interviewQs.map((q, idx) => `
              <div class="interview-q-card">
                <div class="interview-q-top">
                  <span class="interview-q-num">0${idx + 1}</span>
                  <span class="interview-q-focus">${escapeHtml(q.focus)}</span>
                </div>
                <p class="interview-q-question">${escapeHtml(q.question)}</p>
                <p class="interview-q-tip">${escapeHtml(q.tip)}</p>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- RIGHT COLUMN (2 Mint Cards matching Job Details.png) -->
      <aside class="detail-side-col">
        <!-- Card 1 : Job Overview + Mini-CRM -->
        <div class="overview-card">
          <h3>Aperçu du poste</h3>
          <ul class="overview-list">
            <li>
              <span class="overview-icon">${iconSvg('briefcase', 'icon', 18)}</span>
              <div><strong>Poste</strong><span>${escapeHtml(job.title)}</span></div>
            </li>
            <li>
              <span class="overview-icon">${iconSvg('clock', 'icon', 18)}</span>
              <div><strong>Contrat &amp; Mode</strong><span>${escapeHtml(modeLabel)}</span></div>
            </li>
            <li>
              <span class="overview-icon">${iconSvg('cube', 'icon', 18)}</span>
              <div><strong>Secteur</strong><span>${escapeHtml(primarySector)}</span></div>
            </li>
            <li>
              <span class="overview-icon">${iconSvg('star', 'icon', 18)}</span>
              <div><strong>Expérience</strong><span>${escapeHtml(experience?.label || 'Non précisée')}</span></div>
            </li>
            <li>
              <span class="overview-icon">${iconSvg('graduation-cap', 'icon', 18)}</span>
              <div><strong>Diplôme</strong><span>${escapeHtml(education.label)}</span></div>
            </li>
            <li>
              <span class="overview-icon">${iconSvg('chart-bar', 'icon', 18)}</span>
              <div><strong>Rémunération</strong><span>${escapeHtml(salary?.hasSalary ? salary.display : 'Selon profil')}</span></div>
            </li>
            <li>
              <span class="overview-icon">${iconSvg('map-pin', 'icon', 18)}</span>
              <div><strong>Localisation</strong><span>${escapeHtml(job.location || 'Dakar, Sénégal')}</span></div>
            </li>
            <li>
              <span class="overview-icon">${iconSvg('calendar-blank', 'icon', 18)}</span>
              <div><strong>Date limite / Publication</strong><span>${escapeHtml(job.deadline || formatFrenchDate(job.publishedAt))}</span></div>
            </li>
            ${job.applyEmail ? `
              <li>
                <span class="overview-icon">${iconSvg('envelope-simple', 'icon', 18)}</span>
                <div><strong>Email direct</strong><span>${escapeHtml(job.applyEmail)}</span></div>
              </li>
            ` : ''}
            ${job.applyPhone ? `
              <li>
                <span class="overview-icon">${iconSvg('paper-plane-tilt', 'icon', 18)}</span>
                <div><strong>Téléphone / WhatsApp</strong><span>${escapeHtml(job.applyPhone)}</span></div>
              </li>
            ` : ''}
          </ul>

          <!-- Mini-CRM intégré -->
          <div class="overview-crm-divider"></div>
          <div class="overview-crm-box">
            <label for="detail-crm-status" class="form-label">Mon suivi (Mini-CRM)</label>
            <select id="detail-crm-status" class="form-control">
              ${CRM_STATUSES.map((st) => `
                <option value="${escapeHtml(st.id)}" ${tracked.status === st.id ? 'selected' : ''}>
                  ${escapeHtml(st.label)}
                </option>
              `).join('')}
            </select>

            <div class="crm-notes-head">
              <label for="detail-crm-notes" class="form-label" style="margin:0;">Notes privées</label>
              <span id="detail-crm-notes-hint" class="crm-saved-hint" hidden>Enregistré</span>
            </div>
            <textarea
              id="detail-crm-notes"
              class="form-control"
              rows="3"
              placeholder="Contact RH, date d'entretien, rappel..."
            >${escapeHtml(tracked.notes)}</textarea>
          </div>
        </div>

        <!-- Card 2 : Message de candidature prêt à envoyer (Style Send Us Message) -->
        <div class="pitch-sidebar-card">
          <h3>Message prêt à envoyer</h3>
          <p class="pitch-card-sub">Adapté automatiquement à votre profil métier.</p>

          <div class="pitch-tabs-teal" role="tablist" aria-label="Format du message">
            <button type="button" class="pitch-tab-btn active" data-pitch-format="email" role="tab" aria-selected="true">Email</button>
            <button type="button" class="pitch-tab-btn" data-pitch-format="whatsapp" role="tab" aria-selected="false">WhatsApp</button>
            <button type="button" class="pitch-tab-btn" data-pitch-format="linkedin" role="tab" aria-selected="false">LinkedIn</button>
          </div>

          <div id="pitch-meta-counter" class="pitch-counter">${currentPitch.length} caractères</div>
          <textarea id="pitch-content" class="form-control pitch-textarea" rows="8" aria-label="Message de candidature">${escapeHtml(currentPitch)}</textarea>

          <div class="pitch-card-actions">
            <button type="button" id="btn-copy-pitch" class="btn btn-teal" style="width:100%;">
              ${iconSvg('copy', 'icon', 15)}
              <span>Copier le message</span>
            </button>
            ${job.applyEmail ? `
              <a
                class="btn btn-outline btn-sm"
                style="width:100%;"
                href="mailto:${encodeURIComponent(job.applyEmail)}?subject=${encodeURIComponent(`Candidature — ${job.title}`)}&body=${encodeURIComponent(getPitch('email'))}"
              >
                ${iconSvg('envelope-simple', 'icon', 15)}
                <span>Envoyer par email</span>
              </a>
            ` : ''}
            ${whatsappDirectUrl ? `
              <a
                class="btn btn-outline btn-sm"
                style="width:100%;"
                href="${escapeHtml(whatsappDirectUrl)}"
                target="_blank"
                rel="noopener noreferrer"
              >
                ${iconSvg('paper-plane-tilt', 'icon', 15)}
                <span>WhatsApp recruteur</span>
              </a>
            ` : ''}
          </div>
        </div>
      </aside>
    </div>

    <!-- Related Jobs (Exact Figma Bottom Section) -->
    ${relatedJobs.length > 0 ? `
      <div class="related-jobs-section">
        <div class="related-jobs-head">
          <h2>Offres Similaires</h2>
          <p>D'autres opportunités vérifiées dans le même secteur d'activité.</p>
        </div>
        <div class="job-list-stack">
          ${relatedJobs.map((rj) => renderFigmaJobRowCard(rj)).join('')}
        </div>
      </div>
    ` : ''}
  `;

  // Bind Detail Page Events
  // Hide broken external ogImage thumbnails cleanly without inline onerror (CSP-safe)
  container.querySelectorAll('.lp-thumb-img').forEach((img) => {
    const hideThumb = () => {
      const wrap = img.closest('.lp-thumb-wrap');
      if (wrap) wrap.hidden = true;
    };
    img.addEventListener('error', hideThumb, { once: true });
    if (img.complete && img.naturalWidth === 0) hideThumb();
  });

  document.getElementById('btn-detail-bookmark')?.addEventListener('click', (ev) => {
    const cur = getTrackerEntry(job.id);
    const next = setTrackerPatch(job.id, { saved: !cur.saved });
    ev.currentTarget.classList.toggle('active', next.saved);
    ev.currentTarget.setAttribute('aria-pressed', String(next.saved));
    showNotice(next.saved ? 'Offre ajoutée aux favoris.' : 'Offre retirée des favoris.', 2400);
  });

  document.getElementById('btn-detail-hide')?.addEventListener('click', () => {
    const cur = getTrackerEntry(job.id);
    setTrackerPatch(job.id, { hidden: !cur.hidden });
    showNotice(!cur.hidden ? 'Offre masquée.' : 'Offre restaurée.', 3000);
    navigateToPage('jobs', { pushHistory: true });
  });

  document.getElementById('detail-crm-status')?.addEventListener('change', (ev) => {
    setTrackerPatch(job.id, { status: ev.target.value });
    showNotice('Statut de candidature mis à jour.', 2200);
  });

  const persistNotesNow = (val) => {
    setTrackerPatch(job.id, { notes: val });
    const hint = document.getElementById('detail-crm-notes-hint');
    if (hint) {
      hint.hidden = false;
      clearTimeout(persistNotesNow._timer);
      persistNotesNow._timer = setTimeout(() => { hint.hidden = true; }, 2200);
    }
  };
  const saveNotesDebounced = debounce(persistNotesNow, 160);
  const notesEl = document.getElementById('detail-crm-notes');
  notesEl?.addEventListener('input', (ev) => saveNotesDebounced(ev.target.value));
  notesEl?.addEventListener('blur', (ev) => persistNotesNow(ev.target.value));

  container.querySelectorAll('[data-pitch-format]').forEach((tab) => {
    tab.addEventListener('click', () => {
      currentFormat = tab.dataset.pitchFormat;
      currentPitch = getPitch(currentFormat);
      container.querySelectorAll('[data-pitch-format]').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      const contentEl = document.getElementById('pitch-content');
      const counterEl = document.getElementById('pitch-meta-counter');
      if (contentEl) contentEl.value = currentPitch;
      if (counterEl) {
        counterEl.textContent = currentFormat === 'linkedin'
          ? `${currentPitch.length} / 290 caractères (note LinkedIn)`
          : `${currentPitch.length} caractères`;
      }
    });
  });

  document.getElementById('btn-copy-pitch')?.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    const textToCopy = document.getElementById('pitch-content')?.value || currentPitch;
    const ok = await copyTextToClipboard(textToCopy);
    const span = btn.querySelector('span');
    if (span) {
      span.textContent = ok ? 'Message copié' : 'Sélectionnez le texte ci-dessus';
      setTimeout(() => { span.textContent = 'Copier le message'; }, 2200);
    }
  });
}

/* ----------------------------- PAGE 5 : SOCIAL RADAR ----------------------------- */

function getActiveRadarChannels() {
  const timeframe = state.filters.timeframe === 'all' ? 'week' : state.filters.timeframe;
  return buildSocialRadarChannels({
    query: state.filters.search,
    timeframe,
    targetRole: state.profile.targetRole || '',
    preferredCity: state.profile.preferredCity || state.profile.city || '',
    selectedDomains: state.profile.selectedDomains || []
  });
}

function renderSocialRadar() {
  const grid = document.getElementById('social-radar-grid');
  const subtitle = document.getElementById('radar-subtitle');
  if (!grid) return;

  const timeframe = state.filters.timeframe === 'all' ? 'week' : state.filters.timeframe;
  const channels = getActiveRadarChannels();
  const activeTerm = (state.filters.search || '').trim() || (state.profile.targetRole || '').trim();

  if (subtitle) {
    subtitle.textContent = activeTerm
      ? `Liens directs pré-filtrés pour « ${activeTerm} » sur Senjob, Expat-Dakar, EmploiSénégal, CoinAfrique, Google Jobs, Facebook, Instagram et LinkedIn.`
      : 'Chaque carte s’adapte automatiquement à votre métier actif. Copiez le lien ou lancez la recherche en un clic.';
  }

  grid.innerHTML = channels
    .map((ch) => renderRadarLinkPreview(ch, { query: activeTerm, timeframe }))
    .join('');
}

/* ----------------------------- PROFILE MODAL (3 TABS + MULTI-PROFILES) ----------------------------- */

function setActiveProfileTab(tabName) {
  state.activeProfileTab = ['metier', 'cv', 'sauvegarde'].includes(tabName) ? tabName : 'metier';
  document.querySelectorAll('.profile-tab[data-profile-tab]').forEach((btn) => {
    const active = btn.dataset.profileTab === state.activeProfileTab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  ['metier', 'cv', 'sauvegarde'].forEach((id) => {
    const panel = document.getElementById(`profile-panel-${id}`);
    if (panel) panel.hidden = id !== state.activeProfileTab;
  });
}

function renderSectorTilesInModal() {
  const container = document.getElementById('domain-chips');
  const countEl = document.getElementById('profile-sector-count');
  if (!container) return;

  const selected = new Set(state.profile.selectedDomains || []);
  const q = normalizeText(state.sectorFilterQuery || '');

  const visibleDomains = DOMAIN_CATALOG.filter((d) => {
    if (!q) return true;
    const hay = normalizeText(`${d.label} ${d.shortLabel} ${(d.titleKeywords || []).slice(0, 14).join(' ')}`);
    return hay.includes(q);
  });

  if (countEl) {
    countEl.textContent = `${selected.size} sélectionné${selected.size > 1 ? 's' : ''}`;
  }

  if (visibleDomains.length === 0) {
    container.innerHTML = '<div style="grid-column:1/-1;font-size:0.84rem;color:var(--muted);padding:8px 2px;">Aucun secteur ne correspond. Tapez votre métier libre dans le champ ci-dessus.</div>';
    return;
  }

  container.innerHTML = visibleDomains.map((d) => {
    const isActive = selected.has(d.id);
    return `
      <button
        type="button"
        class="sector-tile ${isActive ? 'active' : ''}"
        data-profile-domain="${escapeHtml(d.id)}"
        aria-pressed="${isActive}"
        title="${escapeHtml(d.label)}"
      >
        <span class="sector-tile-icon">${iconSvg(d.icon, 'icon', 16)}</span>
        <span class="sector-tile-label">${escapeHtml(d.shortLabel)}</span>
      </button>
    `;
  }).join('');
}

function renderProfileSummaryAndModal() {
  const personalized = isProfilePersonalized(state.profile);
  const role = (state.profile.targetRole || '').trim();
  const city = (state.profile.preferredCity || state.profile.city || '').trim();
  const domCount = (state.profile.selectedDomains || []).length;
  const skillCount = (state.profile.customSkills || []).length;

  // Header Profile button label
  const headerBtnLabel = document.getElementById('header-profile-btn-label');
  if (headerBtnLabel) {
    headerBtnLabel.textContent = personalized && role
      ? `Profil : ${role.slice(0, 16)}${role.length > 16 ? '…' : ''}`
      : 'Mon Profil';
  }

  // Homepage Dark CTA Pill & Summary
  const pillEl = document.getElementById('active-profile-pill');
  const summaryEl = document.getElementById('profile-summary-line');
  if (pillEl) {
    if (!personalized) {
      pillEl.textContent = 'Mode : Tous les métiers';
    } else {
      const parts = [role || state.profile.name || 'Profil actif', city].filter(Boolean);
      pillEl.textContent = `Profil actif : ${parts.join(' • ')}`;
    }
  }
  if (summaryEl) {
    summaryEl.textContent = !personalized
      ? 'Indiquez votre métier exact (ex : Boucher, Chauffeur, Comptable, WordPress) pour filtrer les offres, adapter vos messages de candidature et le Radar réseaux.'
      : `Calibrage actif : ${[role, domCount ? `${domCount} secteur(s)` : '', skillCount ? `${skillCount} compétence(s)` : '', city].filter(Boolean).join(' • ')}.`;
  }

  // Express inputs sync
  const expressRole = document.getElementById('express-role-input');
  const expressCity = document.getElementById('express-city-select');
  if (expressRole && document.activeElement !== expressRole) expressRole.value = role;
  if (expressCity) expressCity.value = SENEGAL_CITIES.includes(city) ? city : '';

  // Express presets pills
  const expressPresets = document.getElementById('express-presets-row');
  if (expressPresets) {
    const activePresetId = state.profile.presetId || (!personalized ? 'all' : '');
    expressPresets.innerHTML = PROFILE_PRESETS.map((preset) => {
      const active = activePresetId === preset.id;
      return `
        <button
          type="button"
          class="cta-preset-chip ${active ? 'active' : ''}"
          data-apply-preset="${escapeHtml(preset.id)}"
          aria-pressed="${active}"
        >
          ${escapeHtml(preset.shortLabel)}
        </button>
      `;
    }).join('');
  }

  // Modal Profile Switcher
  const switcherSelect = document.getElementById('profile-switcher-select');
  const deleteProfileBtn = document.getElementById('btn-delete-profile');
  if (switcherSelect) {
    const list = state.profilesStore.profiles || [];
    switcherSelect.innerHTML = list.map((p) => {
      const label = p.targetRole?.trim()
        ? `${p.name || p.targetRole}${p.name && p.name !== p.targetRole ? ` (${p.targetRole})` : ''}`
        : (p.name || 'Mon profil');
      return `<option value="${escapeHtml(p.id)}" ${p.id === state.profilesStore.activeProfileId ? 'selected' : ''}>${escapeHtml(label)}</option>`;
    }).join('');
    if (deleteProfileBtn) deleteProfileBtn.hidden = list.length <= 1;
  }

  // Modal Presets Grid (4-col uniform)
  const modalPresetsGrid = document.getElementById('modal-presets-grid');
  if (modalPresetsGrid) {
    const activePresetId = state.profile.presetId || (!personalized ? 'all' : '');
    modalPresetsGrid.innerHTML = PROFILE_PRESETS.map((preset) => {
      const active = activePresetId === preset.id;
      return `
        <button
          type="button"
          class="preset-tile ${active ? 'active' : ''}"
          data-apply-preset="${escapeHtml(preset.id)}"
          aria-pressed="${active}"
          title="${escapeHtml(preset.description)}"
        >
          ${iconSvg(getPresetIconName(preset.icon), 'icon', 15)}
          <span>${escapeHtml(preset.shortLabel)}</span>
        </button>
      `;
    }).join('');
  }

  const modalRoleInput = document.getElementById('profile-target-role');
  const modalCitySelect = document.getElementById('profile-preferred-city');
  if (modalRoleInput && document.activeElement !== modalRoleInput) modalRoleInput.value = role;
  if (modalCitySelect) modalCitySelect.value = SENEGAL_CITIES.includes(city) ? city : '';

  renderSectorTilesInModal();

  document.getElementById('profile-edu-mode').value = state.profile.educationMode || 'all';
  document.getElementById('toggle-certifs').checked = Boolean(state.profile.prioritizeCertifications);
  document.getElementById('toggle-polyvalence').checked = Boolean(state.profile.prioritizePolyvalence);

  const skillsEl = document.getElementById('custom-skills-list');
  const skills = state.profile.customSkills || [];
  skillsEl.innerHTML = skills.length > 0
    ? skills.map((s) => `
        <span class="skill-chip-rm">
          <span>${escapeHtml(s)}</span>
          <button type="button" data-remove-skill="${escapeHtml(s)}" aria-label="Retirer ${escapeHtml(s)}">
            ${iconSvg('x', 'icon', 12)}
          </button>
        </span>
      `).join('')
    : '<span style="font-size:0.82rem;color:var(--muted);">Aucune compétence ajoutée (ex. Boucherie, HACCP, Permis C, Excel, WordPress…).</span>';

  const fnEl = document.getElementById('profile-fullname');
  const phEl = document.getElementById('profile-phone');
  const pfEl = document.getElementById('profile-portfolio');
  if (fnEl && document.activeElement !== fnEl) fnEl.value = state.profile.fullName || '';
  if (phEl && document.activeElement !== phEl) phEl.value = state.profile.phone || '';
  if (pfEl && document.activeElement !== pfEl) pfEl.value = state.profile.portfolioUrl || '';
}

/* ----------------------------- Dropdown Population ----------------------------- */

function populateDropdowns() {
  const heroDom = document.getElementById('hero-domain-select');
  if (heroDom) {
    heroDom.innerHTML = '<option value="all">Choisir un secteur</option>'
      + DOMAIN_CATALOG.map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.shortLabel)}</option>`).join('');
    heroDom.value = state.filters.domain;
  }

  const cityOpts = SENEGAL_CITIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c || 'Toutes villes')}</option>`).join('');
  const exCity = document.getElementById('express-city-select');
  const mdCity = document.getElementById('profile-preferred-city');
  if (exCity) exCity.innerHTML = cityOpts;
  if (mdCity) mdCity.innerHTML = cityOpts;

  populateSourceDropdown();
}

function populateSourceDropdown() {
  const select = document.getElementById('filter-source');
  if (!select) return;
  const current = state.filters.source;
  const sources = Array.from(new Set(getAllJobs().map((j) => j.source).filter(Boolean))).sort();
  select.innerHTML = `<option value="all">Toutes les sources (${sources.length})</option>`
    + sources.map((src) => `<option value="${escapeHtml(src)}">${escapeHtml(src)}</option>`).join('');
  select.value = sources.includes(current) ? current : 'all';
}

/* ----------------------------- Accessible Modals ----------------------------- */

function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => el.offsetParent !== null);
}

function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (!state.activeModalId) state.lastFocusedElement = document.activeElement;
  state.activeModalId = id;
  el.hidden = false;
  document.body.style.overflow = 'hidden';
  if (id === 'modal-profile') renderProfileSummaryAndModal();
  requestAnimationFrame(() => {
    const dialog = el.querySelector('.modal-dialog');
    const focusables = dialog ? getFocusableElements(dialog) : [];
    if (focusables.length > 0) focusables[0].focus();
  });
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el || el.hidden) return;
  el.hidden = true;
  document.body.style.overflow = '';
  if (state.activeModalId === id) {
    state.activeModalId = null;
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === 'function') {
      state.lastFocusedElement.focus();
      state.lastFocusedElement = null;
    }
  }
}

/* ----------------------------- Importer & Live Link Preview ----------------------------- */

function updateLiveLinkPreview(urlInputId, textInputId, sourceId, companyId, previewWrapId) {
  const previewWrap = document.getElementById(previewWrapId);
  if (!previewWrap) return;
  const rawUrl = document.getElementById(urlInputId)?.value.trim() || '';
  const rawText = document.getElementById(textInputId)?.value || '';
  const detectedUrl = rawUrl || (rawText.match(/https?:\/\/[^\s)]+/) || [''])[0];
  const safe = sanitizeUrl(detectedUrl);

  if (!safe || safe.startsWith('mailto:')) {
    previewWrap.hidden = true;
    previewWrap.innerHTML = '';
    return;
  }

  const source = document.getElementById(sourceId)?.value || 'Facebook';
  const company = document.getElementById(companyId)?.value.trim() || '';
  previewWrap.hidden = false;
  previewWrap.innerHTML = renderLinkPreviewCard(
    { url: safe, source, company },
    { variant: 'compact', showShare: false, showThumbnail: false, showViewStatus: false }
  );
}

function handleImporterSubmit({ source, company, url, rawText, resetForm, previewId, closeAfter }) {
  const analyzed = analyzeRawJobPost(rawText, {
    source,
    company,
    url,
    profile: state.profile
  });

  state.importedJobs.unshift(analyzed);
  saveJson(STORAGE_KEYS.IMPORTED, state.importedJobs);
  resetForm();
  const pw = document.getElementById(previewId);
  if (pw) {
    pw.hidden = true;
    pw.innerHTML = '';
  }
  if (closeAfter) closeModal('modal-importer');
  populateSourceDropdown();
  showNotice(`Offre « ${analyzed.title} » analysée et ajoutée !`, 4000);
  openJobDetailPage(analyzed.id, { pushHistory: true });
}

/* ----------------------------- Preset & Filter Reset Helpers ----------------------------- */

function applyPresetToActiveProfile(presetId, { goToJobs = false } = {}) {
  const presetProfile = createProfileFromPreset(presetId);
  if (presetId === 'all') {
    persistActiveProfile({
      name: 'Explorer tous les métiers',
      presetId: 'all',
      isConfigured: false,
      targetRole: '',
      preferredCity: '',
      city: '',
      selectedDomains: [],
      customSkills: [],
      educationMode: 'all',
      prioritizePolyvalence: false
    });
    state.filters.onlyForProfile = false;
  } else {
    persistActiveProfile({
      name: presetProfile.name,
      presetId,
      isConfigured: true,
      targetRole: presetProfile.targetRole,
      selectedDomains: presetProfile.selectedDomains,
      customSkills: presetProfile.customSkills,
      educationMode: presetProfile.educationMode
    });
    state.filters.onlyForProfile = true;
  }

  state.page = 1;
  state.filters.domain = 'all';
  state.filters.onlySaved = false;
  state.filters.showHidden = false;
  renderProfileSummaryAndModal();
  renderHomeView();
  renderJobsView();
  renderSocialRadar();

  showNotice(
    presetId === 'all'
      ? 'Mode neutre activé : affichage de tous les secteurs.'
      : `Profil « ${presetProfile.name} » activé — offres, messages et Radar adaptés.`,
    4000
  );

  if (goToJobs) {
    navigateToPage('jobs', { pushHistory: true });
  }
}

function resetAllFilters() {
  state.page = 1;
  state.filters = {
    search: '',
    timeframe: 'all',
    domain: 'all',
    workMode: 'all',
    source: 'all',
    educationFilter: 'all',
    experienceFilter: 'all',
    sortBy: 'priority',
    onlyForProfile: false,
    onlySaved: false,
    onlyFollowUp: false,
    showHidden: false
  };
  renderJobsView();
  renderSocialRadar();
  updateBrowserUrl(true);
}

function handleExportCsv() {
  const rankedAll = filterAndRankJobs(getAllJobs(), {}, state.profile).map((job) => ({
    ...job,
    permalink: buildOfferPermalink(job.id)
  }));
  const csv = exportTrackerToCsv(rankedAll, state.tracker);
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length <= 1) {
    showNotice('Ajoutez au moins une offre aux favoris ou changez son statut avant d’exporter en CSV.', 4500);
    return;
  }
  const stamp = new Date().toISOString().slice(0, 10);
  triggerFileDownload(`door-waar-candidatures-${stamp}.csv`, csv, 'text/csv;charset=utf-8');
  showNotice(`Export CSV téléchargé (${lines.length - 1} offre(s) suivie(s)).`, 4000);
}

/* ----------------------------- Data Loading & Live Remote Sync ----------------------------- */

async function loadInitialData() {
  const parsed = parseUrlState();
  const params = new URLSearchParams(window.location.search);
  const requestedPage = params.get('page');

  if (parsed.hasFilters) {
    state.filters = { ...state.filters, ...parsed.filters };
  }

  try {
    const res = await fetch('./data/jobs.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.jobs = Array.isArray(data.jobs) ? data.jobs : [];
    state.meta = data.meta || null;

    if (state.meta?.updatedAt) {
      const upd = document.getElementById('meta-updated-label');
      if (upd) upd.textContent = `Mis à jour le ${formatFrenchDate(state.meta.updatedAt)}`;
    }
    if (Array.isArray(state.meta?.sources)) {
      const fSources = document.getElementById('footer-sources');
      if (fSources) {
        fSources.innerHTML = state.meta.sources
          .slice(0, 6)
          .map((s) => `<span class="footer-source-pill">${escapeHtml(s.name)} (${Number(s.count) || 0})</span>`)
          .join('');
      }
    }
  } catch (err) {
    showNotice('Impossible de charger data/jobs.json.', 6000);
    console.warn('Erreur de chargement data/jobs.json :', err);
  }

  populateDropdowns();
  renderProfileSummaryAndModal();
  renderHomeView();
  renderJobsView();
  renderSocialRadar();

  if (parsed.offerId) {
    openJobDetailPage(parsed.offerId, { pushHistory: false });
  } else if (requestedPage === 'jobs' || parsed.hasFilters) {
    navigateToPage('jobs', { pushHistory: false, scrollTop: false });
  } else if (requestedPage === 'about') {
    navigateToPage('about', { pushHistory: false, scrollTop: false });
  } else if (requestedPage === 'contact') {
    navigateToPage('contact', { pushHistory: false, scrollTop: false });
  } else {
    navigateToPage('home', { pushHistory: false, scrollTop: false });
  }
}

async function syncLivePublicApis() {
  const btn = document.getElementById('btn-home-live-sync');
  if (btn) btn.disabled = true;
  showNotice('Actualisation en direct des flux Remote (Remotive & Jobicy)...', 0);

  let added = 0;
  const existingUrls = new Set(getAllJobs().map((j) => j.url));
  const fetchers = [
    async () => {
      const r = await fetch('https://remotive.com/api/remote-jobs?limit=15', { signal: AbortSignal.timeout(9000) });
      if (!r.ok) return [];
      const json = await r.json();
      return (json.jobs || []).map((j) => ({
        id: `live-remotive-${j.id}`,
        title: j.title,
        company: j.company_name || 'Entreprise Remote',
        location: j.candidate_required_location || 'Remote Worldwide',
        region: 'international',
        workMode: 'remote',
        contractType: j.job_type === 'freelance' ? 'Freelance / Remote' : 'CDI Remote',
        source: 'Remotive (Live)',
        publishedAt: (j.publication_date || new Date().toISOString()).slice(0, 10),
        url: sanitizeUrl(j.url),
        description: String(j.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 600)
      }));
    },
    async () => {
      const r = await fetch('https://jobicy.com/api/v2/remote-jobs?count=12', { signal: AbortSignal.timeout(9000) });
      if (!r.ok) return [];
      const json = await r.json();
      return (json.jobs || []).map((j) => ({
        id: `live-jobicy-${j.id}`,
        title: j.jobTitle,
        company: j.companyName || 'Entreprise Remote',
        location: j.jobGeo || 'Remote Worldwide',
        region: 'international',
        workMode: 'remote',
        contractType: 'Remote International',
        source: 'Jobicy (Live)',
        publishedAt: (j.pubDate || new Date().toISOString()).slice(0, 10),
        url: sanitizeUrl(j.url),
        description: String(j.jobExcerpt || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 600)
      }));
    }
  ];

  for (const fn of fetchers) {
    try {
      const items = await fn();
      for (const item of items) {
        if (isDirectOfferUrl(item.url) && !existingUrls.has(item.url)) {
          state.jobs.unshift(item);
          existingUrls.add(item.url);
          added += 1;
        }
      }
    } catch {
      // Silently ignore offline/CORS issues
    }
  }

  if (btn) btn.disabled = false;
  populateSourceDropdown();
  renderHomeView();
  renderJobsView();

  showNotice(
    added > 0
      ? `${added} nouvelles offres Remote récupérées en direct.`
      : 'Catalogue à jour. Les portails sénégalais tous métiers sont actualisés automatiquement toutes les 6h.',
    4500
  );
}

/* ----------------------------- Event Bindings ----------------------------- */

function bindEvents() {
  bindLinkPreviewActions(document.body, (ok) => {
    if (ok) showNotice('Lien copié dans le presse-papiers.', 2400);
  });

  // Mobile header menu
  const nav = document.getElementById('main-nav');
  const menuBtn = document.getElementById('btn-mobile-menu');
  menuBtn?.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    menuBtn.setAttribute('aria-expanded', String(isOpen));
  });

  document.getElementById('btn-mobile-importer-nav')?.addEventListener('click', () => {
    nav?.classList.remove('is-open');
    menuBtn?.setAttribute('aria-expanded', 'false');
    openModal('modal-importer');
  });

  // Page navigation links (Header, Footer, Home CTAs)
  document.addEventListener('click', (e) => {
    const navTrigger = e.target.closest('[data-nav-page]');
    if (navTrigger) {
      e.preventDefault();
      nav?.classList.remove('is-open');
      menuBtn?.setAttribute('aria-expanded', 'false');
      navigateToPage(navTrigger.dataset.navPage, { pushHistory: true });
      return;
    }

    const footerDomain = e.target.closest('[data-footer-domain]');
    if (footerDomain) {
      e.preventDefault();
      state.page = 1;
      state.filters.domain = footerDomain.dataset.footerDomain;
      state.filters.onlyForProfile = false;
      state.filters.onlySaved = false;
      navigateToPage('jobs', { pushHistory: true });
      return;
    }

    const homeCat = e.target.closest('[data-home-category]');
    if (homeCat) {
      const type = homeCat.dataset.homeCategory;
      const val = homeCat.dataset.categoryValue;
      state.page = 1;
      state.filters.onlyForProfile = false;
      state.filters.onlySaved = false;
      if (type === 'domain') {
        state.filters.domain = val;
        if (state.filters.workMode === 'remote') state.filters.workMode = 'all';
      } else {
        state.filters.workMode = 'remote';
        state.filters.domain = 'all';
      }
      navigateToPage('jobs', { pushHistory: true });
      return;
    }

    const topSrc = e.target.closest('[data-filter-top-source]');
    if (topSrc) {
      state.page = 1;
      state.filters.source = topSrc.dataset.filterTopSource;
      state.filters.onlyForProfile = false;
      renderJobsView();
      window.scrollTo({ top: 180, behavior: 'smooth' });
      return;
    }

    const presetBtn = e.target.closest('[data-apply-preset]');
    if (presetBtn) {
      const fromModal = Boolean(presetBtn.closest('#modal-profile'));
      applyPresetToActiveProfile(presetBtn.dataset.applyPreset, { goToJobs: !fromModal && presetBtn.dataset.applyPreset !== 'all' });
      return;
    }

    // Delegated Job Row Card actions across Home, Jobs, and Related Jobs!
    const actionBtn = e.target.closest('[data-action]');
    if (actionBtn && !['copy-permalink', 'copy-url'].includes(actionBtn.dataset.action)) {
      const { action, jobId } = actionBtn.dataset;
      if (!jobId) return;
      if (action === 'open-detail') {
        openJobDetailPage(jobId, { pushHistory: true });
      } else if (action === 'toggle-save') {
        const cur = getTrackerEntry(jobId);
        setTrackerPatch(jobId, { saved: !cur.saved });
        renderHomeView();
        renderJobsView();
      } else if (action === 'toggle-hide') {
        const cur = getTrackerEntry(jobId);
        setTrackerPatch(jobId, { hidden: !cur.hidden });
        const remainingHidden = Object.values(state.tracker).filter((t) => normalizeTrackerEntry(t).hidden).length;
        if (state.filters.showHidden && remainingHidden === 0) state.filters.showHidden = false;
        renderHomeView();
        renderJobsView();
        showNotice(!cur.hidden ? 'Offre masquée.' : 'Offre restaurée.', 3000);
      } else if (action === 'delete-imported') {
        state.importedJobs = state.importedJobs.filter((j) => j.id !== jobId);
        saveJson(STORAGE_KEYS.IMPORTED, state.importedJobs);
        populateSourceDropdown();
        renderHomeView();
        renderJobsView();
        showNotice('Annonce importée supprimée.', 2800);
      }
    }
  });

  // Modals open buttons
  document.getElementById('nav-open-profile')?.addEventListener('click', () => openModal('modal-profile'));
  document.getElementById('btn-editorial-profile')?.addEventListener('click', () => openModal('modal-profile'));
  document.getElementById('footer-open-profile')?.addEventListener('click', () => openModal('modal-profile'));
  document.getElementById('btn-open-importer')?.addEventListener('click', () => openModal('modal-importer'));
  document.getElementById('btn-sidebar-importer')?.addEventListener('click', () => openModal('modal-importer'));
  document.getElementById('btn-home-live-sync')?.addEventListener('click', syncLivePublicApis);

  // Home Hero Search Form -> navigates to Jobs page with exact filters
  document.getElementById('hero-search-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.page = 1;
    state.filters.search = document.getElementById('hero-search-input').value.trim();
    state.filters.workMode = document.getElementById('hero-zone-select').value;
    state.filters.domain = document.getElementById('hero-domain-select').value;
    state.filters.onlyForProfile = false;
    state.filters.onlySaved = false;
    navigateToPage('jobs', { pushHistory: true });
  });

  // Home Expand 8 -> 16 Categories
  document.getElementById('btn-expand-categories')?.addEventListener('click', () => {
    state.categoriesExpanded = !state.categoriesExpanded;
    renderHomeView();
  });

  // Home Express Role Personalization Form
  document.getElementById('express-role-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const roleVal = document.getElementById('express-role-input').value.trim();
    const cityVal = document.getElementById('express-city-select').value;
    const inferred = roleVal ? detectDomains(roleVal, roleVal) : [];

    persistActiveProfile({
      name: roleVal || (cityVal ? `Emploi ${cityVal}` : 'Explorer tous les métiers'),
      presetId: '',
      targetRole: roleVal,
      preferredCity: cityVal,
      city: cityVal,
      selectedDomains: inferred.length > 0 ? inferred : state.profile.selectedDomains,
      isConfigured: Boolean(roleVal || cityVal || state.profile.selectedDomains.length > 0)
    });

    state.page = 1;
    state.filters.onlyForProfile = isProfilePersonalized(state.profile);
    state.filters.domain = 'all';
    state.filters.onlySaved = false;
    state.filters.showHidden = false;
    renderProfileSummaryAndModal();
    renderSocialRadar();

    showNotice(
      roleVal
        ? `Door Waar adapté pour « ${roleVal} »${cityVal ? ` (${cityVal})` : ''} !`
        : 'Profil mis à jour.',
      4000
    );
    navigateToPage('jobs', { pushHistory: true });
  });

  // Jobs Page Mobile Sidebar Toggle
  const mobileFilterBtn = document.getElementById('btn-mobile-filters-toggle');
  const sidebarPanel = document.getElementById('jobs-sidebar-panel');
  mobileFilterBtn?.addEventListener('click', () => {
    const isOpen = sidebarPanel.classList.toggle('is-mobile-open');
    mobileFilterBtn.setAttribute('aria-expanded', String(isOpen));
  });

  // Jobs Page Sidebar Filters
  const onSidebarSearch = debounce((val) => {
    state.page = 1;
    state.filters.search = val;
    renderJobsView();
    renderSocialRadar();
    updateBrowserUrl(true);
  }, 180);

  document.getElementById('jobs-search-input')?.addEventListener('input', (e) => onSidebarSearch(e.target.value));
  document.getElementById('filter-workmode')?.addEventListener('change', (e) => {
    state.page = 1;
    state.filters.workMode = e.target.value;
    renderJobsView();
    updateBrowserUrl(true);
  });
  document.getElementById('filter-source')?.addEventListener('change', (e) => {
    state.page = 1;
    state.filters.source = e.target.value;
    renderJobsView();
    updateBrowserUrl(true);
  });
  document.getElementById('filter-sort')?.addEventListener('change', (e) => {
    state.page = 1;
    state.filters.sortBy = e.target.value;
    renderJobsView();
    updateBrowserUrl(true);
  });

  document.getElementById('sidebar-categories-list')?.addEventListener('change', (e) => {
    if (e.target.name !== 'sidebar-domain') return;
    state.page = 1;
    state.filters.domain = e.target.value;
    state.filters.onlyForProfile = false;
    renderJobsView();
    updateBrowserUrl(true);
  });
  document.getElementById('btn-sidebar-more-cats')?.addEventListener('click', () => {
    state.sidebarCatsExpanded = !state.sidebarCatsExpanded;
    renderJobsView();
  });
  document.getElementById('sidebar-education-list')?.addEventListener('change', (e) => {
    if (e.target.name !== 'edu-filter') return;
    state.page = 1;
    state.filters.educationFilter = e.target.value;
    renderJobsView();
    updateBrowserUrl(true);
  });
  document.getElementById('sidebar-experience-list')?.addEventListener('change', (e) => {
    if (e.target.name !== 'sidebar-exp') return;
    state.page = 1;
    state.filters.experienceFilter = e.target.value;
    renderJobsView();
    updateBrowserUrl(true);
  });
  document.getElementById('sidebar-timeframe-list')?.addEventListener('change', (e) => {
    if (e.target.name !== 'sidebar-timeframe') return;
    state.page = 1;
    state.filters.timeframe = e.target.value;
    renderJobsView();
    renderSocialRadar();
    updateBrowserUrl(true);
  });
  document.getElementById('sidebar-tags-wrap')?.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-tag-search]');
    if (!chip) return;
    const term = chip.dataset.tagSearch;
    state.page = 1;
    state.filters.search = normalizeText(state.filters.search) === normalizeText(term) ? '' : term;
    state.filters.onlyForProfile = false;
    renderJobsView();
    renderSocialRadar();
    updateBrowserUrl(true);
  });

  document.getElementById('btn-sidebar-reset')?.addEventListener('click', resetAllFilters);
  document.getElementById('btn-clear-filters')?.addEventListener('click', resetAllFilters);

  // Jobs Page Scope Pills & Actions
  document.getElementById('btn-scope-all')?.addEventListener('click', () => {
    state.page = 1;
    state.filters.onlyForProfile = false;
    state.filters.onlySaved = false;
    state.filters.onlyFollowUp = false;
    state.filters.showHidden = false;
    renderJobsView();
  });
  document.getElementById('btn-scope-profile')?.addEventListener('click', () => {
    if (!isProfilePersonalized(state.profile)) {
      openModal('modal-profile');
      showNotice('Choisissez votre métier ou secteur pour activer la vue « Pour mon profil ».', 3800);
      return;
    }
    state.page = 1;
    state.filters.onlyForProfile = true;
    state.filters.onlySaved = false;
    state.filters.onlyFollowUp = false;
    state.filters.showHidden = false;
    renderJobsView();
  });
  document.getElementById('btn-only-saved')?.addEventListener('click', () => {
    state.page = 1;
    state.filters.onlySaved = !state.filters.onlySaved;
    state.filters.onlyForProfile = false;
    state.filters.onlyFollowUp = false;
    state.filters.showHidden = false;
    renderJobsView();
  });
  document.getElementById('btn-only-hidden')?.addEventListener('click', () => {
    state.page = 1;
    state.filters.showHidden = !state.filters.showHidden;
    state.filters.onlySaved = false;
    state.filters.onlyForProfile = false;
    renderJobsView();
  });
  document.getElementById('btn-filter-followups')?.addEventListener('click', () => {
    state.page = 1;
    state.filters.onlyFollowUp = !state.filters.onlyFollowUp;
    state.filters.onlySaved = false;
    state.filters.showHidden = false;
    renderJobsView();
  });
  document.getElementById('btn-share-search')?.addEventListener('click', async () => {
    const url = buildFilterPermalink(state.filters);
    const ok = await copyTextToClipboard(url);
    showNotice(ok ? 'Permalien de cette recherche copié !' : 'Copie impossible.', 3000);
  });
  document.getElementById('btn-export-csv')?.addEventListener('click', handleExportCsv);
  document.getElementById('btn-profile-export-csv')?.addEventListener('click', handleExportCsv);

  // Pagination
  document.getElementById('pagination-bar')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-page]');
    if (!btn || btn.disabled) return;
    const target = Number(btn.dataset.page);
    if (!Number.isFinite(target) || target < 1) return;
    state.page = target;
    renderJobsView();
    window.scrollTo({ top: 180, behavior: 'smooth' });
  });

  // Job Detail Back Button
  document.getElementById('btn-detail-back')?.addEventListener('click', () => {
    navigateToPage(state.previousPage === 'home' ? 'home' : 'jobs', { pushHistory: true });
  });

  // About Us FAQ Accordion
  document.getElementById('about-faq-list')?.addEventListener('click', (e) => {
    const trigger = e.target.closest('.faq-trigger');
    if (!trigger) return;
    const item = trigger.closest('.faq-item');
    const answer = item?.querySelector('.faq-answer');
    const circle = trigger.querySelector('.faq-toggle-circle');
    if (!item || !answer) return;

    const wasOpen = item.classList.contains('is-open');
    document.querySelectorAll('#about-faq-list .faq-item').forEach((other) => {
      other.classList.remove('is-open');
      const a = other.querySelector('.faq-answer');
      const t = other.querySelector('.faq-trigger');
      const c = other.querySelector('.faq-toggle-circle');
      if (a) a.hidden = true;
      if (t) t.setAttribute('aria-expanded', 'false');
      if (c) c.textContent = '+';
    });

    if (!wasOpen) {
      item.classList.add('is-open');
      answer.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      if (circle) circle.textContent = '×';
    }
  });

  // Contact / Radar inline Importer Form
  document.getElementById('c-imp-url')?.addEventListener('input', () =>
    updateLiveLinkPreview('c-imp-url', 'c-imp-text', 'c-imp-source', 'c-imp-company', 'contact-link-preview')
  );
  document.getElementById('c-imp-url')?.addEventListener('change', () =>
    updateLiveLinkPreview('c-imp-url', 'c-imp-text', 'c-imp-source', 'c-imp-company', 'contact-link-preview')
  );
  document.getElementById('c-imp-text')?.addEventListener('input', debounce(() =>
    updateLiveLinkPreview('c-imp-url', 'c-imp-text', 'c-imp-source', 'c-imp-company', 'contact-link-preview'), 150
  ));
  document.getElementById('contact-importer-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    handleImporterSubmit({
      source: document.getElementById('c-imp-source').value,
      company: document.getElementById('c-imp-company').value,
      url: document.getElementById('c-imp-url').value,
      rawText: document.getElementById('c-imp-text').value,
      resetForm: () => e.target.reset(),
      previewId: 'contact-link-preview',
      closeAfter: false
    });
  });

  // Quick Importer Modal Form
  document.getElementById('imp-url')?.addEventListener('input', () =>
    updateLiveLinkPreview('imp-url', 'imp-text', 'imp-source', 'imp-company', 'importer-link-preview')
  );
  document.getElementById('imp-url')?.addEventListener('change', () =>
    updateLiveLinkPreview('imp-url', 'imp-text', 'imp-source', 'imp-company', 'importer-link-preview')
  );
  document.getElementById('imp-text')?.addEventListener('input', debounce(() =>
    updateLiveLinkPreview('imp-url', 'imp-text', 'imp-source', 'imp-company', 'importer-link-preview'), 150
  ));
  document.getElementById('importer-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    handleImporterSubmit({
      source: document.getElementById('imp-source').value,
      company: document.getElementById('imp-company').value,
      url: document.getElementById('imp-url').value,
      rawText: document.getElementById('imp-text').value,
      resetForm: () => e.target.reset(),
      previewId: 'importer-link-preview',
      closeAfter: true
    });
  });

  // Profile Modal 3-Tab & Multi-Profile Events
  document.querySelectorAll('.profile-tab[data-profile-tab]').forEach((btn) => {
    btn.addEventListener('click', () => setActiveProfileTab(btn.dataset.profileTab));
  });

  document.getElementById('profile-switcher-select')?.addEventListener('change', (e) => {
    state.profilesStore = setActiveProfile(state.profilesStore, e.target.value);
    saveProfilesStore(STORAGE_KEYS.PROFILES, state.profilesStore);
    state.profile = syncProfileFields(getActiveProfile(state.profilesStore));
    state.filters.onlyForProfile = isProfilePersonalized(state.profile);
    renderProfileSummaryAndModal();
    renderHomeView();
    renderJobsView();
    renderSocialRadar();
  });

  document.getElementById('btn-new-profile')?.addEventListener('click', () => {
    const idx = (state.profilesStore.profiles?.length || 1) + 1;
    const fresh = createEmptyProfile(`Profil ${idx}`, { isConfigured: false, educationMode: 'all' });
    state.profilesStore = addNewProfile(state.profilesStore, fresh);
    saveProfilesStore(STORAGE_KEYS.PROFILES, state.profilesStore);
    state.profile = syncProfileFields(getActiveProfile(state.profilesStore));
    setActiveProfileTab('metier');
    renderProfileSummaryAndModal();
    document.getElementById('profile-target-role')?.focus();
    showNotice(`Nouveau profil « ${fresh.name} » créé.`, 3200);
  });

  document.getElementById('btn-delete-profile')?.addEventListener('click', () => {
    if ((state.profilesStore.profiles?.length || 0) <= 1) return;
    const removed = state.profile.name || 'ce profil';
    state.profilesStore = deleteProfile(state.profilesStore, state.profilesStore.activeProfileId);
    saveProfilesStore(STORAGE_KEYS.PROFILES, state.profilesStore);
    state.profile = syncProfileFields(getActiveProfile(state.profilesStore));
    state.filters.onlyForProfile = isProfilePersonalized(state.profile);
    renderProfileSummaryAndModal();
    renderHomeView();
    renderJobsView();
    renderSocialRadar();
    showNotice(`Profil « ${removed} » supprimé.`, 3200);
  });

  const syncModalRole = debounce((val) => {
    const clean = val.trim();
    const inferred = clean ? detectDomains(clean, clean) : [];
    const nextDomains = inferred.length > 0 && state.profile.selectedDomains.length === 0
      ? inferred
      : state.profile.selectedDomains;
    persistActiveProfile({
      targetRole: clean,
      presetId: '',
      selectedDomains: nextDomains,
      isConfigured: Boolean(clean || nextDomains.length > 0 || state.profile.customSkills.length > 0)
    });
    renderProfileSummaryAndModal();
    renderHomeView();
    renderJobsView();
    renderSocialRadar();
  }, 200);

  document.getElementById('profile-target-role')?.addEventListener('input', (e) => syncModalRole(e.target.value));
  document.getElementById('profile-preferred-city')?.addEventListener('change', (e) => {
    persistActiveProfile({ preferredCity: e.target.value, city: e.target.value });
    renderProfileSummaryAndModal();
    renderJobsView();
    renderSocialRadar();
  });

  document.getElementById('profile-sector-filter')?.addEventListener('input', (e) => {
    state.sectorFilterQuery = e.target.value;
    renderSectorTilesInModal();
  });
  document.getElementById('btn-clear-sectors')?.addEventListener('click', () => {
    persistActiveProfile({ selectedDomains: [], presetId: '' });
    renderProfileSummaryAndModal();
    renderHomeView();
    renderJobsView();
  });
  document.getElementById('domain-chips')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-profile-domain]');
    if (!btn) return;
    const id = btn.dataset.profileDomain;
    const set = new Set(state.profile.selectedDomains || []);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    const next = Array.from(set);
    persistActiveProfile({
      selectedDomains: next,
      presetId: '',
      isConfigured: Boolean(next.length > 0 || state.profile.targetRole.trim() || state.profile.customSkills.length > 0)
    });
    renderProfileSummaryAndModal();
    renderHomeView();
    renderJobsView();
  });

  document.getElementById('profile-edu-mode')?.addEventListener('change', (e) => {
    persistActiveProfile({ educationMode: e.target.value });
    renderHomeView();
    renderJobsView();
  });
  document.getElementById('toggle-certifs')?.addEventListener('change', (e) => {
    persistActiveProfile({ prioritizeCertifications: e.target.checked });
    renderJobsView();
  });
  document.getElementById('toggle-polyvalence')?.addEventListener('change', (e) => {
    persistActiveProfile({ prioritizePolyvalence: e.target.checked });
    renderJobsView();
  });

  document.getElementById('btn-apply-profile')?.addEventListener('click', () => {
    const roleVal = document.getElementById('profile-target-role')?.value.trim() || '';
    const fullName = document.getElementById('profile-fullname')?.value.trim() || '';
    const phone = document.getElementById('profile-phone')?.value.trim() || '';
    const portfolioUrl = sanitizeUrl(document.getElementById('profile-portfolio')?.value.trim() || '');
    const inferred = roleVal && state.profile.selectedDomains.length === 0 ? detectDomains(roleVal, roleVal) : state.profile.selectedDomains;

    persistActiveProfile({
      targetRole: roleVal,
      selectedDomains: inferred,
      fullName,
      phone,
      portfolioUrl,
      isConfigured: Boolean(roleVal || inferred.length > 0 || state.profile.customSkills.length > 0 || state.profile.preferredCity)
    });

    if (isProfilePersonalized(state.profile)) {
      state.filters.onlyForProfile = true;
      state.page = 1;
      navigateToPage('jobs', { pushHistory: true });
    } else {
      renderHomeView();
      renderJobsView();
    }
    renderProfileSummaryAndModal();
    renderSocialRadar();
  });

  const addSkill = () => {
    const input = document.getElementById('skill-input');
    const val = input.value.trim();
    if (!val) return;
    const current = state.profile.customSkills || [];
    if (!current.some((s) => s.toLowerCase() === val.toLowerCase())) {
      persistActiveProfile({ customSkills: [...current, val], isConfigured: true });
      renderProfileSummaryAndModal();
      renderJobsView();
    }
    input.value = '';
  };
  document.getElementById('btn-add-skill')?.addEventListener('click', addSkill);
  document.getElementById('skill-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addSkill();
    }
  });
  document.getElementById('btn-clear-skills')?.addEventListener('click', () => {
    persistActiveProfile({ customSkills: [] });
    renderProfileSummaryAndModal();
    renderJobsView();
  });
  document.getElementById('custom-skills-list')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove-skill]');
    if (!btn) return;
    persistActiveProfile({
      customSkills: (state.profile.customSkills || []).filter((s) => s !== btn.dataset.removeSkill)
    });
    renderProfileSummaryAndModal();
    renderJobsView();
  });

  document.getElementById('btn-analyze-cv')?.addEventListener('click', () => {
    const cvText = document.getElementById('cv-paste-input').value.trim();
    const resBox = document.getElementById('cv-analysis-result');
    if (cvText.length < 20) {
      resBox.hidden = false;
      resBox.textContent = 'Collez au moins quelques lignes de votre CV.';
      return;
    }
    const analysis = analyzeCandidateCvText(cvText);
    const mergedSkills = Array.from(new Set([...(state.profile.customSkills || []), ...analysis.skills]));
    const mergedDomains = analysis.domains.length > 0
      ? Array.from(new Set([...(state.profile.selectedDomains || []), ...analysis.domains]))
      : state.profile.selectedDomains;

    const patch = { customSkills: mergedSkills, selectedDomains: mergedDomains, isConfigured: true };
    if (analysis.targetRole && !state.profile.targetRole) patch.targetRole = analysis.targetRole;
    if (analysis.preferredCity && !state.profile.preferredCity) {
      patch.preferredCity = analysis.preferredCity;
      patch.city = analysis.preferredCity;
    }
    if (analysis.educationMode) patch.educationMode = analysis.educationMode;
    if (analysis.contact.fullName && !state.profile.fullName) patch.fullName = analysis.contact.fullName;
    if (analysis.contact.phone && !state.profile.phone) patch.phone = analysis.contact.phone;
    if (analysis.contact.portfolioUrl && !state.profile.portfolioUrl) patch.portfolioUrl = analysis.contact.portfolioUrl;

    persistActiveProfile(patch);
    renderProfileSummaryAndModal();
    renderHomeView();
    renderJobsView();
    renderSocialRadar();

    resBox.hidden = false;
    resBox.innerHTML = `
      <strong>${escapeHtml(analysis.summary)}</strong>
      ${analysis.skills.length > 0 ? `<div class="cv-detected-pills">${analysis.skills.map((sk) => `<span class="skill-matched">${escapeHtml(sk)}</span>`).join('')}</div>` : ''}
    `;
    showNotice('Profil calibré localement depuis votre CV.', 4000);
  });

  document.getElementById('btn-clear-cv')?.addEventListener('click', () => {
    document.getElementById('cv-paste-input').value = '';
    const resBox = document.getElementById('cv-analysis-result');
    if (resBox) {
      resBox.hidden = true;
      resBox.innerHTML = '';
    }
  });

  const saveIdentity = debounce(() => {
    persistActiveProfile({
      fullName: document.getElementById('profile-fullname').value.trim(),
      phone: document.getElementById('profile-phone').value.trim(),
      portfolioUrl: sanitizeUrl(document.getElementById('profile-portfolio').value.trim())
    });
  }, 200);
  ['profile-fullname', 'profile-phone', 'profile-portfolio'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', saveIdentity);
  });

  document.getElementById('btn-export-backup')?.addEventListener('click', () => {
    const json = exportWorkspaceBackup({
      profile: state.profile,
      tracker: state.tracker,
      importedJobs: state.importedJobs
    });
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(`door-waar-sauvegarde-${stamp}.json`, json, 'application/json;charset=utf-8');
    showNotice('Sauvegarde JSON téléchargée.', 3500);
  });

  document.getElementById('btn-import-backup')?.addEventListener('click', () => {
    document.getElementById('input-import-backup')?.click();
  });

  document.getElementById('input-import-backup')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const restored = parseWorkspaceBackup(text);
      persistActiveProfile(restored.profile);
      state.tracker = normalizeTrackerMap(restored.tracker);
      state.importedJobs = restored.importedJobs;
      saveJson(STORAGE_KEYS.TRACKER, state.tracker);
      saveJson(STORAGE_KEYS.IMPORTED, state.importedJobs);
      populateSourceDropdown();
      renderProfileSummaryAndModal();
      renderHomeView();
      renderJobsView();
      renderSocialRadar();
      showNotice('Sauvegarde restaurée avec succès !', 4000);
    } catch (err) {
      showNotice(err.message || 'Fichier de sauvegarde invalide.', 4500);
    }
  });

  document.getElementById('btn-reset-profile')?.addEventListener('click', () => {
    applyPresetToActiveProfile('all', { goToJobs: false });
    state.sectorFilterQuery = '';
    const filterEl = document.getElementById('profile-sector-filter');
    if (filterEl) filterEl.value = '';
    renderProfileSummaryAndModal();
  });

  // Modal Close & Focus Trap
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (!state.activeModalId) return;
    if (e.key === 'Escape') {
      closeModal(state.activeModalId);
      return;
    }
    if (e.key === 'Tab') {
      const modal = document.getElementById(state.activeModalId);
      const dialog = modal?.querySelector('.modal-dialog');
      if (!dialog) return;
      const focusables = getFocusableElements(dialog);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Browser Back / Forward History
  window.addEventListener('popstate', () => {
    const parsed = parseUrlState();
    const params = new URLSearchParams(window.location.search);
    const reqPage = params.get('page');
    if (parsed.offerId) {
      openJobDetailPage(parsed.offerId, { pushHistory: false });
    } else if (reqPage === 'jobs' || parsed.hasFilters) {
      if (parsed.hasFilters) state.filters = { ...state.filters, ...parsed.filters };
      navigateToPage('jobs', { pushHistory: false, scrollTop: false });
    } else if (reqPage === 'about') {
      navigateToPage('about', { pushHistory: false, scrollTop: false });
    } else if (reqPage === 'contact') {
      navigateToPage('contact', { pushHistory: false, scrollTop: false });
    } else {
      navigateToPage('home', { pushHistory: false, scrollTop: false });
    }
  });
}

/* ----------------------------- Bootstrap ----------------------------- */

bindEvents();
loadInitialData();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
