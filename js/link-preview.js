/**
 * Door Waar — Permalinks, URL State Sync, Visit History & Rich Link Preview Cards ("Vue de lien")
 * 100% CSP-compliant (zéro gestionnaire inline onclick/onerror/onload).
 * Compatible navigateur (localhost & GitHub Pages subpath) et Node.js (génération statique).
 */

import { iconSvg } from './icons.js';

const VIEWS_STORAGE_KEY = 'doorwaar_views_v1';
const DEFAULT_CANONICAL_BASE = 'https://mouhac.github.io/door-waar/';

const DOMAIN_REGISTRY = [
  {
    match: /(^|\.)senjob\.com$/i,
    label: 'Senjob',
    shortBadge: 'SJ',
    tone: 'senjob',
    icon: 'briefcase'
  },
  {
    match: /(^|\.)expat-dakar\.com$/i,
    label: 'Expat-Dakar',
    shortBadge: 'ED',
    tone: 'expat',
    icon: 'buildings'
  },
  {
    match: /(^|\.)coinafrique\.com$/i,
    label: 'CoinAfrique',
    shortBadge: 'CA',
    tone: 'coinafrique',
    icon: 'storefront'
  },
  {
    match: /(^|\.)emploisenegal\.com$/i,
    label: 'EmploiSénégal',
    shortBadge: 'ES',
    tone: 'emploisenegal',
    icon: 'file-text'
  },
  {
    match: /(^|\.)concoursn\.com$/i,
    label: 'Concoursn',
    shortBadge: 'CN',
    tone: 'concoursn',
    icon: 'seal-check'
  },
  {
    match: /(^|\.)remotive\.com$/i,
    label: 'Remotive',
    shortBadge: 'RM',
    tone: 'remotive',
    icon: 'globe-hemisphere-west'
  },
  {
    match: /(^|\.)jobicy\.com$/i,
    label: 'Jobicy',
    shortBadge: 'JB',
    tone: 'jobicy',
    icon: 'globe-hemisphere-west'
  },
  {
    match: /(^|\.)arbeitnow\.com$/i,
    label: 'Arbeitnow',
    shortBadge: 'AN',
    tone: 'arbeitnow',
    icon: 'globe'
  },
  {
    match: /(^|\.)facebook\.com$|(^|\.)fb\.com$/i,
    label: 'Facebook',
    shortBadge: 'FB',
    tone: 'facebook',
    icon: 'facebook-logo'
  },
  {
    match: /(^|\.)linkedin\.com$/i,
    label: 'LinkedIn',
    shortBadge: 'IN',
    tone: 'linkedin',
    icon: 'linkedin-logo'
  },
  {
    match: /(^|\.)instagram\.com$/i,
    label: 'Instagram',
    shortBadge: 'IG',
    tone: 'instagram',
    icon: 'instagram-logo'
  },
  {
    match: /(^|\.)google\./i,
    label: 'Google Jobs',
    shortBadge: 'GJ',
    tone: 'google',
    icon: 'magnifying-glass'
  }
];

const LISTING_ONLY_PATTERNS = [
  /google\.[^/]+\/search/i,
  /senjob\.com\/offres-d-emploi\.php$/i,
  /expat-dakar\.com\/emploi\/?(\?.*)?$/i,
  /emploisenegal\.com\/recherche-jobs-senegal\/?(\?.*)?$/i,
  /coinafrique\.com\/categorie\/offres-demploi\/?(\?.*)?$/i,
  /linkedin\.com\/jobs\/search/i
];

/* ----------------------------- Escaping & URLs ----------------------------- */

function escapeHtml(value = '') {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeParseUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed;
  } catch {
    return null;
  }
}

function getBaseAppUrl(explicitBaseUrl) {
  if (explicitBaseUrl) {
    try {
      const parsed = new URL(explicitBaseUrl);
      parsed.search = '';
      parsed.hash = '';
      return parsed.href;
    } catch {
      // Fallback below
    }
  }
  if (typeof window !== 'undefined' && window.location && window.location.origin !== 'null') {
    const { origin, pathname } = window.location;
    // If currently inside a static offer page (/offres/<slug>/), resolve back to app root
    const offresIdx = pathname.indexOf('/offres/');
    if (offresIdx !== -1) {
      return `${origin}${pathname.slice(0, offresIdx + 1)}`;
    }
    const cleanPath = pathname.endsWith('/index.html')
      ? pathname.slice(0, -'index.html'.length)
      : pathname;
    return `${origin}${cleanPath}`;
  }
  return DEFAULT_CANONICAL_BASE;
}

function slugifySegment(text = '') {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function truncateAtWordBoundary(slug, maxLen) {
  if (!slug || slug.length <= maxLen) return slug;
  const cut = slug.slice(0, maxLen);
  const lastDash = cut.lastIndexOf('-');
  return (lastDash > Math.floor(maxLen * 0.5) ? cut.slice(0, lastDash) : cut).replace(/-+$/g, '');
}

/* ----------------------------- Permalinks & Slugs ----------------------------- */

/**
 * Deterministic URL-safe slug matching scraper/generate-static-pages.mjs.
 * Example: "orca-senegal-community-manager-wp-concoursn-466772"
 */
export function buildStaticOfferSlug(job) {
  const rawId = typeof job === 'string' ? job : job?.id || '';
  const rawTitle = typeof job === 'string' ? '' : job?.title || '';

  const cleanedTitle = String(rawTitle)
    .replace(/^\s*(recrutement|offre\s+d['’]emploi|offres\s+d['’]emploi|avis\s+de\s+recrutement)\s*[:–—-]*\s*/i, '')
    .replace(/\((dakar|s[eé]n[eé]gal)[^)]*\)/gi, ' ')
    .replace(/\b(session\s+20\d{2}|h\/f|f\/h)\b/gi, ' ');

  const titlePart = truncateAtWordBoundary(slugifySegment(cleanedTitle), 44);
  const idPart = truncateAtWordBoundary(slugifySegment(rawId), 40) || 'offre';

  if (titlePart && !titlePart.endsWith(idPart)) {
    return `${titlePart}-${idPart}`;
  }
  return titlePart || idPart;
}

/**
 * Builds a shareable offer permalink preserving localhost or GitHub Pages base path.
 */
export function buildOfferPermalink(jobId, options = {}) {
  const base = getBaseAppUrl(options.baseUrl);
  const id = String(jobId || '').trim();
  if (!id) return base;
  const url = new URL(base);
  url.searchParams.set('offre', id);
  return url.href;
}

/**
 * Builds a clean filter query string omitting default 'all' / '' values.
 */
export function buildFilterQueryString(filters = {}) {
  if (!filters || typeof filters !== 'object') return '';
  const params = new URLSearchParams();

  const domain = filters.domain ?? filters.domaine ?? 'all';
  const zone = filters.workMode ?? filters.zone ?? 'all';
  const q = String(filters.search ?? filters.q ?? '').trim();
  const periode = filters.timeframe ?? filters.periode ?? 'all';
  const source = filters.source ?? 'all';
  const edu = filters.educationFilter ?? filters.edu ?? 'all';
  const sort = filters.sortBy ?? filters.sort ?? 'priority';
  const onlySaved = Boolean(filters.onlySaved ?? filters.favoris);

  if (domain && domain !== 'all') params.set('domaine', domain);
  if (zone && zone !== 'all') params.set('zone', zone);
  if (q) params.set('q', q);
  if (periode && periode !== 'all') params.set('periode', periode);
  if (source && source !== 'all') params.set('source', source);
  if (edu && edu !== 'all') params.set('edu', edu);
  if (sort && sort !== 'priority' && sort !== 'all') params.set('sort', sort);
  if (onlySaved) params.set('favoris', '1');

  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

/**
 * Builds a shareable permalink reflecting the active filters.
 */
export function buildFilterPermalink(filters = {}, options = {}) {
  const qs = buildFilterQueryString(filters);
  if (options.relative) return qs;
  const base = getBaseAppUrl(options.baseUrl);
  return `${base}${qs}`;
}

/**
 * Parses current browser URL query parameters (and legacy #offre=...) into state.
 */
export function parseUrlState(searchStr, hashStr) {
  const search = typeof searchStr === 'string'
    ? searchStr
    : (typeof window !== 'undefined' ? window.location.search : '');
  const hash = typeof hashStr === 'string'
    ? hashStr
    : (typeof window !== 'undefined' ? window.location.hash : '');

  const params = new URLSearchParams(search);
  let offerId = params.get('offre') || params.get('offer') || null;

  // Legacy hash fallback: #offre=<id>
  if (!offerId && hash) {
    const match = hash.match(/^#offre=(.+)$/i);
    if (match && match[1]) {
      try {
        offerId = decodeURIComponent(match[1]);
      } catch {
        offerId = match[1];
      }
    }
  }

  const filters = {
    domain: params.get('domaine') || params.get('domain') || 'all',
    workMode: params.get('zone') || params.get('workMode') || 'all',
    search: (params.get('q') || '').trim(),
    timeframe: params.get('periode') || params.get('timeframe') || 'all',
    source: params.get('source') || 'all',
    educationFilter: params.get('edu') || params.get('educationFilter') || 'all',
    sortBy: params.get('sort') || 'priority',
    onlySaved: params.get('favoris') === '1' || params.get('favoris') === 'true'
  };

  const hasFilters = Boolean(
    filters.domain !== 'all'
    || filters.workMode !== 'all'
    || filters.search
    || filters.timeframe !== 'all'
    || filters.source !== 'all'
    || filters.educationFilter !== 'all'
    || filters.sortBy !== 'priority'
    || filters.onlySaved
  );

  return {
    offerId: offerId ? String(offerId).trim() : null,
    filters,
    hasFilters
  };
}

/**
 * Synchronizes active offerId and/or filters to the browser URL via History API
 * without scrolling or triggering a page reload.
 */
export function syncUrlState({ offerId = null, filters = {}, replace = false } = {}) {
  if (typeof window === 'undefined' || !window.history || !window.location) return '';

  const base = getBaseAppUrl();
  const nextUrl = new URL(base);

  const filterParams = new URLSearchParams(buildFilterQueryString(filters));
  for (const [key, val] of filterParams.entries()) {
    nextUrl.searchParams.set(key, val);
  }

  if (offerId && String(offerId).trim()) {
    nextUrl.searchParams.set('offre', String(offerId).trim());
  }

  // Keep existing section hash only if it's not a legacy #offre=...
  const currentHash = window.location.hash || '';
  if (currentHash && !/^#offre=/i.test(currentHash) && !offerId) {
    nextUrl.hash = currentHash;
  }

  const targetHref = nextUrl.href;
  if (targetHref !== window.location.href) {
    try {
      const fn = replace ? 'replaceState' : 'pushState';
      window.history[fn]({ offerId: offerId || null }, '', targetHref);
    } catch {
      // Ignore History API restriction on file:// origins
    }
  }
  return targetHref;
}

/* ----------------------------- Visit History ----------------------------- */

function readViewsStore() {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(VIEWS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeViewsStore(store) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(VIEWS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Records a view for a job offer in localStorage and returns updated metadata.
 */
export function markOfferViewed(jobId) {
  const id = String(jobId || '').trim();
  if (!id) return null;

  const store = readViewsStore();
  const now = new Date().toISOString();
  const prev = store[id] && typeof store[id] === 'object' ? store[id] : null;
  const next = {
    count: (Number(prev?.count) || 0) + 1,
    firstViewedAt: prev?.firstViewedAt || now,
    lastViewedAt: now
  };
  store[id] = next;

  // Keep storage tidy (cap at 500 most recent entries)
  const entries = Object.entries(store);
  if (entries.length > 500) {
    entries
      .sort((a, b) => String(b[1]?.lastViewedAt || '').localeCompare(String(a[1]?.lastViewedAt || '')))
      .slice(500)
      .forEach(([oldKey]) => {
        delete store[oldKey];
      });
  }

  writeViewsStore(store);
  return {
    viewed: true,
    ...next,
    label: next.count > 1 ? `Vue ${next.count} fois` : 'Déjà consultée'
  };
}

/**
 * Reads local view metadata for a single job offer.
 */
export function getOfferViewMeta(jobId) {
  const id = String(jobId || '').trim();
  if (!id) {
    return { viewed: false, count: 0, firstViewedAt: null, lastViewedAt: null, label: '' };
  }
  const store = readViewsStore();
  const entry = store[id];
  if (!entry || !entry.count) {
    return { viewed: false, count: 0, firstViewedAt: null, lastViewedAt: null, label: '' };
  }
  const count = Number(entry.count) || 1;
  return {
    viewed: true,
    count,
    firstViewedAt: entry.firstViewedAt || null,
    lastViewedAt: entry.lastViewedAt || null,
    label: count > 1 ? `Vue ${count} fois` : 'Déjà consultée'
  };
}

/**
 * Returns an array of viewed offer IDs sorted by most recently viewed first.
 */
export function getViewedOfferIds() {
  const store = readViewsStore();
  return Object.entries(store)
    .filter(([, meta]) => meta && Number(meta.count) > 0)
    .sort((a, b) => String(b[1]?.lastViewedAt || '').localeCompare(String(a[1]?.lastViewedAt || '')))
    .map(([id]) => id);
}

/* ----------------------------- Domain Inspector ----------------------------- */

function truncatePath(pathname, maxLen = 44) {
  const clean = String(pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/') return '/';
  let decoded = clean;
  try {
    decoded = decodeURIComponent(clean);
  } catch {
    decoded = clean;
  }
  if (decoded.length <= maxLen) return decoded;
  return `${decoded.slice(0, maxLen - 1)}…`;
}

function isUrlDirectOffer(parsed) {
  if (!parsed) return false;
  const full = parsed.href;
  if (LISTING_ONLY_PATTERNS.some((rx) => rx.test(full))) return false;
  const cleanPath = parsed.pathname.replace(/\/+$/, '');
  return cleanPath.length > 1;
}

/**
 * Safely inspects a URL and returns structured domain metadata & platform tone.
 */
export function getDomainInfo(url, fallbackSource = '') {
  const parsed = safeParseUrl(url);
  if (!parsed) {
    const label = String(fallbackSource || 'Source externe').trim();
    return {
      host: '',
      displayPath: '',
      faviconUrl: '',
      platformLabel: label,
      shortBadge: label.slice(0, 2).toUpperCase() || 'DW',
      isDirect: false,
      isHttps: false,
      tone: 'default',
      icon: 'globe',
      safeUrl: ''
    };
  }

  const host = parsed.hostname.replace(/^www\./i, '');
  const isHttps = parsed.protocol === 'https:';
  const queryParam = parsed.searchParams.get('q') || '';

  // Detect Google site:facebook.com / site:instagram.com radar searches
  let matched = null;
  if (/(^|\.)google\./i.test(host) && /site:facebook\.com/i.test(queryParam)) {
    matched = DOMAIN_REGISTRY.find((d) => d.tone === 'facebook');
  } else if (/(^|\.)google\./i.test(host) && /site:instagram\.com/i.test(queryParam)) {
    matched = DOMAIN_REGISTRY.find((d) => d.tone === 'instagram');
  } else {
    matched = DOMAIN_REGISTRY.find((d) => d.match.test(host)) || null;
  }

  const platformLabel = matched?.label || String(fallbackSource || host).trim();
  const shortBadge = matched?.shortBadge || host.replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase() || 'DW';
  const tone = matched?.tone || 'default';
  const icon = matched?.icon || 'globe';
  const isDirect = isUrlDirectOffer(parsed);

  return {
    host,
    displayPath: truncatePath(parsed.pathname, 42),
    faviconUrl: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`,
    platformLabel,
    shortBadge,
    isDirect,
    isHttps,
    tone,
    icon,
    safeUrl: parsed.href
  };
}

/* ----------------------------- Share Helpers ----------------------------- */

/**
 * Generates ready-to-share URLs (permalink, WhatsApp, LinkedIn) for a job offer.
 */
export function buildShareLinks(job = {}, options = {}) {
  const permalink = buildOfferPermalink(job.id, options);
  const base = getBaseAppUrl(options.baseUrl);
  const slug = buildStaticOfferSlug(job);
  const staticUrl = new URL(`offres/${slug}/`, base).href;

  const title = String(job.title || 'Offre d’emploi').trim();
  const company = String(job.company || '').trim();
  const location = String(job.location || '').trim();

  const metaParts = [company, location].filter(Boolean).join(' • ');
  const shareText = metaParts
    ? `Opportunité sur Door Waar : ${title} (${metaParts}) — ${permalink}`
    : `Opportunité sur Door Waar : ${title} — ${permalink}`;

  return {
    permalink,
    staticUrl,
    shareText,
    whatsappUrl: `https://wa.me/?text=${encodeURIComponent(shareText)}`,
    linkedinUrl: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(permalink)}`
  };
}

/* ----------------------------- Rich Link Preview Cards ----------------------------- */

function isValidHttpsImageUrl(url) {
  const parsed = safeParseUrl(url);
  return Boolean(parsed && parsed.protocol === 'https:');
}

function renderShareIconSvg(kind) {
  if (kind === 'whatsapp') {
    return `<svg class="icon" width="14" height="14" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="M187.58,144.84l-32-16a8,8,0,0,0-8,.5l-14.69,9.8a40.55,40.55,0,0,1-16-16l9.8-14.69a8,8,0,0,0,.5-8l-16-32A8,8,0,0,0,104,64a40,40,0,0,0-40,40,88.1,88.1,0,0,0,88,88,40,40,0,0,0,40-40A8,8,0,0,0,187.58,144.84ZM152,176a72.08,72.08,0,0,1-72-72A24,24,0,0,1,99.29,80.46l11.48,23L101,118a8,8,0,0,0-.73,7.51,56.47,56.47,0,0,0,30.15,30.15A8,8,0,0,0,138,155l14.61-9.74,23,11.48A24,24,0,0,1,152,176ZM128,24A104,104,0,0,0,36.18,176.88L24.83,210.93a16,16,0,0,0,20.24,20.24l34.05-11.35A104,104,0,1,0,128,24Zm0,192a87.87,87.87,0,0,1-44.06-11.81,8,8,0,0,0-6.54-.67L40,216,52.47,178.6a8,8,0,0,0-.66-6.54A88,88,0,1,1,128,216Z"/></svg>`;
  }
  if (kind === 'link') {
    return `<svg class="icon" width="14" height="14" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="M137.54,186.36a8,8,0,0,1,0,11.31l-9.94,10A56,56,0,0,1,48.38,128.4L72.5,104.28A56,56,0,0,1,149.31,102a8,8,0,1,1-10.64,12,40,40,0,0,0-54.85,1.63L59.7,139.72a40,40,0,0,0,56.58,56.58l9.94-9.94A8,8,0,0,1,137.54,186.36Zm70.08-138a56.08,56.08,0,0,0-79.22,0l-9.94,9.95a8,8,0,0,0,11.32,11.31l9.94-9.94a40,40,0,0,1,56.58,56.58L172.18,140.4A40,40,0,0,1,117.33,142,8,8,0,1,0,106.69,154a56,56,0,0,0,76.81-2.26l24.12-24.12A56.08,56.08,0,0,0,207.62,48.38Z"/></svg>`;
  }
  return iconSvg('arrow-square-out', 'icon', 14);
}

/**
 * Renders an accessible, CSP-safe Rich Link Preview Card ("Vue de lien").
 *
 * @param {object} item - Job or link object ({ id, title, company, location, source, url, ogImage, publishedAt })
 * @param {object} [options]
 * @param {'compact'|'full'} [options.variant='compact']
 * @param {boolean} [options.showShare=true]
 * @param {boolean} [options.showThumbnail=true]
 * @param {boolean} [options.showViewStatus=true]
 * @param {string} [options.permalink]
 */
export function renderLinkPreviewCard(item = {}, options = {}) {
  const variant = options.variant === 'full' ? 'full' : 'compact';
  const showShare = options.showShare !== false;
  const showThumbnail = options.showThumbnail !== false;
  const showViewStatus = options.showViewStatus !== false;

  const domain = getDomainInfo(item.url, item.source);
  const share = item.id ? buildShareLinks(item) : null;
  const permalink = options.permalink || share?.permalink || domain.safeUrl || '';
  const viewMeta = showViewStatus && item.id ? getOfferViewMeta(item.id) : { viewed: false, count: 0, label: '' };
  const hasThumb = showThumbnail && isValidHttpsImageUrl(item.ogImage);

  const verifiedClass = domain.isDirect ? 'lp-pill-verified' : 'lp-pill-external';
  const verifiedText = domain.isDirect ? 'Lien direct vérifié' : 'Lien externe';
  const verifiedIcon = domain.isDirect ? iconSvg('seal-check', 'icon', 13) : iconSvg('globe', 'icon', 13);

  const hostLine = domain.host
    ? `${escapeHtml(domain.host)}<span class="lp-path">${escapeHtml(domain.displayPath)}</span>`
    : escapeHtml(domain.platformLabel);

  const viewedBadgeHtml = viewMeta.viewed
    ? `<span class="viewed-badge" title="Consultée localement">${iconSvg('check-circle', 'icon', 12)}<span>${escapeHtml(viewMeta.label)}</span></span>`
    : '';

  if (variant === 'compact') {
    const compactActions = [];
    if (showShare && permalink) {
      compactActions.push(`
        <button
          type="button"
          class="lp-btn lp-btn-ghost"
          data-action="copy-permalink"
          data-copy-url="${escapeHtml(permalink)}"
          data-job-id="${escapeHtml(item.id || '')}"
          title="Copier le permalien de cette offre"
          aria-label="Copier le permalien"
        >
          ${renderShareIconSvg('link')}
          <span>Lien</span>
        </button>
      `);
    }
    if (domain.safeUrl) {
      compactActions.push(`
        <a
          class="lp-btn lp-btn-subtle"
          href="${escapeHtml(domain.safeUrl)}"
          target="_blank"
          rel="noopener noreferrer"
          title="Ouvrir sur ${escapeHtml(domain.platformLabel)}"
        >
          <span>Source</span>
          ${iconSvg('arrow-square-out', 'icon', 13)}
        </a>
      `);
    }

    return `
      <div class="link-preview-card link-preview-compact tone-${escapeHtml(domain.tone)}" data-lp-host="${escapeHtml(domain.host)}">
        <div class="lp-compact-main">
          <span class="lp-site-badge tone-${escapeHtml(domain.tone)}" aria-hidden="true">
            ${iconSvg(domain.icon, 'icon', 15)}
          </span>
          <div class="lp-url-stack">
            <div class="lp-url-top">
              <span class="lp-platform-name">${escapeHtml(domain.platformLabel)}</span>
              <span class="lp-pill ${verifiedClass}">${verifiedIcon}<span>${verifiedText}</span></span>
              ${viewedBadgeHtml}
            </div>
            <div class="lp-url-line" title="${escapeHtml(domain.safeUrl || domain.host)}">${hostLine}</div>
          </div>
        </div>
        ${compactActions.length > 0 ? `<div class="lp-compact-actions">${compactActions.join('')}</div>` : ''}
      </div>
    `;
  }

  // Full variant (Job Detail Modal & standalone rich preview)
  const metaBits = [item.company, item.location, item.contractType].filter(Boolean);
  const fullShareHtml = [];

  if (showShare && permalink) {
    fullShareHtml.push(`
      <button
        type="button"
        class="lp-btn lp-btn-outline"
        data-action="copy-permalink"
        data-copy-url="${escapeHtml(permalink)}"
        data-job-id="${escapeHtml(item.id || '')}"
      >
        ${iconSvg('copy', 'icon', 14)}
        <span>Permalien</span>
      </button>
    `);
  }
  if (showShare && share?.whatsappUrl) {
    fullShareHtml.push(`
      <a
        class="lp-btn lp-btn-whatsapp"
        href="${escapeHtml(share.whatsappUrl)}"
        target="_blank"
        rel="noopener noreferrer"
      >
        ${renderShareIconSvg('whatsapp')}
        <span>WhatsApp</span>
      </a>
    `);
  }
  if (showShare && share?.linkedinUrl) {
    fullShareHtml.push(`
      <a
        class="lp-btn lp-btn-linkedin"
        href="${escapeHtml(share.linkedinUrl)}"
        target="_blank"
        rel="noopener noreferrer"
      >
        ${iconSvg('linkedin-logo', 'icon', 14)}
        <span>LinkedIn</span>
      </a>
    `);
  }
  if (domain.safeUrl) {
    fullShareHtml.push(`
      <a
        class="lp-btn lp-btn-primary"
        href="${escapeHtml(domain.safeUrl)}"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span>Ouvrir la source</span>
        ${iconSvg('arrow-square-out', 'icon', 14)}
      </a>
    `);
  }

  return `
    <section class="link-preview-card link-preview-full tone-${escapeHtml(domain.tone)}" aria-label="Aperçu du lien source">
      <div class="lp-full-body">
        <div class="lp-full-content">
          <div class="lp-full-header">
            <span class="lp-site-badge lp-site-badge-lg tone-${escapeHtml(domain.tone)}" aria-hidden="true">
              ${iconSvg(domain.icon, 'icon', 18)}
            </span>
            <div class="lp-url-stack">
              <div class="lp-url-top">
                <span class="lp-platform-name">${escapeHtml(domain.platformLabel)}</span>
                <span class="lp-pill ${verifiedClass}">${verifiedIcon}<span>${verifiedText}</span></span>
                ${viewedBadgeHtml}
              </div>
              <div class="lp-url-line" title="${escapeHtml(domain.safeUrl || domain.host)}">${hostLine}</div>
            </div>
          </div>

          ${item.title ? `<h4 class="lp-title">${escapeHtml(item.title)}</h4>` : ''}
          ${metaBits.length > 0 ? `<p class="lp-meta">${escapeHtml(metaBits.join(' • '))}</p>` : ''}
        </div>

        ${hasThumb ? `
          <div class="lp-thumb-wrap">
            <img
              class="lp-thumb"
              src="${escapeHtml(item.ogImage)}"
              alt="Aperçu ${escapeHtml(item.title || domain.platformLabel)}"
              loading="lazy"
              decoding="async"
              referrerpolicy="no-referrer"
            />
          </div>
        ` : ''}
      </div>

      ${fullShareHtml.length > 0 ? `<div class="lp-actions-row">${fullShareHtml.join('')}</div>` : ''}
    </section>
  `;
}

/* ----------------------------- Radar Link Preview Cards ----------------------------- */

function extractRadarQueryPreview(url, explicitQuery = '') {
  if (explicitQuery && explicitQuery.trim()) return explicitQuery.trim();
  const parsed = safeParseUrl(url);
  if (!parsed) return '';
  const q = parsed.searchParams.get('q') || parsed.searchParams.get('keywords') || '';
  return q.replace(/\s+/g, ' ').trim();
}

function getTimeframeLabel(timeframe, url = '') {
  if (timeframe === 'today' || /tbs=qdr:d|f_TPR=r86400/i.test(url)) return 'Dernières 24h';
  if (timeframe === 'week' || /tbs=qdr:w|f_TPR=r604800/i.test(url)) return '7 derniers jours';
  if (timeframe === 'month' || /tbs=qdr:m|f_TPR=r2592000/i.test(url)) return '30 derniers jours';
  return 'Temps réel';
}

/**
 * Renders an enhanced Rich Link Preview Card for a Social Radar channel.
 */
export function renderRadarLinkPreview(channel = {}, options = {}) {
  const domain = getDomainInfo(channel.url, channel.name);
  const queryPreview = extractRadarQueryPreview(channel.url, options.query || channel.query || '');
  const timeframeLabel = getTimeframeLabel(options.timeframe || channel.timeframe, channel.url);
  const iconName = channel.icon || domain.icon || 'globe';
  const safeHref = domain.safeUrl || '#';

  const shortQuery = queryPreview.length > 68
    ? `${queryPreview.slice(0, 67)}…`
    : queryPreview;

  return `
    <article class="radar-card radar-preview-card tone-${escapeHtml(domain.tone)}" data-radar-id="${escapeHtml(channel.id || '')}">
      <div class="radar-preview-head">
        <span class="lp-site-badge lp-site-badge-lg tone-${escapeHtml(domain.tone)}" aria-hidden="true">
          ${iconSvg(iconName, 'icon', 20)}
        </span>
        <div class="radar-preview-meta">
          <span class="radar-domain-host">${escapeHtml(domain.host || domain.platformLabel)}</span>
          <span class="radar-time-pill">
            ${iconSvg('clock', 'icon', 12)}
            <span>${escapeHtml(timeframeLabel)}</span>
          </span>
        </div>
      </div>

      <h3 class="radar-preview-title">${escapeHtml(channel.name || domain.platformLabel)}</h3>
      <p class="radar-preview-desc">${escapeHtml(channel.desc || '')}</p>

      ${shortQuery ? `
        <div class="radar-query-box" title="${escapeHtml(queryPreview)}">
          ${iconSvg('magnifying-glass', 'icon', 13)}
          <span>${escapeHtml(shortQuery)}</span>
        </div>
      ` : `
        <div class="radar-query-box radar-query-direct" title="${escapeHtml(safeHref)}">
          ${iconSvg('seal-check', 'icon', 13)}
          <span>${escapeHtml(domain.host + domain.displayPath)}</span>
        </div>
      `}

      <div class="radar-preview-actions">
        <button
          type="button"
          class="lp-btn lp-btn-outline"
          data-action="copy-url"
          data-copy-url="${escapeHtml(safeHref)}"
          aria-label="Copier le lien ${escapeHtml(channel.name || '')}"
        >
          ${iconSvg('copy', 'icon', 14)}
          <span>Copier</span>
        </button>
        <a
          class="lp-btn lp-btn-primary"
          href="${escapeHtml(safeHref)}"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>Ouvrir</span>
          ${iconSvg('arrow-square-out', 'icon', 14)}
        </a>
      </div>
    </article>
  `;
}

/* ----------------------------- Clipboard & Delegation Helpers ----------------------------- */

/**
 * Copies text to the clipboard safely with textarea fallback.
 */
export async function copyTextToClipboard(text) {
  if (!text) return false;
  if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Optional CSP-safe delegated listener for copy-permalink / copy-url buttons inside any container.
 */
export function bindLinkPreviewActions(root, onCopied) {
  if (!root || typeof root.addEventListener !== 'function') return () => {};
  const handler = async (event) => {
    const btn = event.target?.closest?.('[data-action="copy-permalink"], [data-action="copy-url"]');
    if (!btn || !root.contains(btn)) return;
    event.preventDefault();
    event.stopPropagation();

    const urlToCopy = btn.getAttribute('data-copy-url') || '';
    const ok = await copyTextToClipboard(urlToCopy);
    if (ok) {
      btn.classList.add('is-copied');
      const labelSpan = btn.querySelector('span');
      const prevText = labelSpan ? labelSpan.textContent : '';
      if (labelSpan) labelSpan.textContent = 'Copié';
      setTimeout(() => {
        btn.classList.remove('is-copied');
        if (labelSpan && prevText) labelSpan.textContent = prevText;
      }, 1800);
    }
    if (typeof onCopied === 'function') {
      onCopied(ok, urlToCopy, btn);
    }
  };

  root.addEventListener('click', handler);
  return () => root.removeEventListener('click', handler);
}
