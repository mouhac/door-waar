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
  renderLinkPreviewCard,
  renderRadarLinkPreview,
  markOfferViewed,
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
  IMPORTED: 'doorwaar_imported_v2',
  THEME: 'doorwaar_theme_v1',
  VIEW_MODE: 'doorwaar_viewmode_v1'
};

const PAGE_SIZE = 12;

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
  '#3C65F5', '#0F8A5F', '#05264E', '#2563EB', '#0E7490', '#4338CA', '#B45309'
];

const initialStore = loadProfilesStore(STORAGE_KEYS.PROFILES, STORAGE_KEYS.LEGACY_PROFILE);

const state = {
  jobs: [],
  meta: null,
  profilesStore: initialStore,
  profile: syncProfileFields(getActiveProfile(initialStore)),
  tracker: normalizeTrackerMap(loadJson(STORAGE_KEYS.TRACKER, {})),
  importedJobs: loadJson(STORAGE_KEYS.IMPORTED, []),
  page: 1,
  viewMode: loadString(STORAGE_KEYS.VIEW_MODE, 'grid'),
  categoriesExpanded: false,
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

function loadString(key, fallback) {
  try {
    const val = localStorage.getItem(key);
    return val || fallback;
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

function saveString(key, value) {
  try {
    localStorage.setItem(key, String(value));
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
  // Update friendly display name when targetRole changes and name is generic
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

function showNotice(message, durationMs = 5000) {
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

function hasActiveFilters() {
  const f = state.filters;
  return Boolean(
    f.search.trim()
    || f.timeframe !== 'all'
    || f.domain !== 'all'
    || f.workMode !== 'all'
    || f.source !== 'all'
    || f.educationFilter !== 'all'
    || f.onlyForProfile
    || f.onlySaved
    || f.onlyFollowUp
    || f.showHidden
  );
}

function getPresetIconName(rawIcon) {
  return PRESET_ICON_MAP[rawIcon] || rawIcon || 'briefcase';
}

/* ----------------------------- Theme & View Mode ----------------------------- */

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  const btn = document.getElementById('btn-theme-toggle');
  if (btn) {
    btn.setAttribute('aria-pressed', String(isDark));
    btn.setAttribute('aria-label', isDark ? 'Passer en mode clair' : 'Passer en mode sombre');
    btn.setAttribute('title', isDark ? 'Mode clair' : 'Mode sombre');
    btn.innerHTML = isDark
      ? `<svg class="icon" width="18" height="18" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M120,40V16a8,8,0,0,1,16,0V40a8,8,0,0,1-16,0Zm72,88a64,64,0,1,1-64-64A64.07,64.07,0,0,1,192,128Zm-16,0a48,48,0,1,0-48,48A48.05,48.05,0,0,0,176,128ZM58.34,69.66A8,8,0,0,0,69.66,58.34l-16-16A8,8,0,0,0,42.34,53.66Zm0,116.68-16,16a8,8,0,0,0,11.32,11.32l16-16a8,8,0,0,0-11.32-11.32ZM192,72a8,8,0,0,0,5.66-2.34l16-16a8,8,0,0,0-11.32-11.32l-16,16A8,8,0,0,0,192,72Zm5.66,114.34a8,8,0,0,0-11.32,11.32l16,16a8,8,0,0,0,11.32-11.32ZM48,128a8,8,0,0,0-8-8H16a8,8,0,0,0,0,16H40A8,8,0,0,0,48,128Zm80,80a8,8,0,0,0-8,8v24a8,8,0,0,0,16,0V216A8,8,0,0,0,128,208Zm112-88H216a8,8,0,0,0,0,16h24a8,8,0,0,0,0-16Z"/></svg>`
      : `<svg class="icon" width="18" height="18" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M233.54,142.23a8,8,0,0,0-8-2,88.08,88.08,0,0,1-109.8-109.8,8,8,0,0,0-10-10,104.84,104.84,0,0,0-52.91,37A104,104,0,0,0,136,224a103.09,103.09,0,0,0,62.52-20.88,104.84,104.84,0,0,0,37-52.91A8,8,0,0,0,233.54,142.23ZM188.9,190.34A88,88,0,0,1,65.66,67.11a89,89,0,0,1,31.4-26A106,106,0,0,0,96,56,104.11,104.11,0,0,0,200,160a106,106,0,0,0,14.92-1.06A89,89,0,0,1,188.9,190.34Z"/></svg>`;
  }
}

function applyViewMode(mode) {
  state.viewMode = mode === 'list' ? 'list' : 'grid';
  saveString(STORAGE_KEYS.VIEW_MODE, state.viewMode);
  const grid = document.getElementById('jobs-grid');
  if (grid) grid.classList.toggle('is-list-view', state.viewMode === 'list');
  const btnGrid = document.getElementById('btn-view-grid');
  const btnList = document.getElementById('btn-view-list');
  if (btnGrid) {
    btnGrid.classList.toggle('active', state.viewMode === 'grid');
    btnGrid.setAttribute('aria-pressed', String(state.viewMode === 'grid'));
  }
  if (btnList) {
    btnList.classList.toggle('active', state.viewMode === 'list');
    btnList.setAttribute('aria-pressed', String(state.viewMode === 'list'));
  }
}

/* ----------------------------- URL / Permalink Sync ----------------------------- */

function syncUrlFromState(replace = true) {
  syncUrlState({
    offerId: state.openOfferId || '',
    filters: state.filters,
    replace
  });
}

function applyFiltersToControls() {
  document.getElementById('search-input').value = state.filters.search;
  document.getElementById('hero-domain-select').value = state.filters.domain;
  document.getElementById('hero-zone-select').value = state.filters.workMode;
  document.getElementById('filter-workmode').value = state.filters.workMode;
  document.getElementById('filter-education').value = state.filters.educationFilter;
  document.getElementById('filter-source').value = state.filters.source;
  document.getElementById('filter-sort').value = state.filters.sortBy;
  document.getElementById('btn-only-saved').setAttribute('aria-pressed', String(state.filters.onlySaved));
  document.getElementById('btn-only-hidden').setAttribute('aria-pressed', String(state.filters.showHidden));
  document.querySelectorAll('.tabs-bar .tab-btn[data-timeframe]').forEach((b) => {
    const active = b.dataset.timeframe === state.filters.timeframe && !state.filters.onlySaved && !state.filters.showHidden;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });
}

function hydrateStateFromUrl() {
  const parsed = parseUrlState();
  if (parsed.hasFilters) {
    state.filters = {
      ...state.filters,
      ...parsed.filters,
      onlyFollowUp: false,
      showHidden: false
    };
  }
  return parsed.offerId;
}

/* ----------------------------- Dropdowns & Static Options ----------------------------- */

function populateHeroDomainDropdown() {
  const select = document.getElementById('hero-domain-select');
  select.innerHTML = '<option value="all">Tous secteurs</option>'
    + DOMAIN_CATALOG.map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.label)}</option>`).join('');
  select.value = state.filters.domain;
}

function populateCitySelects() {
  const optionsHtml = SENEGAL_CITIES.map((c) => {
    const label = c === '' ? 'Toutes villes / zones' : c;
    return `<option value="${escapeHtml(c)}">${escapeHtml(label)}</option>`;
  }).join('');

  const expressCity = document.getElementById('express-city-select');
  const modalCity = document.getElementById('profile-preferred-city');
  if (expressCity) expressCity.innerHTML = optionsHtml;
  if (modalCity) modalCity.innerHTML = optionsHtml;
}

function populateSourceDropdown() {
  const select = document.getElementById('filter-source');
  const current = state.filters.source;
  const sources = Array.from(new Set(getAllJobs().map((j) => j.source).filter(Boolean))).sort();

  select.innerHTML = `<option value="all">Toutes les sources (${sources.length})</option>`
    + sources.map((src) => `<option value="${escapeHtml(src)}">${escapeHtml(src)}</option>`).join('');

  if (sources.includes(current)) {
    select.value = current;
  } else {
    state.filters.source = 'all';
  }
}

/* ----------------------------- Categories (Expandable 8 -> 16) ----------------------------- */

function renderCategories() {
  const container = document.getElementById('category-grid');
  const expandBtn = document.getElementById('btn-expand-categories');
  const visibleJobs = getAllJobs().filter((j) => !getTrackerEntry(j.id).hidden);
  const allRanked = filterAndRankJobs(visibleJobs, {}, state.profile);

  const domainCards = DOMAIN_CATALOG.map((domain) => {
    const count = allRanked.filter((j) => j._analysis.domains.includes(domain.id)).length;
    const active = state.filters.domain === domain.id;
    return {
      id: domain.id,
      count,
      active,
      html: `
        <button
          type="button"
          class="category-card ${active ? 'active' : ''}"
          data-category-type="domain"
          data-category-value="${escapeHtml(domain.id)}"
          aria-pressed="${active}"
        >
          <span class="category-icon">${iconSvg(domain.icon, 'icon', 24)}</span>
          <span class="category-info">
            <span class="category-title">${escapeHtml(domain.shortLabel)}</span>
            <span class="category-count">${count} offre${count > 1 ? 's' : ''}</span>
          </span>
        </button>
      `
    };
  });

  // Sort by count descending for initial collapsed view while keeping active sector visible
  const ordered = [...domainCards].sort((a, b) => (Number(b.active) - Number(a.active)) || (b.count - a.count));

  const remoteCount = allRanked.filter((j) => j.workMode === 'remote').length;
  const remoteActive = state.filters.workMode === 'remote' && state.filters.domain === 'all';
  const remoteCardHtml = `
    <button
      type="button"
      class="category-card ${remoteActive ? 'active' : ''}"
      data-category-type="remote"
      data-category-value="remote"
      aria-pressed="${remoteActive}"
    >
      <span class="category-icon">${iconSvg('globe-hemisphere-west', 'icon', 24)}</span>
      <span class="category-info">
        <span class="category-title">Télétravail &amp; Remote</span>
        <span class="category-count">${remoteCount} offre${remoteCount > 1 ? 's' : ''} à distance</span>
      </span>
    </button>
  `;

  const totalCount = ordered.length + 1;
  const displayed = state.categoriesExpanded
    ? [...ordered.map((c) => c.html), remoteCardHtml]
    : [...ordered.slice(0, 7).map((c) => c.html), remoteCardHtml];

  container.innerHTML = displayed.join('');

  if (expandBtn) {
    expandBtn.setAttribute('aria-expanded', String(state.categoriesExpanded));
    expandBtn.classList.toggle('is-expanded', state.categoriesExpanded);
    const span = expandBtn.querySelector('span');
    if (span) {
      span.textContent = state.categoriesExpanded
        ? 'Réduire la liste des secteurs'
        : `Voir tous les secteurs (${totalCount})`;
    }
  }
}

/* ----------------------------- Express Role Strip & Redesigned 3-Tab Profile Modal ----------------------------- */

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
    container.innerHTML = '<div style="grid-column:1/-1;font-size:0.84rem;color:var(--text-muted);padding:8px 2px;">Aucun secteur ne correspond à ce filtre. Utilisez le champ « Métier principal recherché » ci-dessus pour n’importe quel métier.</div>';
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

  // Express Strip active pill & description
  const pillEl = document.getElementById('active-profile-pill');
  const pillText = document.getElementById('active-profile-pill-text');
  const summaryEl = document.getElementById('profile-summary-line');

  if (pillEl && pillText) {
    pillEl.classList.toggle('is-neutral', !personalized);
    if (!personalized) {
      pillText.textContent = 'Mode : Tous les métiers';
    } else {
      const parts = [role || state.profile.name || 'Profil personnalisé', city].filter(Boolean);
      pillText.textContent = `Profil actif : ${parts.join(' • ')}`;
    }
  }

  if (summaryEl) {
    if (!personalized) {
      summaryEl.textContent = "Tapez n'importe quel métier (boucher, chauffeur, infirmier, comptable, développeur…) pour trier les offres, vos messages et le Radar selon votre profil.";
    } else {
      const pieces = [];
      if (role) pieces.push(`Métier : ${role}`);
      if (domCount > 0) pieces.push(`${domCount} secteur${domCount > 1 ? 's' : ''}`);
      if (skillCount > 0) pieces.push(`${skillCount} compétence${skillCount > 1 ? 's' : ''}`);
      if (city) pieces.push(`Zone : ${city}`);
      summaryEl.textContent = `Calibrage actif — ${pieces.join(' • ')}. Les offres, messages de candidature et liens Radar s'adaptent automatiquement.`;
    }
  }

  // Sync Express inputs
  const expressRoleInput = document.getElementById('express-role-input');
  const expressCitySelect = document.getElementById('express-city-select');
  if (expressRoleInput && document.activeElement !== expressRoleInput) {
    expressRoleInput.value = role;
  }
  if (expressCitySelect) {
    expressCitySelect.value = SENEGAL_CITIES.includes(city) ? city : '';
  }

  // Express Presets Row
  const expressPresets = document.getElementById('express-presets-row');
  if (expressPresets) {
    const activePresetId = state.profile.presetId || (!personalized ? 'all' : '');
    expressPresets.innerHTML = '<span class="role-presets-label">Accès rapide :</span>'
      + PROFILE_PRESETS.map((preset) => {
        const isActive = activePresetId === preset.id;
        return `
          <button
            type="button"
            class="role-preset-pill ${isActive ? 'active' : ''}"
            data-apply-preset="${escapeHtml(preset.id)}"
            aria-pressed="${isActive}"
          >
            ${iconSvg(getPresetIconName(preset.icon), 'icon', 14)}
            <span>${escapeHtml(preset.shortLabel)}</span>
          </button>
        `;
      }).join('');
  }

  // Modal Profile Switcher Select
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
    if (deleteProfileBtn) {
      deleteProfileBtn.hidden = list.length <= 1;
    }
  }

  // Modal Presets Grid (4-col uniform)
  const modalPresetsGrid = document.getElementById('modal-presets-grid');
  if (modalPresetsGrid) {
    const activePresetId = state.profile.presetId || (!personalized ? 'all' : '');
    modalPresetsGrid.innerHTML = PROFILE_PRESETS.map((preset) => {
      const isActive = activePresetId === preset.id;
      return `
        <button
          type="button"
          class="preset-tile ${isActive ? 'active' : ''}"
          data-apply-preset="${escapeHtml(preset.id)}"
          aria-pressed="${isActive}"
          title="${escapeHtml(preset.description)}"
        >
          ${iconSvg(getPresetIconName(preset.icon), 'icon', 15)}
          <span>${escapeHtml(preset.shortLabel)}</span>
        </button>
      `;
    }).join('');
  }

  // Modal Tab 1 fields
  const modalRoleInput = document.getElementById('profile-target-role');
  const modalCitySelect = document.getElementById('profile-preferred-city');
  if (modalRoleInput && document.activeElement !== modalRoleInput) {
    modalRoleInput.value = role;
  }
  if (modalCitySelect) {
    modalCitySelect.value = SENEGAL_CITIES.includes(city) ? city : '';
  }

  renderSectorTilesInModal();

  document.getElementById('profile-edu-mode').value = state.profile.educationMode || 'all';
  document.getElementById('toggle-certifs').checked = Boolean(state.profile.prioritizeCertifications);
  document.getElementById('toggle-polyvalence').checked = Boolean(state.profile.prioritizePolyvalence);

  // Modal Tab 2 skills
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
    : '<span style="font-size:0.8rem;color:var(--text-muted);">Aucune compétence ajoutée pour le moment (ex. Boucherie, HACCP, Permis C, Excel, WordPress…).</span>';

  // Modal Tab 3 identity
  const fnEl = document.getElementById('profile-fullname');
  const phEl = document.getElementById('profile-phone');
  const pfEl = document.getElementById('profile-portfolio');
  if (fnEl && document.activeElement !== fnEl) fnEl.value = state.profile.fullName || '';
  if (phEl && document.activeElement !== phEl) phEl.value = state.profile.phone || '';
  if (pfEl && document.activeElement !== pfEl) pfEl.value = state.profile.portfolioUrl || '';
}

/* ----------------------------- Social Radar & Targeted Fallback ----------------------------- */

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
  const timeframe = state.filters.timeframe === 'all' ? 'week' : state.filters.timeframe;
  const channels = getActiveRadarChannels();
  const activeTerm = (state.filters.search || '').trim() || (state.profile.targetRole || '').trim();

  if (subtitle) {
    subtitle.textContent = activeTerm
      ? `Liens directs pré-filtrés pour « ${activeTerm} » sur Senjob, Expat-Dakar, EmploiSénégal, CoinAfrique, Google Jobs, Facebook, Instagram et LinkedIn.`
      : 'Chaque lien s’adapte automatiquement à votre métier ou recherche active. Copiez ou ouvrez en un clic sur les 8 portails et réseaux clés.';
  }

  grid.innerHTML = channels
    .map((ch) => renderRadarLinkPreview(ch, { query: activeTerm, timeframe }))
    .join('');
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
      <div class="role-radar-icon" aria-hidden="true">
        ${iconSvg('magnifying-glass', 'icon', 20)}
      </div>
      <div class="role-radar-copy">
        <h3 class="role-radar-title">
          Élargir la recherche en direct pour <span class="role-radar-role-chip">${escapeHtml(activeTerm)}</span> (${escapeHtml(city)})
        </h3>
        <p class="role-radar-desc">
          ${rankedCount === 0
            ? "Aucune offre locale pour ce métier n'est encore indexée aujourd'hui dans la base, mais vous pouvez lancer la recherche pré-remplie en 1 clic sur les grands sites et groupes sénégalais :"
            : "Peu d'offres locales indexées pour ce métier aujourd'hui — accédez aussi aux résultats en direct sur les portails et réseaux sénégalais :"}
        </p>
      </div>
    </div>
    <div class="role-radar-links">
      ${channels.map((ch) => `
        <a
          class="lp-btn lp-btn-outline role-radar-btn"
          href="${escapeHtml(ch.url)}"
          target="_blank"
          rel="noopener noreferrer"
        >
          ${iconSvg(ch.icon || 'globe', 'icon', 14)}
          <span>${escapeHtml(ch.name.replace(/\s*\(Priorité #\d+\)/, ''))}</span>
          ${iconSvg('arrow-square-out', 'icon', 13)}
        </a>
      `).join('')}
    </div>
  `;
}

/* ----------------------------- Pagination & Follow-Up Banner ----------------------------- */

function renderPagination(totalItems, totalPages) {
  const bar = document.getElementById('pagination-bar');
  if (!bar) return;

  if (totalPages <= 1) {
    bar.hidden = true;
    bar.innerHTML = '';
    return;
  }

  const start = (state.page - 1) * PAGE_SIZE + 1;
  const end = Math.min(totalItems, state.page * PAGE_SIZE);

  // Compact page window when many pages exist (up to 450 jobs = 38 pages)
  const pageButtons = [];
  const windowPages = new Set([1, totalPages, state.page - 1, state.page, state.page + 1]);
  const sortedPages = Array.from(windowPages).filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);

  let prev = 0;
  for (const p of sortedPages) {
    if (prev && p - prev > 1) {
      pageButtons.push('<span class="pagination-info" style="padding:0 4px;">…</span>');
    }
    pageButtons.push(`
      <button
        type="button"
        class="pagination-btn ${p === state.page ? 'active' : ''}"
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
    <span class="pagination-info">
      Affichage <strong>${start}–${end}</strong> sur <strong>${totalItems}</strong> offres
    </span>
    <div class="pagination-controls">
      <button type="button" class="pagination-btn" data-page="${state.page - 1}" ${state.page <= 1 ? 'disabled' : ''}>
        Précédent
      </button>
      ${pageButtons.join('')}
      <button type="button" class="pagination-btn" data-page="${state.page + 1}" ${state.page >= totalPages ? 'disabled' : ''}>
        Suivant
      </button>
    </div>
  `;
}

function renderFollowUpBanner(allJobs) {
  const banner = document.getElementById('followup-banner');
  const textEl = document.getElementById('followup-banner-text');
  if (!banner || !textEl) return;

  const due = allJobs.filter((j) => needsFollowUp(getTrackerEntry(j.id)));
  if (due.length === 0) {
    banner.hidden = true;
    return;
  }

  banner.hidden = false;
  textEl.textContent = `Relance recommandée (J+5) : ${due.length} candidature${due.length > 1 ? 's' : ''} envoyée${due.length > 1 ? 's' : ''} sans mise à jour depuis 5 jours ou plus.`;
}

/* ----------------------------- Main Jobs Rendering ----------------------------- */

function renderJobs() {
  const allJobs = getAllJobs();
  const personalized = isProfilePersonalized(state.profile);
  const hiddenIds = new Set(
    Object.entries(state.tracker)
      .filter(([, entry]) => normalizeTrackerEntry(entry).hidden)
      .map(([id]) => id)
  );

  // If user is not personalized, don't trap them in onlyForProfile
  if (!personalized && state.filters.onlyForProfile) {
    state.filters.onlyForProfile = false;
  }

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

  // Global stats & scope counts (excluding hidden)
  const visibleAll = allJobs.filter((j) => !hiddenIds.has(j.id));
  const allRanked = filterAndRankJobs(visibleAll, {}, state.profile);
  const profileMatches = personalized
    ? allRanked.filter((j) => j._analysis.matchesProfile)
    : allRanked;
  const topCount = allRanked.filter((j) => j._analysis.score >= 82).length;
  const accessibleCount = allRanked.filter(
    (j) => j._analysis.education.level !== 'master' || j._analysis.education.certificationsAccepted
  ).length;
  const trackedEntries = Object.values(state.tracker).map(normalizeTrackerEntry);
  const trackedCount = trackedEntries.filter((t) => !t.hidden && (t.status !== 'none' || t.saved || t.applied)).length;
  const appliedCount = trackedEntries.filter((t) => !t.hidden && t.applied).length;

  document.getElementById('stat-total').textContent = String(visibleAll.length);
  document.getElementById('stat-top').textContent = String(personalized ? profileMatches.length : topCount);
  const topLabel = document.getElementById('stat-top-label');
  if (topLabel) topLabel.textContent = personalized ? 'Pour mon profil' : 'Meilleures offres';
  document.getElementById('stat-accessible').textContent = String(accessibleCount);
  document.getElementById('stat-applied').textContent = String(appliedCount);
  document.getElementById('saved-count').textContent = String(trackedCount);
  document.getElementById('results-count-badge').textContent = `${ranked.length} offre${ranked.length > 1 ? 's' : ''}`;
  document.getElementById('btn-reset-filters-inline').hidden = !hasActiveFilters();

  // Update Scope Switcher
  const btnScopeAll = document.getElementById('btn-scope-all');
  const btnScopeProfile = document.getElementById('btn-scope-profile');
  const scopeAllCount = document.getElementById('scope-all-count');
  const scopeProfileCount = document.getElementById('scope-profile-count');
  const scopeProfileLabel = document.getElementById('scope-profile-label');
  if (scopeAllCount) scopeAllCount.textContent = String(visibleAll.length);
  if (scopeProfileCount) scopeProfileCount.textContent = String(personalized ? profileMatches.length : 0);
  if (scopeProfileLabel) {
    const roleTxt = (state.profile.targetRole || '').trim();
    scopeProfileLabel.textContent = personalized && roleTxt
      ? `Pour « ${roleTxt} »`
      : 'Pour mon profil';
  }
  if (btnScopeAll && btnScopeProfile) {
    btnScopeAll.classList.toggle('active', !state.filters.onlyForProfile);
    btnScopeAll.setAttribute('aria-pressed', String(!state.filters.onlyForProfile));
    btnScopeProfile.classList.toggle('active', state.filters.onlyForProfile);
    btnScopeProfile.setAttribute('aria-pressed', String(state.filters.onlyForProfile));
  }

  const hiddenBtn = document.getElementById('btn-only-hidden');
  const hiddenCountEl = document.getElementById('hidden-count');
  if (hiddenBtn && hiddenCountEl) {
    hiddenCountEl.textContent = String(hiddenIds.size);
    hiddenBtn.hidden = hiddenIds.size === 0 && !state.filters.showHidden;
  }

  renderFollowUpBanner(visibleAll);

  const resultsTitle = document.getElementById('results-title');
  const resultsSubtitle = document.getElementById('results-subtitle');
  if (state.filters.showHidden) {
    resultsTitle.textContent = 'Offres masquées';
    resultsSubtitle.textContent = 'Vous pouvez restaurer ces offres à tout moment dans votre fil principal.';
  } else if (state.filters.onlyFollowUp) {
    resultsTitle.textContent = 'Candidatures à relancer (J+5)';
    resultsSubtitle.textContent = 'Ces candidatures ont été envoyées il y a au moins 5 jours : pensez à un court message de suivi.';
  } else if (state.filters.onlySaved) {
    resultsTitle.textContent = 'Suivi & Favoris (Mini-CRM)';
    resultsSubtitle.textContent = 'Retrouvez toutes vos offres enregistrées, vos statuts de candidature et vos notes.';
  } else if (state.filters.onlyForProfile && personalized) {
    const roleLabel = (state.profile.targetRole || '').trim() || state.profile.name || 'mon profil';
    resultsTitle.textContent = `Offres pour « ${roleLabel} »`;
    resultsSubtitle.textContent = 'Sélection personnalisée selon votre métier, vos secteurs et vos compétences. Basculez sur « Toutes les offres » à tout moment.';
  } else if (state.filters.domain !== 'all') {
    const activeDomain = DOMAIN_CATALOG.find((d) => d.id === state.filters.domain);
    resultsTitle.textContent = activeDomain ? `Offres — ${activeDomain.label}` : 'Offres du jour';
    resultsSubtitle.textContent = `Affichage strict des offres du secteur « ${activeDomain?.label || state.filters.domain} ».`;
  } else if (state.filters.workMode === 'remote') {
    resultsTitle.textContent = 'Offres — Télétravail & Remote';
    resultsSubtitle.textContent = 'Postes 100% à distance accessibles depuis le Sénégal et à l’international.';
  } else {
    resultsTitle.textContent = 'Offres du jour';
    resultsSubtitle.textContent = personalized
      ? 'Toutes les offres actives, classées avec vos meilleurs matchs métier en priorité.'
      : 'Toutes les offres vérifiées tous secteurs au Sénégal et en télétravail — tapez votre métier ci-dessus pour les personnaliser.';
  }

  renderRoleRadarFallback(ranked.length);

  const grid = document.getElementById('jobs-grid');
  const empty = document.getElementById('empty-state');

  if (ranked.length === 0) {
    grid.innerHTML = '';
    empty.hidden = false;
    renderPagination(0, 0);
    return;
  }

  const totalPages = Math.max(1, Math.ceil(ranked.length / PAGE_SIZE));
  if (state.page > totalPages) state.page = totalPages;
  const pageStart = (state.page - 1) * PAGE_SIZE;
  const pageSlice = ranked.slice(pageStart, pageStart + PAGE_SIZE);

  empty.hidden = true;
  grid.innerHTML = pageSlice.map((job, idx) => renderJobCard(job, pageStart + idx)).join('');
  renderPagination(ranked.length, totalPages);
}

function renderIntelBadges(job, analysis) {
  const badges = [];
  if (analysis.salary?.hasSalary && analysis.salary.display) {
    badges.push(`<span class="intel-badge badge-salary">${escapeHtml(analysis.salary.display)}</span>`);
  }
  if (analysis.experience && analysis.experience.id !== 'non-precise') {
    badges.push(
      `<span class="intel-badge badge-experience badge-exp-${escapeHtml(analysis.experience.id)}">${escapeHtml(analysis.experience.label)}</span>`
    );
  }
  if (typeof analysis.daysUntilDeadline === 'number') {
    if (analysis.daysUntilDeadline < 0) {
      badges.push('<span class="intel-badge badge-deadline-expired">Date limite dépassée</span>');
    } else if (analysis.daysUntilDeadline <= 7) {
      const label = analysis.daysUntilDeadline === 0
        ? "Expire aujourd'hui"
        : `Expire dans ${analysis.daysUntilDeadline} j`;
      badges.push(`<span class="intel-badge badge-deadline-urgent">${escapeHtml(label)}</span>`);
    }
  }
  if (typeof analysis.breakdown?.semanticMatch === 'number') {
    badges.push(`<span class="intel-badge badge-hf-ai">IA ${Math.round(analysis.breakdown.semanticMatch)}%</span>`);
  }
  if (analysis.risk?.level === 'caution') {
    badges.push('<span class="vigilance-badge">Vigilance</span>');
  }
  return badges.length > 0 ? `<div class="job-intel-badges">${badges.join('')}</div>` : '';
}

function renderJobCard(job, index) {
  const { score, skills, education, ageDays, reasons } = job._analysis;
  const tracked = getTrackerEntry(job.id);
  const statusMeta = getCrmStatusMeta(tracked.status);
  const followUpDue = needsFollowUp(tracked);
  const safeUrl = sanitizeUrl(job.url);
  const directOfferUrl = isDirectOfferUrl(safeUrl) ? safeUrl : '';
  const mailtoHref = job.applyEmail
    ? `mailto:${encodeURIComponent(job.applyEmail)}?subject=${encodeURIComponent(`Candidature — ${job.title}`)}`
    : '';
  const applyHref = directOfferUrl || mailtoHref || safeUrl;
  const applyLabel = directOfferUrl ? 'Postuler' : mailtoHref ? 'Email' : 'Voir';

  const matchClass = score >= 84 ? 'match-top' : score >= 72 ? 'match-high' : 'match-good';
  const isStrictMaster = education.level === 'master' && !education.certificationsAccepted;
  const eduText = isStrictMaster
    ? 'Master requis'
    : education.level === 'non-precise'
      ? 'Diplôme non précisé'
      : education.label || 'Accessible';
  const eduClass = isStrictMaster
    ? 'job-meta-warn'
    : education.level === 'non-precise'
      ? ''
      : 'job-meta-certif';

  const modeLabel = job.workMode === 'remote'
    ? '100% Télétravail'
    : job.workMode === 'hybrid'
      ? 'Hybride'
      : job.contractType || 'Sur site';

  const compactLinkPreview = renderLinkPreviewCard(job, {
    variant: 'compact',
    showShare: true,
    showThumbnail: false,
    showViewStatus: true
  });

  return `
    <article class="job-card ${tracked.applied ? 'is-applied' : ''}" data-job-card-id="${escapeHtml(job.id)}">
      <div class="job-card-head">
        <div class="company-block">
          <div class="company-avatar" style="background:${getAvatarColor(job.company)}" aria-hidden="true">
            ${escapeHtml(getInitials(job.company))}
          </div>
          <div class="company-meta">
            <span class="company-name" title="${escapeHtml(job.company)}">${escapeHtml(job.company || 'Recruteur')}</span>
            <span class="company-loc" title="${escapeHtml(job.location)}">
              ${iconSvg('map-pin', 'icon', 13)}
              <span>${escapeHtml(job.location || 'Dakar, Sénégal')}</span>
            </span>
          </div>
        </div>

        <div class="card-head-right">
          <span class="match-badge ${matchClass}" title="Rang #${index + 1} — Score ${score}/100">
            ${iconSvg(score >= 84 ? 'lightning' : 'star', 'icon', 13)}
            <span>${score}%</span>
          </span>
          <button
            type="button"
            class="bookmark-btn ${tracked.saved ? 'active' : ''}"
            data-action="toggle-save"
            data-job-id="${escapeHtml(job.id)}"
            aria-label="${tracked.saved ? 'Retirer des favoris' : 'Ajouter aux favoris'}"
            aria-pressed="${Boolean(tracked.saved)}"
            title="${tracked.saved ? 'Retirer des favoris' : 'Ajouter aux favoris'}"
          >
            ${iconSvg('bookmark-simple', 'icon', 16)}
          </button>
          <button
            type="button"
            class="job-card-dismiss"
            data-action="toggle-hide"
            data-job-id="${escapeHtml(job.id)}"
            aria-label="${tracked.hidden ? 'Restaurer cette offre' : 'Masquer cette offre'}"
            title="${tracked.hidden ? 'Restaurer cette offre' : 'Masquer cette offre'}"
          >
            ${iconSvg(tracked.hidden ? 'arrows-clockwise' : 'x', 'icon', 14)}
          </button>
        </div>
      </div>

      <h3 class="job-card-title">
        <button type="button" data-action="open-detail" data-job-id="${escapeHtml(job.id)}">
          ${escapeHtml(job.title)}
        </button>
      </h3>

      <div class="job-meta-row">
        <span class="job-meta-item">
          ${iconSvg('briefcase', 'icon', 14)}
          <span>${escapeHtml(modeLabel)}</span>
        </span>
        <span class="job-meta-item">
          ${iconSvg('clock', 'icon', 14)}
          <span>${escapeHtml(formatAgeLabel(ageDays))}</span>
        </span>
        <span class="job-meta-item ${eduClass}">
          ${iconSvg('graduation-cap', 'icon', 14)}
          <span>${escapeHtml(eduText)}</span>
        </span>
      </div>

      ${renderIntelBadges(job, job._analysis)}

      ${compactLinkPreview}

      <div class="job-summary-wrap">
        <p class="job-excerpt">${escapeHtml(job._summary)}</p>
        ${reasons.length > 0 ? `
          <ul class="job-card-highlights">
            ${reasons.slice(0, 2).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
          </ul>
        ` : ''}
      </div>

      ${skills.length > 0 ? `
        <div class="job-tags">
          ${skills.slice(0, 4).map((sk) => `<span class="job-tag">${escapeHtml(sk)}</span>`).join('')}
        </div>
      ` : ''}

      <div class="job-card-footer">
        <div class="job-source-block">
          <div class="job-source-info">
            <span class="job-source-name" title="${escapeHtml(job.source || 'Direct')}">${escapeHtml(job.source || 'Direct')}</span>
            <span class="job-deadline" title="${escapeHtml(job.deadline ? `Limite : ${job.deadline}` : (job.contractType || 'Offre active'))}">
              ${job.deadline ? `Limite : ${escapeHtml(job.deadline)}` : escapeHtml(job.contractType || 'Offre active')}
            </span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            ${tracked.status !== 'none' ? `
              <span class="crm-status-pill ${escapeHtml(statusMeta.badgeClass)}">${escapeHtml(statusMeta.label)}</span>
            ` : `
              <button
                type="button"
                class="applied-toggle ${tracked.applied ? 'active' : ''}"
                data-action="toggle-applied"
                data-job-id="${escapeHtml(job.id)}"
                aria-pressed="${Boolean(tracked.applied)}"
              >
                ${iconSvg('check-circle', 'icon', 13)}
                <span>Postulé</span>
              </button>
            `}
            ${followUpDue ? '<span class="followup-badge">Relance J+5</span>' : ''}
            ${job.isUserImported ? `
              <button
                type="button"
                class="btn-delete-imported"
                data-action="delete-imported"
                data-job-id="${escapeHtml(job.id)}"
                aria-label="Supprimer cette annonce importée"
              >
                ${iconSvg('x', 'icon', 11)}
                <span>Supprimer</span>
              </button>
            ` : ''}
          </div>
        </div>

        <div class="job-footer-actions">
          <button
            type="button"
            class="btn btn-outline btn-card"
            data-action="open-detail"
            data-job-id="${escapeHtml(job.id)}"
          >
            Préparer
          </button>
          ${applyHref ? `
            <a
              class="btn btn-soft btn-card"
              href="${escapeHtml(applyHref)}"
              ${applyHref.startsWith('mailto:') ? '' : 'target="_blank" rel="noopener noreferrer"'}
            >
              <span>${applyLabel}</span>
            </a>
          ` : ''}
        </div>
      </div>
    </article>
  `;
}

/* ----------------------------- Detail Modal ----------------------------- */

function openJobDetailModal(jobId, { pushHistory = true } = {}) {
  const all = filterAndRankJobs(getAllJobs(), {}, state.profile);
  const job = all.find((j) => j.id === jobId);
  if (!job) return;

  markOfferViewed(job.id);
  state.openOfferId = job.id;
  syncUrlState({ offerId: job.id, filters: state.filters, replace: !pushHistory });

  const { score, tier, breakdown, education, skills, reasons, risk } = job._analysis;
  const tracked = getTrackerEntry(job.id);
  const followUpDue = needsFollowUp(tracked);
  const skillGap = computeSkillGap(skills, state.profile.customSkills || []);
  const interviewQs = generateInterviewQuestions(job, job._analysis);

  let currentFormat = 'email';
  const getPitch = (fmt) => generateApplicationPitch(job, job._analysis, state.profile, fmt);
  let currentPitch = getPitch(currentFormat);

  const safeUrl = sanitizeUrl(job.url);
  const structured = formatStructuredDescription(job.description || job._summary);
  const modeLabel = job.workMode === 'remote'
    ? '100% Télétravail'
    : job.workMode === 'hybrid'
      ? 'Hybride'
      : 'Sur site';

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

  const skillGapHtml = skills.length > 0
    ? `
      <div class="skill-gap-section">
        <div class="skill-gap-head">
          <h3 class="skill-gap-title">Diagnostic compétences (Votre profil vs Offre)</h3>
          <span class="skill-gap-ratio">${Math.round(skillGap.matchRatio * 100)}% aligné</span>
        </div>
        <div class="skill-gap-list">
          ${skillGap.matched.map((s) => `<span class="skill-matched">${iconSvg('check', 'icon', 12)}<span>${escapeHtml(s)}</span></span>`).join('')}
          ${skillGap.missing.map((s) => `<span class="skill-missing"><span>À préparer : ${escapeHtml(s)}</span></span>`).join('')}
        </div>
        <p class="skill-gap-legend">
          En vert : compétences déjà présentes dans votre profil. En ambre : points à mettre en avant dans votre candidature.
        </p>
      </div>
    `
    : '';

  const whatsappDirectPhone = job.applyPhone ? job.applyPhone.replace(/[^0-9]/g, '') : '';
  const whatsappDirectUrl = whatsappDirectPhone.length >= 9
    ? `https://wa.me/${whatsappDirectPhone.startsWith('221') ? whatsappDirectPhone : `221${whatsappDirectPhone}`}?text=${encodeURIComponent(getPitch('whatsapp'))}`
    : '';

  const body = document.getElementById('modal-detail-body');
  body.innerHTML = `
    <div class="modal-header-block">
      <span class="match-badge ${score >= 84 ? 'match-top' : score >= 72 ? 'match-high' : 'match-good'}" style="margin-bottom: 10px;">
        ${iconSvg(tier.icon || 'lightning', 'icon', 14)}
        <span>${escapeHtml(tier.label)} — Score ${score}/100</span>
      </span>
      <h2 id="modal-detail-title" class="detail-title">${escapeHtml(job.title)}</h2>
      <p class="modal-subtitle">
        <strong>${escapeHtml(job.company)}</strong> • ${escapeHtml(job.location)} • Source : ${escapeHtml(job.source)}
        ${job.publishedAt ? `• Publiée le ${escapeHtml(formatFrenchDate(job.publishedAt))}` : ''}
      </p>
    </div>

    ${renderIntelBadges(job, job._analysis)}
    ${vigilanceHtml}
    ${fullLinkPreview}
    ${altSourcesHtml}

    <div class="breakdown-grid">
      ${renderBar('Adéquation métier & compétences', breakdown.domainAndSkills, 46)}
      ${renderBar('Accessibilité diplôme / pratique', breakdown.diplomaFit, 22)}
      ${renderBar('Fraîcheur de l’offre', breakdown.freshness, 18)}
      ${renderBar('Zone & modalité', breakdown.versatilityAndMode, 14)}
    </div>

    ${skillGapHtml}

    <!-- Mini-CRM Panel -->
    <div class="crm-panel">
      <div class="crm-panel-head">
        <h3 class="crm-panel-title">
          ${iconSvg('check-circle', 'icon', 16)}
          <span>Suivi de candidature (Mini-CRM)</span>
        </h3>
        <div class="crm-controls-row">
          <select id="modal-crm-status" class="crm-status-select" aria-label="Statut de candidature">
            ${CRM_STATUSES.map((st) => `
              <option value="${escapeHtml(st.id)}" ${tracked.status === st.id ? 'selected' : ''}>
                ${escapeHtml(st.label)}
              </option>
            `).join('')}
          </select>
          ${followUpDue ? '<span class="followup-badge">Relance J+5 recommandée</span>' : ''}
          <button type="button" id="btn-modal-hide" class="btn-hide-job btn-hide-job-text">
            ${iconSvg('x', 'icon', 13)}
            <span>${tracked.hidden ? 'Restaurer' : 'Masquer'}</span>
          </button>
        </div>
      </div>
      <div class="crm-notes-box">
        <label for="modal-crm-notes" class="crm-notes-label">
          <span>Notes privées (contact RH, salaire visé, date d'entretien...)</span>
          <span id="modal-crm-notes-hint" class="crm-notes-saved-hint" hidden>Enregistré</span>
        </label>
        <textarea
          id="modal-crm-notes"
          class="crm-notes-textarea"
          placeholder="Ajoutez vos notes personnelles sur cette candidature..."
        >${escapeHtml(tracked.notes)}</textarea>
      </div>
    </div>

    <div class="detail-section detail-summary-card">
      <h3 class="detail-section-title">Résumé clair de l'opportunité</h3>
      <p class="detail-lead-p">${escapeHtml(job._summary)}</p>
      ${reasons.length ? `
        <div class="detail-subhead">Points clés relevés</div>
        <ul class="detail-reasons">
          ${reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
        </ul>
      ` : ''}
    </div>

    <div class="detail-section">
      <h3 class="detail-section-title">Description et informations clés</h3>
      <div class="detail-paragraphs">
        ${structured.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
      </div>
      ${structured.bullets.length ? `
        <div class="detail-subhead">Points et missions relevés</div>
        <ul class="detail-bullets">
          ${structured.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
        </ul>
      ` : ''}
    </div>

    <div class="detail-info-grid">
      <div class="detail-info-item">
        <span class="detail-info-label">Contrat &amp; Modalité</span>
        <strong>${escapeHtml(job.contractType || 'CDI / CDD')} • ${escapeHtml(modeLabel)}</strong>
      </div>
      <div class="detail-info-item">
        <span class="detail-info-label">Accès diplôme / pratique</span>
        <strong>${escapeHtml(education.label)}</strong>
      </div>
      <div class="detail-info-item">
        <span class="detail-info-label">Localisation</span>
        <strong>${escapeHtml(job.location || 'Dakar, Sénégal')}</strong>
      </div>
      <div class="detail-info-item">
        <span class="detail-info-label">Date limite / Source</span>
        <strong>${escapeHtml(job.deadline || 'En cours')} (${escapeHtml(job.source)})</strong>
      </div>
      ${job.applyEmail ? `
        <div class="detail-info-item">
          <span class="detail-info-label">Email direct</span>
          <strong><code>${escapeHtml(job.applyEmail)}</code></strong>
        </div>
      ` : ''}
      ${job.applyPhone ? `
        <div class="detail-info-item">
          <span class="detail-info-label">Téléphone / WhatsApp</span>
          <strong><code>${escapeHtml(job.applyPhone)}</code></strong>
        </div>
      ` : ''}
    </div>

    <!-- Pitch Multi-Formats adapté au métier -->
    <div class="detail-section">
      <div class="pitch-toolbar">
        <h3 class="detail-section-title" style="margin:0;">Message de candidature prêt à envoyer</h3>
        <div class="pitch-tabs" role="tablist" aria-label="Format du message">
          <button type="button" class="pitch-tab active" data-pitch-format="email" role="tab" aria-selected="true">Email</button>
          <button type="button" class="pitch-tab" data-pitch-format="whatsapp" role="tab" aria-selected="false">WhatsApp</button>
          <button type="button" class="pitch-tab" data-pitch-format="linkedin" role="tab" aria-selected="false">LinkedIn</button>
        </div>
      </div>
      <div id="pitch-meta-counter" class="pitch-meta-counter">${currentPitch.length} caractères</div>
      <div id="pitch-content" class="pitch-box">${escapeHtml(currentPitch)}</div>
    </div>

    <!-- Préparation Entretien -->
    <details class="interview-prep-box">
      <summary>
        <span>Préparation entretien : 3 questions probables pour ce poste</span>
        ${iconSvg('caret-down', 'icon', 16)}
      </summary>
      <div class="interview-prep-list">
        ${interviewQs.map((q, i) => `
          <div class="interview-prep-item">
            <div class="interview-q-head">
              <span class="interview-q-num">${i + 1}</span>
              <span class="interview-q-focus">${escapeHtml(q.focus)}</span>
            </div>
            <p class="interview-q-text">${escapeHtml(q.question)}</p>
            <p class="interview-tip">${escapeHtml(q.tip)}</p>
          </div>
        `).join('')}
      </div>
    </details>

    <div class="modal-footer-actions">
      <button type="button" id="btn-copy-pitch" class="btn btn-outline btn-sm">
        ${iconSvg('copy', 'icon', 16)}
        <span>Copier le message</span>
      </button>
      ${whatsappDirectUrl ? `
        <a class="btn btn-outline btn-sm" href="${escapeHtml(whatsappDirectUrl)}" target="_blank" rel="noopener noreferrer">
          ${iconSvg('paper-plane-tilt', 'icon', 16)}
          <span>WhatsApp recruteur</span>
        </a>
      ` : ''}
      ${job.applyEmail ? `
        <a
          id="btn-modal-mailto"
          class="btn btn-primary btn-sm"
          href="mailto:${encodeURIComponent(job.applyEmail)}?subject=${encodeURIComponent(`Candidature — ${job.title}`)}&body=${encodeURIComponent(getPitch('email'))}"
        >
          ${iconSvg('envelope-simple', 'icon', 16)}
          <span>Envoyer par email</span>
        </a>
      ` : ''}
      ${safeUrl ? `
        <a class="btn btn-primary btn-sm" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">
          <span>Ouvrir l'offre officielle</span>
          ${iconSvg('arrow-square-out', 'icon', 15)}
        </a>
      ` : ''}
    </div>
  `;

  body.querySelectorAll('[data-pitch-format]').forEach((tab) => {
    tab.addEventListener('click', () => {
      currentFormat = tab.dataset.pitchFormat;
      currentPitch = getPitch(currentFormat);
      body.querySelectorAll('[data-pitch-format]').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      const contentEl = document.getElementById('pitch-content');
      const counterEl = document.getElementById('pitch-meta-counter');
      if (contentEl) contentEl.textContent = currentPitch;
      if (counterEl) {
        counterEl.textContent = currentFormat === 'linkedin'
          ? `${currentPitch.length} / 290 caractères (note LinkedIn)`
          : `${currentPitch.length} caractères`;
      }
    });
  });

  document.getElementById('btn-copy-pitch')?.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    const ok = await copyTextToClipboard(currentPitch);
    const span = btn.querySelector('span');
    if (span) {
      span.textContent = ok ? 'Message copié' : 'Sélectionnez le texte ci-dessus';
      setTimeout(() => { span.textContent = 'Copier le message'; }, 2200);
    }
  });

  document.getElementById('modal-crm-status')?.addEventListener('change', (ev) => {
    setTrackerPatch(job.id, { status: ev.target.value });
    renderJobs();
  });

  const persistNotesNow = (val) => {
    setTrackerPatch(job.id, { notes: val });
    const hint = document.getElementById('modal-crm-notes-hint');
    if (hint) {
      hint.hidden = false;
      clearTimeout(persistNotesNow._timer);
      persistNotesNow._timer = setTimeout(() => { hint.hidden = true; }, 2400);
    }
  };
  const saveNotes = debounce(persistNotesNow, 150);

  const notesEl = document.getElementById('modal-crm-notes');
  notesEl?.addEventListener('input', (ev) => saveNotes(ev.target.value));
  notesEl?.addEventListener('blur', (ev) => persistNotesNow(ev.target.value));

  document.getElementById('btn-modal-hide')?.addEventListener('click', () => {
    const cur = getTrackerEntry(job.id);
    setTrackerPatch(job.id, { hidden: !cur.hidden });
    const remainingHidden = Object.values(state.tracker).filter((t) => normalizeTrackerEntry(t).hidden).length;
    if (state.filters.showHidden && remainingHidden === 0) {
      state.filters.showHidden = false;
      applyFiltersToControls();
    }
    closeModal('modal-detail');
    renderCategories();
    renderJobs();
    showNotice(!cur.hidden ? 'Offre masquée (retrouvable dans l’onglet Masquées).' : 'Offre restaurée.');
  });

  openModal('modal-detail');
  renderJobs();
}

function renderBar(label, val, max) {
  const pct = Math.min(100, Math.round((val / max) * 100));
  return `
    <div class="breakdown-card">
      <div class="breakdown-head">
        <span>${escapeHtml(label)}</span>
        <strong>${val}/${max}</strong>
      </div>
      <div class="bar-track">
        <div class="bar-fill" style="width: ${pct}%"></div>
      </div>
    </div>
  `;
}

/* ----------------------------- Accessible Modals (Focus Trap) ----------------------------- */

function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), details > summary, [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => el.offsetParent !== null);
}

function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (!state.activeModalId) {
    state.lastFocusedElement = document.activeElement;
  }
  state.activeModalId = id;
  el.hidden = false;
  document.body.style.overflow = 'hidden';

  if (id === 'modal-profile') {
    renderProfileSummaryAndModal();
  }

  requestAnimationFrame(() => {
    const dialog = el.querySelector('.modal-dialog');
    const focusables = dialog ? getFocusableElements(dialog) : [];
    if (focusables.length > 0) {
      focusables[0].focus();
    }
  });
}

function closeModal(id, { syncHistory = true } = {}) {
  const el = document.getElementById(id);
  if (!el || el.hidden) return;
  el.hidden = true;
  document.body.style.overflow = '';

  if (id === 'modal-detail' && state.openOfferId) {
    state.openOfferId = null;
    if (syncHistory) {
      syncUrlFromState(false);
    }
  }

  if (state.activeModalId === id) {
    state.activeModalId = null;
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === 'function') {
      state.lastFocusedElement.focus();
      state.lastFocusedElement = null;
    }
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
    sortBy: 'priority',
    onlyForProfile: false,
    onlySaved: false,
    onlyFollowUp: false,
    showHidden: false
  };
  applyFiltersToControls();
  syncUrlFromState(true);
  renderCategories();
  renderJobs();
  renderSocialRadar();
}

/* ----------------------------- Preset & Role Application Helpers ----------------------------- */

function applyPresetToActiveProfile(presetId, { activateScope = true } = {}) {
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
    if (activateScope) state.filters.onlyForProfile = true;
  }

  state.page = 1;
  state.filters.domain = 'all';
  state.filters.onlySaved = false;
  state.filters.showHidden = false;
  applyFiltersToControls();
  renderProfileSummaryAndModal();
  renderCategories();
  renderJobs();
  renderSocialRadar();

  const label = presetId === 'all'
    ? 'Mode neutre activé : affichage de toutes les offres tous secteurs.'
    : `Profil « ${presetProfile.name} » activé — offres, messages et Radar adaptés.`;
  showNotice(label, 4200);
}

/* ----------------------------- Data Loading & Live Sync ----------------------------- */

async function loadInitialData() {
  const initialOfferId = hydrateStateFromUrl();

  try {
    const res = await fetch('./data/jobs.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.jobs = Array.isArray(data.jobs) ? data.jobs : [];
    state.meta = data.meta || null;

    if (state.meta?.updatedAt) {
      document.getElementById('meta-updated-label').textContent =
        `Mise à jour : ${formatFrenchDate(state.meta.updatedAt)}`;
    }
    if (Array.isArray(state.meta?.sources)) {
      document.getElementById('footer-sources').innerHTML = state.meta.sources
        .map((s) => `<span class="source-chip">${escapeHtml(s.name)} (${Number(s.count) || 0})</span>`)
        .join('');
    }
  } catch (err) {
    showNotice('Impossible de charger data/jobs.json. Vérifiez que le serveur local est bien démarré.', 6000);
    console.warn('Erreur de chargement data/jobs.json :', err);
  }

  populateHeroDomainDropdown();
  populateCitySelects();
  populateSourceDropdown();
  applyFiltersToControls();
  renderProfileSummaryAndModal();
  renderCategories();
  renderJobs();
  renderSocialRadar();

  if (initialOfferId) {
    const exists = getAllJobs().some((j) => j.id === initialOfferId);
    if (exists) {
      openJobDetailModal(initialOfferId, { pushHistory: false });
    } else {
      showNotice("Cette offre n'est plus active dans le catalogue actuel.", 5000);
      syncUrlFromState(true);
    }
  }
}

async function syncLivePublicApis() {
  const btn = document.getElementById('btn-live-sync');
  btn.disabled = true;
  showNotice('Interrogation en direct des flux Remote (Remotive et Jobicy)...', 0);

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
        const hasValidLink = isDirectOfferUrl(item.url);
        const matchedDomains = detectDomains(item.title, item.description);
        if (hasValidLink && matchedDomains.length > 0 && !existingUrls.has(item.url)) {
          state.jobs.unshift(item);
          existingUrls.add(item.url);
          added += 1;
        }
      }
    } catch {
      // Offline or blocked silently handled
    }
  }

  btn.disabled = false;
  populateSourceDropdown();
  renderCategories();
  renderJobs();

  if (added > 0) {
    showNotice(`${added} nouvelles offres Remote récupérées en direct et classées par priorité.`, 5000);
  } else {
    showNotice('Flux à jour. Les portails sénégalais tous métiers sont actualisés automatiquement toutes les 6 heures via GitHub Actions.', 5500);
  }
}

/* ----------------------------- Live Importer Link Preview ----------------------------- */

function updateImporterLinkPreview() {
  const previewWrap = document.getElementById('importer-link-preview');
  if (!previewWrap) return;
  const rawUrl = document.getElementById('imp-url').value.trim();
  const rawText = document.getElementById('imp-text').value;
  const detectedUrl = rawUrl || (rawText.match(/https?:\/\/[^\s)]+/) || [''])[0];
  const safe = sanitizeUrl(detectedUrl);

  if (!safe || safe.startsWith('mailto:')) {
    previewWrap.hidden = true;
    previewWrap.innerHTML = '';
    return;
  }

  const source = document.getElementById('imp-source').value;
  const company = document.getElementById('imp-company').value.trim();
  previewWrap.hidden = false;
  previewWrap.innerHTML = renderLinkPreviewCard(
    { url: safe, source, company },
    { variant: 'compact', showShare: false, showThumbnail: false, showViewStatus: false }
  );
}

/* ----------------------------- Export Helpers ----------------------------- */

function handleExportCsv() {
  const rankedAll = filterAndRankJobs(getAllJobs(), {}, state.profile).map((job) => ({
    ...job,
    permalink: buildOfferPermalink(job.id)
  }));
  const csv = exportTrackerToCsv(rankedAll, state.tracker);
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length <= 1) {
    showNotice('Ajoutez au moins une offre aux favoris ou marquez-la postulée avant d’exporter en CSV.', 4500);
    return;
  }
  const stamp = new Date().toISOString().slice(0, 10);
  triggerFileDownload(`door-waar-candidatures-${stamp}.csv`, csv, 'text/csv;charset=utf-8');
  showNotice(`Export CSV téléchargé (${lines.length - 1} offre(s) suivie(s)).`, 4000);
}

/* ----------------------------- Event Bindings ----------------------------- */

function bindEvents() {
  bindLinkPreviewActions(document.body, (ok) => {
    if (ok) showNotice('Lien copié dans le presse-papiers.', 2600);
  });

  // Theme Toggle
  document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    saveString(STORAGE_KEYS.THEME, next);
    applyTheme(next);
  });

  // Grid / List View Toggle
  document.getElementById('btn-view-grid')?.addEventListener('click', () => applyViewMode('grid'));
  document.getElementById('btn-view-list')?.addEventListener('click', () => applyViewMode('list'));

  // Mobile menu
  const nav = document.getElementById('main-nav');
  const menuBtn = document.getElementById('btn-mobile-menu');
  menuBtn.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    menuBtn.setAttribute('aria-expanded', String(isOpen));
  });
  nav.querySelectorAll('a, button').forEach((item) => {
    item.addEventListener('click', () => {
      nav.classList.remove('is-open');
      menuBtn.setAttribute('aria-expanded', 'false');
    });
  });

  // Open modals
  document.getElementById('nav-open-profile').addEventListener('click', () => openModal('modal-profile'));
  document.getElementById('btn-open-profile').addEventListener('click', () => openModal('modal-profile'));
  document.getElementById('btn-open-importer').addEventListener('click', () => openModal('modal-importer'));
  document.getElementById('btn-banner-importer').addEventListener('click', () => openModal('modal-importer'));
  document.getElementById('btn-live-sync').addEventListener('click', syncLivePublicApis);

  // Expand / Collapse 16 sectors
  document.getElementById('btn-expand-categories')?.addEventListener('click', () => {
    state.categoriesExpanded = !state.categoriesExpanded;
    renderCategories();
  });

  // Express Role Form (10-second onboarding)
  document.getElementById('express-role-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const roleVal = document.getElementById('express-role-input').value.trim();
    const cityVal = document.getElementById('express-city-select').value;
    const inferredDomains = roleVal ? detectDomains(roleVal, roleVal) : [];

    persistActiveProfile({
      name: roleVal || (cityVal ? `Emploi ${cityVal}` : 'Explorer tous les métiers'),
      presetId: '',
      targetRole: roleVal,
      preferredCity: cityVal,
      city: cityVal,
      selectedDomains: inferredDomains.length > 0 ? inferredDomains : state.profile.selectedDomains,
      isConfigured: Boolean(roleVal || cityVal || state.profile.selectedDomains.length > 0)
    });

    state.page = 1;
    state.filters.onlyForProfile = isProfilePersonalized(state.profile);
    state.filters.domain = 'all';
    state.filters.onlySaved = false;
    state.filters.showHidden = false;
    applyFiltersToControls();
    renderProfileSummaryAndModal();
    renderCategories();
    renderJobs();
    renderSocialRadar();

    showNotice(
      roleVal
        ? `Door Waar adapté pour « ${roleVal} »${cityVal ? ` (${cityVal})` : ''} — offres, messages et Radar mis à jour.`
        : 'Affichage mis à jour.',
      4500
    );
    document.getElementById('offres').scrollIntoView({ behavior: 'smooth' });
  });

  // Express & Modal Quick Presets (delegated)
  document.addEventListener('click', (e) => {
    const presetBtn = e.target.closest('[data-apply-preset]');
    if (!presetBtn) return;
    const presetId = presetBtn.dataset.applyPreset;
    const fromModal = Boolean(presetBtn.closest('#modal-profile'));
    applyPresetToActiveProfile(presetId, { activateScope: !fromModal || presetId !== 'all' });
    if (!fromModal) {
      document.getElementById('offres').scrollIntoView({ behavior: 'smooth' });
    }
  });

  // Scope Switcher (Toutes les offres vs Pour mon profil)
  document.getElementById('btn-scope-all')?.addEventListener('click', () => {
    state.page = 1;
    state.filters.onlyForProfile = false;
    state.filters.onlySaved = false;
    state.filters.onlyFollowUp = false;
    state.filters.showHidden = false;
    applyFiltersToControls();
    renderJobs();
  });

  document.getElementById('btn-scope-profile')?.addEventListener('click', () => {
    if (!isProfilePersonalized(state.profile)) {
      openModal('modal-profile');
      showNotice('Choisissez votre métier ou un secteur pour activer la vue « Pour mon profil ».', 4000);
      return;
    }
    state.page = 1;
    state.filters.onlyForProfile = true;
    state.filters.onlySaved = false;
    state.filters.onlyFollowUp = false;
    state.filters.showHidden = false;
    applyFiltersToControls();
    renderJobs();
  });

  // Follow-up J+5 filter shortcut
  document.getElementById('btn-filter-followups')?.addEventListener('click', () => {
    state.page = 1;
    state.filters.onlyFollowUp = !state.filters.onlyFollowUp;
    state.filters.onlySaved = false;
    state.filters.showHidden = false;
    applyFiltersToControls();
    renderJobs();
  });

  // Share Search Permalink & Export CSV
  document.getElementById('btn-share-search')?.addEventListener('click', async () => {
    const url = buildFilterPermalink(state.filters);
    const ok = await copyTextToClipboard(url);
    showNotice(ok ? 'Permalien de cette recherche copié !' : 'Impossible de copier automatiquement le lien.', 3500);
  });

  document.getElementById('btn-export-csv')?.addEventListener('click', handleExportCsv);
  document.getElementById('btn-profile-export-csv')?.addEventListener('click', handleExportCsv);

  // Hero Search Bar
  document.getElementById('hero-domain-select').addEventListener('change', (e) => {
    state.page = 1;
    state.filters.domain = e.target.value;
    state.filters.onlyForProfile = false;
    syncUrlFromState(true);
    renderCategories();
    renderJobs();
  });

  document.getElementById('hero-zone-select').addEventListener('change', (e) => {
    state.page = 1;
    state.filters.workMode = e.target.value;
    document.getElementById('filter-workmode').value = e.target.value;
    syncUrlFromState(true);
    renderCategories();
    renderJobs();
  });

  const handleSearchInput = debounce((value) => {
    state.page = 1;
    state.filters.search = value;
    syncUrlFromState(true);
    renderJobs();
    renderSocialRadar();
  }, 180);

  document.getElementById('search-input').addEventListener('input', (e) => {
    handleSearchInput(e.target.value);
  });

  document.getElementById('hero-search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    state.page = 1;
    state.filters.search = document.getElementById('search-input').value;
    state.filters.domain = document.getElementById('hero-domain-select').value;
    state.filters.workMode = document.getElementById('hero-zone-select').value;
    state.filters.onlyForProfile = false;
    document.getElementById('filter-workmode').value = state.filters.workMode;
    syncUrlFromState(true);
    renderCategories();
    renderJobs();
    renderSocialRadar();
    document.getElementById('offres').scrollIntoView({ behavior: 'smooth' });
  });

  // Popular Searches
  document.querySelectorAll('[data-quick-search]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const term = btn.dataset.quickSearch;
      state.page = 1;
      state.filters.search = term;
      state.filters.domain = 'all';
      state.filters.onlyForProfile = false;
      state.filters.onlySaved = false;
      state.filters.onlyFollowUp = false;
      state.filters.showHidden = false;
      applyFiltersToControls();
      syncUrlFromState(true);
      renderCategories();
      renderJobs();
      renderSocialRadar();
      document.getElementById('offres').scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Category Cards
  document.getElementById('category-grid').addEventListener('click', (e) => {
    const card = e.target.closest('[data-category-type]');
    if (!card) return;
    const { categoryType, categoryValue } = card.dataset;

    state.page = 1;
    state.filters.onlyForProfile = false;
    state.filters.onlySaved = false;
    state.filters.onlyFollowUp = false;
    state.filters.showHidden = false;

    if (categoryType === 'domain') {
      const nextDomain = state.filters.domain === categoryValue ? 'all' : categoryValue;
      state.filters.domain = nextDomain;
      if (nextDomain !== 'all' && state.filters.workMode === 'remote') {
        state.filters.workMode = 'all';
      }
    } else if (categoryType === 'remote') {
      const nextMode = state.filters.workMode === 'remote' ? 'all' : 'remote';
      state.filters.workMode = nextMode;
      state.filters.domain = 'all';
    }

    applyFiltersToControls();
    syncUrlFromState(true);
    renderCategories();
    renderJobs();
    document.getElementById('offres').scrollIntoView({ behavior: 'smooth' });
  });

  // Timeframe Tabs
  document.querySelector('.tabs-bar').addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn[data-timeframe]');
    if (!btn) return;
    state.page = 1;
    state.filters.timeframe = btn.dataset.timeframe;
    state.filters.onlySaved = false;
    state.filters.onlyFollowUp = false;
    state.filters.showHidden = false;
    applyFiltersToControls();
    syncUrlFromState(true);
    renderJobs();
    renderSocialRadar();
  });

  // Saved / Hidden Filter Toggles
  document.getElementById('btn-only-saved').addEventListener('click', () => {
    state.page = 1;
    state.filters.onlySaved = !state.filters.onlySaved;
    state.filters.onlyFollowUp = false;
    state.filters.showHidden = false;
    applyFiltersToControls();
    syncUrlFromState(true);
    renderJobs();
  });

  document.getElementById('btn-only-hidden').addEventListener('click', () => {
    state.page = 1;
    state.filters.showHidden = !state.filters.showHidden;
    state.filters.onlySaved = false;
    state.filters.onlyFollowUp = false;
    applyFiltersToControls();
    renderJobs();
  });

  // Toolbar Selects
  document.getElementById('filter-workmode').addEventListener('change', (e) => {
    state.page = 1;
    state.filters.workMode = e.target.value;
    document.getElementById('hero-zone-select').value = e.target.value;
    syncUrlFromState(true);
    renderCategories();
    renderJobs();
  });

  document.getElementById('filter-education').addEventListener('change', (e) => {
    state.page = 1;
    state.filters.educationFilter = e.target.value;
    syncUrlFromState(true);
    renderJobs();
  });

  document.getElementById('filter-source').addEventListener('change', (e) => {
    state.page = 1;
    state.filters.source = e.target.value;
    syncUrlFromState(true);
    renderJobs();
  });

  document.getElementById('filter-sort').addEventListener('change', (e) => {
    state.page = 1;
    state.filters.sortBy = e.target.value;
    syncUrlFromState(true);
    renderJobs();
  });

  document.getElementById('btn-reset-filters-inline').addEventListener('click', resetAllFilters);
  document.getElementById('btn-clear-filters').addEventListener('click', resetAllFilters);

  // Pagination Click
  document.getElementById('pagination-bar')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-page]');
    if (!btn || btn.disabled) return;
    const targetPage = Number(btn.dataset.page);
    if (!Number.isFinite(targetPage) || targetPage < 1) return;
    state.page = targetPage;
    renderJobs();
    document.getElementById('offres').scrollIntoView({ behavior: 'smooth' });
  });

  // Job Card Actions
  document.getElementById('jobs-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const { action, jobId } = btn.dataset;

    if (action === 'toggle-save') {
      const cur = getTrackerEntry(jobId);
      setTrackerPatch(jobId, { saved: !cur.saved });
      renderJobs();
    } else if (action === 'toggle-applied') {
      const cur = getTrackerEntry(jobId);
      setTrackerPatch(jobId, { applied: !cur.applied, saved: true });
      renderJobs();
    } else if (action === 'toggle-hide') {
      const cur = getTrackerEntry(jobId);
      setTrackerPatch(jobId, { hidden: !cur.hidden });
      const remainingHidden = Object.values(state.tracker).filter((t) => normalizeTrackerEntry(t).hidden).length;
      if (state.filters.showHidden && remainingHidden === 0) {
        state.filters.showHidden = false;
        applyFiltersToControls();
      }
      renderCategories();
      renderJobs();
      showNotice(!cur.hidden ? 'Offre masquée (retrouvable dans l’onglet Masquées).' : 'Offre restaurée.', 3500);
    } else if (action === 'delete-imported') {
      state.importedJobs = state.importedJobs.filter((j) => j.id !== jobId);
      saveJson(STORAGE_KEYS.IMPORTED, state.importedJobs);
      populateSourceDropdown();
      renderCategories();
      renderJobs();
      showNotice('Annonce importée supprimée.', 3000);
    } else if (action === 'open-detail') {
      openJobDetailModal(jobId, { pushHistory: true });
    }
  });

  /* ------------------- Redesigned 3-Tab Profile Modal Events ------------------- */

  // Profile Tabs switching
  document.querySelectorAll('.profile-tab[data-profile-tab]').forEach((btn) => {
    btn.addEventListener('click', () => setActiveProfileTab(btn.dataset.profileTab));
  });

  // Multi-Profile Switcher
  document.getElementById('profile-switcher-select')?.addEventListener('change', (e) => {
    state.profilesStore = setActiveProfile(state.profilesStore, e.target.value);
    saveProfilesStore(STORAGE_KEYS.PROFILES, state.profilesStore);
    state.profile = syncProfileFields(getActiveProfile(state.profilesStore));
    state.page = 1;
    state.filters.onlyForProfile = isProfilePersonalized(state.profile);
    renderProfileSummaryAndModal();
    renderCategories();
    renderJobs();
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
    renderCategories();
    renderJobs();
    renderSocialRadar();
    document.getElementById('profile-target-role')?.focus();
    showNotice(`Nouveau profil « ${fresh.name} » créé. Saisissez le métier souhaité.`, 3500);
  });

  document.getElementById('btn-delete-profile')?.addEventListener('click', () => {
    if ((state.profilesStore.profiles?.length || 0) <= 1) return;
    const removedName = state.profile.name || 'ce profil';
    state.profilesStore = deleteProfile(state.profilesStore, state.profilesStore.activeProfileId);
    saveProfilesStore(STORAGE_KEYS.PROFILES, state.profilesStore);
    state.profile = syncProfileFields(getActiveProfile(state.profilesStore));
    state.filters.onlyForProfile = isProfilePersonalized(state.profile);
    renderProfileSummaryAndModal();
    renderCategories();
    renderJobs();
    renderSocialRadar();
    showNotice(`Profil « ${removedName} » supprimé.`, 3500);
  });

  // Modal Role & City live sync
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
    renderJobs();
    renderSocialRadar();
  }, 200);

  document.getElementById('profile-target-role')?.addEventListener('input', (e) => {
    syncModalRole(e.target.value);
  });

  document.getElementById('profile-preferred-city')?.addEventListener('change', (e) => {
    persistActiveProfile({ preferredCity: e.target.value, city: e.target.value });
    renderProfileSummaryAndModal();
    renderJobs();
    renderSocialRadar();
  });

  // Sector filter search inside Profile Modal
  document.getElementById('profile-sector-filter')?.addEventListener('input', (e) => {
    state.sectorFilterQuery = e.target.value;
    renderSectorTilesInModal();
  });

  document.getElementById('btn-clear-sectors')?.addEventListener('click', () => {
    persistActiveProfile({ selectedDomains: [], presetId: '' });
    renderProfileSummaryAndModal();
    renderJobs();
    renderSocialRadar();
  });

  document.getElementById('domain-chips').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-profile-domain]');
    if (!btn) return;
    const id = btn.dataset.profileDomain;
    const set = new Set(state.profile.selectedDomains || []);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    const nextDomains = Array.from(set);
    persistActiveProfile({
      selectedDomains: nextDomains,
      presetId: '',
      isConfigured: Boolean(nextDomains.length > 0 || state.profile.targetRole.trim() || state.profile.customSkills.length > 0)
    });
    renderProfileSummaryAndModal();
    renderJobs();
    renderSocialRadar();
  });

  document.getElementById('profile-edu-mode').addEventListener('change', (e) => {
    persistActiveProfile({ educationMode: e.target.value });
    renderProfileSummaryAndModal();
    renderJobs();
  });

  document.getElementById('toggle-certifs').addEventListener('change', (e) => {
    persistActiveProfile({ prioritizeCertifications: e.target.checked });
    renderProfileSummaryAndModal();
    renderJobs();
  });

  document.getElementById('toggle-polyvalence').addEventListener('change', (e) => {
    persistActiveProfile({ prioritizePolyvalence: e.target.checked });
    renderProfileSummaryAndModal();
    renderJobs();
  });

  // Apply button in Profile modal: flush role/identity & activate "Pour mon profil" if configured
  document.getElementById('btn-apply-profile')?.addEventListener('click', () => {
    const roleVal = document.getElementById('profile-target-role')?.value.trim() || '';
    const fullName = document.getElementById('profile-fullname')?.value.trim() || '';
    const phone = document.getElementById('profile-phone')?.value.trim() || '';
    const portfolioUrl = sanitizeUrl(document.getElementById('profile-portfolio')?.value.trim() || '');

    const inferred = roleVal ? detectDomains(roleVal, roleVal) : [];
    const nextDomains = inferred.length > 0 && (state.profile.selectedDomains || []).length === 0
      ? inferred
      : (state.profile.selectedDomains || []);

    const hasChanges = roleVal !== state.profile.targetRole
      || fullName !== state.profile.fullName
      || phone !== state.profile.phone
      || portfolioUrl !== state.profile.portfolioUrl
      || nextDomains.length !== (state.profile.selectedDomains || []).length;

    if (hasChanges) {
      persistActiveProfile({
        targetRole: roleVal,
        selectedDomains: nextDomains,
        fullName,
        phone,
        portfolioUrl,
        isConfigured: Boolean(
          roleVal
          || nextDomains.length > 0
          || (state.profile.customSkills || []).length > 0
          || (state.profile.preferredCity || state.profile.city || '').trim()
        )
      });
    }
    if (isProfilePersonalized(state.profile)) {
      state.filters.onlyForProfile = true;
    }
    state.page = 1;
    renderProfileSummaryAndModal();
    renderCategories();
    renderJobs();
    renderSocialRadar();
  });

  // Tab 2: Skills & Local CV Analyzer
  const addSkill = () => {
    const input = document.getElementById('skill-input');
    const val = input.value.trim();
    if (!val) return;
    const current = state.profile.customSkills || [];
    if (!current.some((s) => s.toLowerCase() === val.toLowerCase())) {
      persistActiveProfile({ customSkills: [...current, val], isConfigured: true });
      renderProfileSummaryAndModal();
      renderJobs();
    }
    input.value = '';
  };

  document.getElementById('btn-add-skill').addEventListener('click', addSkill);
  document.getElementById('skill-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addSkill();
    }
  });

  document.getElementById('btn-clear-skills')?.addEventListener('click', () => {
    persistActiveProfile({ customSkills: [] });
    renderProfileSummaryAndModal();
    renderJobs();
  });

  document.getElementById('custom-skills-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove-skill]');
    if (!btn) return;
    const skill = btn.dataset.removeSkill;
    persistActiveProfile({
      customSkills: (state.profile.customSkills || []).filter((s) => s !== skill)
    });
    renderProfileSummaryAndModal();
    renderJobs();
  });

  document.getElementById('btn-analyze-cv')?.addEventListener('click', () => {
    const cvText = document.getElementById('cv-paste-input').value.trim();
    const resBox = document.getElementById('cv-analysis-result');
    if (cvText.length < 20) {
      resBox.hidden = false;
      resBox.textContent = 'Collez au moins quelques lignes de votre CV (métier, expériences, permis, outils ou formations).';
      return;
    }

    const analysis = analyzeCandidateCvText(cvText);
    const mergedSkills = Array.from(new Set([...(state.profile.customSkills || []), ...analysis.skills]));
    const mergedDomains = analysis.domains.length > 0
      ? Array.from(new Set([...(state.profile.selectedDomains || []), ...analysis.domains]))
      : state.profile.selectedDomains;

    const patch = {
      customSkills: mergedSkills,
      selectedDomains: mergedDomains,
      isConfigured: true
    };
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
    renderCategories();
    renderJobs();
    renderSocialRadar();

    resBox.hidden = false;
    resBox.innerHTML = `
      <strong>${escapeHtml(analysis.summary)}</strong>
      ${analysis.skills.length > 0 ? `
        <div class="cv-detected-pills">
          ${analysis.skills.map((sk) => `<span class="skill-matched">${escapeHtml(sk)}</span>`).join('')}
        </div>
      ` : ''}
    `;
    showNotice('Profil calibré automatiquement depuis votre CV (traitement 100 % local).', 4500);
  });

  document.getElementById('btn-clear-cv')?.addEventListener('click', () => {
    document.getElementById('cv-paste-input').value = '';
    const resBox = document.getElementById('cv-analysis-result');
    if (resBox) {
      resBox.hidden = true;
      resBox.innerHTML = '';
    }
  });

  // Tab 3: Identity & Backup
  const saveIdentity = debounce(() => {
    persistActiveProfile({
      fullName: document.getElementById('profile-fullname').value.trim(),
      phone: document.getElementById('profile-phone').value.trim(),
      portfolioUrl: sanitizeUrl(document.getElementById('profile-portfolio').value.trim())
    });
  }, 250);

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
    showNotice('Sauvegarde JSON téléchargée (profil, suivi et annonces importées).', 4000);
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
      const restoredCity = typeof restored.profile?.preferredCity === 'string'
        ? restored.profile.preferredCity
        : (typeof restored.profile?.city === 'string' ? restored.profile.city : '');
      persistActiveProfile({
        ...restored.profile,
        preferredCity: restoredCity,
        city: restoredCity
      });
      state.tracker = normalizeTrackerMap(restored.tracker);
      state.importedJobs = restored.importedJobs;
      saveJson(STORAGE_KEYS.TRACKER, state.tracker);
      saveJson(STORAGE_KEYS.IMPORTED, state.importedJobs);
      populateSourceDropdown();
      renderProfileSummaryAndModal();
      renderCategories();
      renderJobs();
      renderSocialRadar();
      showNotice('Sauvegarde restaurée avec succès !', 4500);
    } catch (err) {
      showNotice(err.message || 'Impossible d’importer ce fichier de sauvegarde.', 5000);
    }
  });

  document.getElementById('btn-reset-profile').addEventListener('click', () => {
    applyPresetToActiveProfile('all', { activateScope: false });
    state.sectorFilterQuery = '';
    const filterEl = document.getElementById('profile-sector-filter');
    if (filterEl) filterEl.value = '';
    renderProfileSummaryAndModal();
  });

  // Importer Form & Live Link Preview
  document.getElementById('imp-url')?.addEventListener('input', updateImporterLinkPreview);
  document.getElementById('imp-url')?.addEventListener('change', updateImporterLinkPreview);
  document.getElementById('imp-text')?.addEventListener('input', debounce(updateImporterLinkPreview, 150));
  document.getElementById('imp-source')?.addEventListener('change', updateImporterLinkPreview);

  document.getElementById('importer-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const rawText = document.getElementById('imp-text').value;
    const source = document.getElementById('imp-source').value;
    const company = document.getElementById('imp-company').value;
    const url = document.getElementById('imp-url').value;

    const analyzed = analyzeRawJobPost(rawText, {
      source,
      company,
      url,
      profile: state.profile
    });

    state.importedJobs.unshift(analyzed);
    saveJson(STORAGE_KEYS.IMPORTED, state.importedJobs);

    e.target.reset();
    const previewWrap = document.getElementById('importer-link-preview');
    if (previewWrap) {
      previewWrap.hidden = true;
      previewWrap.innerHTML = '';
    }
    closeModal('modal-importer');
    state.page = 1;
    populateSourceDropdown();
    renderCategories();
    renderJobs();
    showNotice(`Offre « ${analyzed.title} » analysée, scorée et ajoutée au classement.`);
    document.getElementById('offres').scrollIntoView({ behavior: 'smooth' });
  });

  // Modal Close handlers & Keyboard Focus Trap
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

  // Browser Back / Forward sync for permalinks
  window.addEventListener('popstate', () => {
    const parsed = parseUrlState();
    state.filters = {
      ...state.filters,
      ...parsed.filters,
      onlyFollowUp: false,
      showHidden: false
    };
    state.page = 1;
    applyFiltersToControls();
    renderCategories();
    renderJobs();
    renderSocialRadar();

    if (parsed.offerId) {
      openJobDetailModal(parsed.offerId, { pushHistory: false });
    } else if (state.openOfferId) {
      closeModal('modal-detail', { syncHistory: false });
    }
  });
}

/* ----------------------------- Bootstrap ----------------------------- */

applyTheme(loadString(STORAGE_KEYS.THEME, 'light'));
applyViewMode(state.viewMode);
bindEvents();
loadInitialData();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
