import {
  DOMAIN_CATALOG,
  DEFAULT_USER_PROFILE,
  filterAndRankJobs,
  generateApplicationPitch,
  analyzeRawJobPost,
  sanitizeUrl,
  isDirectOfferUrl,
  detectDomains,
  formatStructuredDescription
} from './scoring.js';
import { buildSocialRadarChannels } from './social-radar.js';
import { iconSvg } from './icons.js';

const STORAGE_KEYS = {
  PROFILE: 'doorwaar_profile_v2',
  TRACKER: 'doorwaar_tracker_v2',
  IMPORTED: 'doorwaar_imported_v2'
};

const AVATAR_PALETTES = [
  '#3C65F5', '#0F8A5F', '#05264E', '#2563EB', '#0E7490', '#4338CA', '#B45309'
];

const state = {
  jobs: [],
  meta: null,
  profile: loadJson(STORAGE_KEYS.PROFILE, structuredClone(DEFAULT_USER_PROFILE)),
  tracker: loadJson(STORAGE_KEYS.TRACKER, {}),
  importedJobs: loadJson(STORAGE_KEYS.IMPORTED, []),
  filters: {
    search: '',
    timeframe: 'all',
    domain: 'all',
    workMode: 'all',
    source: 'all',
    educationFilter: 'all',
    sortBy: 'priority',
    onlySaved: false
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

function escapeHtml(str = '') {
  return String(str)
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

function hasActiveFilters() {
  const f = state.filters;
  return Boolean(
    f.search.trim()
    || f.timeframe !== 'all'
    || f.domain !== 'all'
    || f.workMode !== 'all'
    || f.source !== 'all'
    || f.educationFilter !== 'all'
    || f.onlySaved
  );
}

/* ----------------------------- Rendering ----------------------------- */

function populateHeroDomainDropdown() {
  const select = document.getElementById('hero-domain-select');
  select.innerHTML = '<option value="all">Tous les domaines</option>'
    + DOMAIN_CATALOG.map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.label)}</option>`).join('');
  select.value = state.filters.domain;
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

function renderCategories() {
  const container = document.getElementById('category-grid');
  const allRanked = filterAndRankJobs(getAllJobs(), {}, state.profile);

  const cards = DOMAIN_CATALOG.map((domain) => {
    const count = allRanked.filter((j) => j._analysis.domains.includes(domain.id)).length;
    const active = state.filters.domain === domain.id;
    return `
      <button
        type="button"
        class="category-card ${active ? 'active' : ''}"
        data-category-type="domain"
        data-category-value="${escapeHtml(domain.id)}"
        aria-pressed="${active}"
      >
        <span class="category-icon">${iconSvg(domain.icon, 'icon', 24)}</span>
        <span class="category-info">
          <span class="category-title">${escapeHtml(domain.label)}</span>
          <span class="category-count">${count} offre${count > 1 ? 's' : ''} disponible${count > 1 ? 's' : ''}</span>
        </span>
      </button>
    `;
  });

  // 8e carte symétrique : Télétravail International (grille 4x2 JobBox)
  const remoteCount = allRanked.filter((j) => j.workMode === 'remote').length;
  const remoteActive = state.filters.workMode === 'remote' && state.filters.domain === 'all';
  cards.push(`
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
  `);

  container.innerHTML = cards.join('');
}

function renderProfileSummaryAndModal() {
  const modeLabels = {
    'bac-licence-certifs': 'Bac / Licence + Certifications',
    'sans-diplome': 'Compétences & Portfolio prioritaires',
    master: 'Tous diplômes (Master inclus)'
  };
  const modeText = modeLabels[state.profile.educationMode] || modeLabels['bac-licence-certifs'];
  const domCount = (state.profile.selectedDomains || []).length;
  const skillCount = (state.profile.customSkills || []).length;

  const summaryEl = document.getElementById('profile-summary-line');
  if (summaryEl) {
    summaryEl.textContent = `Mode actif : ${modeText} • ${domCount} domaine${domCount > 1 ? 's' : ''} suivi${domCount > 1 ? 's' : ''} • ${skillCount} compétence${skillCount > 1 ? 's' : ''} clé${skillCount > 1 ? 's' : ''}`;
  }

  // Modal controls
  const chipsContainer = document.getElementById('domain-chips');
  const selected = new Set(state.profile.selectedDomains || []);
  chipsContainer.innerHTML = DOMAIN_CATALOG.map((d) => {
    const isActive = selected.has(d.id);
    return `
      <button
        type="button"
        class="domain-chip ${isActive ? 'active' : ''}"
        data-profile-domain="${escapeHtml(d.id)}"
        aria-pressed="${isActive}"
      >
        ${iconSvg(d.icon, 'icon', 16)}
        <span>${escapeHtml(d.shortLabel)}</span>
      </button>
    `;
  }).join('');

  document.getElementById('profile-edu-mode').value = state.profile.educationMode || 'bac-licence-certifs';
  document.getElementById('toggle-certifs').checked = Boolean(state.profile.prioritizeCertifications);
  document.getElementById('toggle-polyvalence').checked = Boolean(state.profile.prioritizePolyvalence);

  const skillsEl = document.getElementById('custom-skills-list');
  skillsEl.innerHTML = (state.profile.customSkills || []).map((s) => `
    <span class="skill-chip-rm">
      <span>${escapeHtml(s)}</span>
      <button type="button" data-remove-skill="${escapeHtml(s)}" aria-label="Retirer ${escapeHtml(s)}">
        ${iconSvg('x', 'icon', 12)}
      </button>
    </span>
  `).join('');
}

function renderSocialRadar() {
  const grid = document.getElementById('social-radar-grid');
  const channels = buildSocialRadarChannels({
    query: state.filters.search,
    timeframe: state.filters.timeframe === 'all' ? 'week' : state.filters.timeframe
  });

  grid.innerHTML = channels.map((ch) => `
    <a class="radar-card" href="${escapeHtml(ch.url)}" target="_blank" rel="noopener noreferrer">
      <div class="radar-card-top">
        <span class="radar-icon-box">${iconSvg(ch.icon, 'icon', 22)}</span>
        <span class="radar-ext-icon">${iconSvg('arrow-square-out', 'icon', 16)}</span>
      </div>
      <h3>${escapeHtml(ch.name)}</h3>
      <p>${escapeHtml(ch.desc)}</p>
      <span class="radar-cta">
        <span>Ouvrir la recherche</span>
        ${iconSvg('arrow-right', 'icon', 14)}
      </span>
    </a>
  `).join('');
}

function renderJobs() {
  const allJobs = getAllJobs();
  let ranked = filterAndRankJobs(allJobs, state.filters, state.profile);

  if (state.filters.onlySaved) {
    ranked = ranked.filter((j) => {
      const t = state.tracker[j.id];
      return Boolean(t && (t.saved || t.applied));
    });
  }

  // Global stats
  const allRanked = filterAndRankJobs(allJobs, {}, state.profile);
  const topCount = allRanked.filter((j) => j._analysis.score >= 84).length;
  const accessibleCount = allRanked.filter(
    (j) => j._analysis.education.level !== 'master' || j._analysis.education.certificationsAccepted
  ).length;
  const trackedCount = Object.values(state.tracker).filter((t) => t && (t.saved || t.applied)).length;
  const appliedCount = Object.values(state.tracker).filter((t) => t && t.applied).length;

  document.getElementById('stat-total').textContent = String(allJobs.length);
  document.getElementById('stat-top').textContent = String(topCount);
  document.getElementById('stat-accessible').textContent = String(accessibleCount);
  document.getElementById('stat-applied').textContent = String(appliedCount);
  document.getElementById('saved-count').textContent = String(trackedCount);
  document.getElementById('results-count-badge').textContent = `${ranked.length} offre${ranked.length > 1 ? 's' : ''}`;
  document.getElementById('btn-reset-filters-inline').hidden = !hasActiveFilters();

  const resultsTitle = document.getElementById('results-title');
  const resultsSubtitle = document.getElementById('results-subtitle');
  if (state.filters.domain !== 'all') {
    const activeDomain = DOMAIN_CATALOG.find((d) => d.id === state.filters.domain);
    resultsTitle.textContent = activeDomain ? `Offres — ${activeDomain.label}` : 'Offres du jour';
    resultsSubtitle.textContent = `Affichage strict des offres spécifiques à la catégorie « ${activeDomain?.label || state.filters.domain} ».`;
  } else if (state.filters.workMode === 'remote') {
    resultsTitle.textContent = 'Offres — Télétravail & Remote';
    resultsSubtitle.textContent = 'Postes 100% à distance accessibles depuis le Sénégal et à l’international.';
  } else {
    resultsTitle.textContent = 'Offres du jour';
    resultsSubtitle.textContent = "Classées par ordre de priorité selon l'adéquation avec votre profil et l'ouverture aux certifications.";
  }

  const grid = document.getElementById('jobs-grid');
  const empty = document.getElementById('empty-state');

  if (ranked.length === 0) {
    grid.innerHTML = '';
    empty.hidden = false;
    return;
  }

  empty.hidden = true;
  grid.innerHTML = ranked.map((job, idx) => renderJobCard(job, idx)).join('');
}

function renderJobCard(job, index) {
  const { score, skills, education, ageDays, reasons } = job._analysis;
  const tracked = state.tracker[job.id] || {};
  const safeUrl = sanitizeUrl(job.url);
  const directOfferUrl = isDirectOfferUrl(safeUrl) ? safeUrl : '';
  const mailtoHref = job.applyEmail
    ? `mailto:${encodeURIComponent(job.applyEmail)}?subject=${encodeURIComponent(`Candidature — ${job.title}`)}`
    : '';
  const applyHref = directOfferUrl || mailtoHref || safeUrl;
  const applyLabel = directOfferUrl ? 'Postuler' : mailtoHref ? 'Email' : 'Voir';

  const matchClass = score >= 84 ? 'match-top' : score >= 72 ? 'match-high' : 'match-good';
  const isStrictMaster = education.level === 'master' && !education.certificationsAccepted;
  const eduText = isStrictMaster ? 'Master requis' : 'Bac / Licence / Certifs OK';
  const eduClass = isStrictMaster ? 'job-meta-warn' : 'job-meta-certif';

  const modeLabel = job.workMode === 'remote'
    ? '100% Télétravail'
    : job.workMode === 'hybrid'
      ? 'Hybride'
      : job.contractType || 'Sur site';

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
          <span class="match-badge ${matchClass}" title="Rang #${index + 1} — Score de compatibilité ${score}/100">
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
          >
            ${iconSvg('bookmark-simple', 'icon', 16)}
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
          <span class="job-source-name">${escapeHtml(job.source || 'Direct')}</span>
          <span class="job-deadline">
            ${job.deadline ? `Limite : ${escapeHtml(job.deadline)}` : escapeHtml(job.contractType || 'Offre active')}
          </span>
          <button
            type="button"
            class="applied-toggle ${tracked.applied ? 'active' : ''}"
            data-action="toggle-applied"
            data-job-id="${escapeHtml(job.id)}"
            aria-pressed="${Boolean(tracked.applied)}"
          >
            ${iconSvg('check-circle', 'icon', 13)}
            <span>${tracked.applied ? 'Postulé' : 'Marquer postulé'}</span>
          </button>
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

function openJobDetailModal(jobId) {
  const all = filterAndRankJobs(getAllJobs(), {}, state.profile);
  const job = all.find((j) => j.id === jobId);
  if (!job) return;

  const { score, tier, breakdown, education, skills, reasons } = job._analysis;
  const tracked = state.tracker[job.id] || {};
  const pitch = generateApplicationPitch(job, job._analysis, state.profile);
  const safeUrl = sanitizeUrl(job.url);
  const structured = formatStructuredDescription(job.description || job._summary);
  const modeLabel = job.workMode === 'remote'
    ? '100% Télétravail'
    : job.workMode === 'hybrid'
      ? 'Hybride'
      : 'Sur site';

  const body = document.getElementById('modal-detail-body');
  body.innerHTML = `
    <div class="modal-header-block">
      <span class="match-badge ${score >= 84 ? 'match-top' : 'match-high'}" style="margin-bottom: 10px;">
        ${iconSvg(tier.icon || 'lightning', 'icon', 14)}
        <span>${escapeHtml(tier.label)} — Score ${score}/100</span>
      </span>
      <h2 id="modal-detail-title" class="detail-title">${escapeHtml(job.title)}</h2>
      <p class="modal-subtitle">
        <strong>${escapeHtml(job.company)}</strong> • ${escapeHtml(job.location)} • Source : ${escapeHtml(job.source)}
        ${job.publishedAt ? `• Publiée le ${escapeHtml(formatFrenchDate(job.publishedAt))}` : ''}
      </p>
    </div>

    <div class="breakdown-grid">
      ${renderBar('Compétences et domaines', breakdown.domainAndSkills, 46)}
      ${renderBar('Accessibilité diplôme / certifs', breakdown.diplomaFit, 24)}
      ${renderBar('Fraîcheur de l’offre', breakdown.freshness, 18)}
      ${renderBar('Polyvalence et modalité', breakdown.versatilityAndMode, 12)}
    </div>

    <div class="detail-section detail-summary-card">
      <h3 class="detail-section-title">Résumé clair de l'opportunité</h3>
      <p class="detail-lead-p">${escapeHtml(job._summary)}</p>
      ${reasons.length ? `
        <div class="detail-subhead">Pourquoi cette offre vous correspond</div>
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
        <span class="detail-info-label">Accès diplôme / certifications</span>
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

    ${skills.length ? `
      <div class="job-tags" style="margin-bottom: 18px;">
        ${skills.map((s) => `<span class="job-tag">${escapeHtml(s)}</span>`).join('')}
      </div>
    ` : ''}

    <div class="detail-section">
      <h3 class="detail-section-title">Message de candidature prêt à envoyer (Email / LinkedIn / WhatsApp)</h3>
      <div id="pitch-content" class="pitch-box">${escapeHtml(pitch)}</div>
    </div>

    <div class="modal-footer-actions">
      <button type="button" id="btn-modal-applied" class="btn btn-outline btn-sm">
        ${iconSvg('check-circle', 'icon', 16)}
        <span>${tracked.applied ? 'Candidature marquée envoyée' : 'Marquer comme postulé'}</span>
      </button>
      <button type="button" id="btn-copy-pitch" class="btn btn-outline btn-sm">
        ${iconSvg('copy', 'icon', 16)}
        <span>Copier le message</span>
      </button>
      ${job.applyEmail ? `
        <a
          class="btn btn-primary btn-sm"
          href="mailto:${encodeURIComponent(job.applyEmail)}?subject=${encodeURIComponent(`Candidature — ${job.title}`)}&body=${encodeURIComponent(pitch)}"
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

  document.getElementById('btn-copy-pitch')?.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    try {
      await navigator.clipboard.writeText(pitch);
      btn.querySelector('span').textContent = 'Message copié';
      setTimeout(() => { btn.querySelector('span').textContent = 'Copier le message'; }, 2200);
    } catch {
      btn.querySelector('span').textContent = 'Sélectionnez le texte ci-dessus';
    }
  });

  document.getElementById('btn-modal-applied')?.addEventListener('click', (ev) => {
    const prev = state.tracker[job.id] || {};
    const nextApplied = !prev.applied;
    state.tracker[job.id] = { ...prev, applied: nextApplied, saved: true };
    saveJson(STORAGE_KEYS.TRACKER, state.tracker);
    ev.currentTarget.querySelector('span').textContent = nextApplied
      ? 'Candidature marquée envoyée'
      : 'Marquer comme postulé';
    renderJobs();
  });

  openModal('modal-detail');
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

function openModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.hidden = false;
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.hidden = true;
    document.body.style.overflow = '';
  }
}

function resetAllFilters() {
  state.filters = {
    search: '',
    timeframe: 'all',
    domain: 'all',
    workMode: 'all',
    source: 'all',
    educationFilter: 'all',
    sortBy: 'priority',
    onlySaved: false
  };
  document.getElementById('search-input').value = '';
  document.getElementById('hero-domain-select').value = 'all';
  document.getElementById('hero-zone-select').value = 'all';
  document.getElementById('filter-workmode').value = 'all';
  document.getElementById('filter-education').value = 'all';
  document.getElementById('filter-source').value = 'all';
  document.getElementById('filter-sort').value = 'priority';
  document.getElementById('btn-only-saved').setAttribute('aria-pressed', 'false');
  document.querySelectorAll('.tabs-bar .tab-btn[data-timeframe]').forEach((b) => {
    const isAll = b.dataset.timeframe === 'all';
    b.classList.toggle('active', isAll);
    b.setAttribute('aria-selected', String(isAll));
  });
  renderCategories();
  renderJobs();
  renderSocialRadar();
}

/* ----------------------------- Data Loading & Live Sync ----------------------------- */

async function loadInitialData() {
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
  populateSourceDropdown();
  renderProfileSummaryAndModal();
  renderCategories();
  renderJobs();
  renderSocialRadar();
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
        description: String(j.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 500)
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
        description: String(j.jobExcerpt || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 500)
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
    showNotice('Flux à jour. Les portails sénégalais sont actualisés automatiquement toutes les 6 heures via GitHub Actions.', 5500);
  }
}

/* ----------------------------- Event Bindings ----------------------------- */

function bindEvents() {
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

  // Open profile & importer modals
  document.getElementById('nav-open-profile').addEventListener('click', () => openModal('modal-profile'));
  document.getElementById('btn-open-profile').addEventListener('click', () => openModal('modal-profile'));
  document.getElementById('btn-open-importer').addEventListener('click', () => openModal('modal-importer'));
  document.getElementById('btn-banner-importer').addEventListener('click', () => openModal('modal-importer'));
  document.getElementById('btn-live-sync').addEventListener('click', syncLivePublicApis);

  // Hero Search Bar
  document.getElementById('hero-domain-select').addEventListener('change', (e) => {
    state.filters.domain = e.target.value;
    renderCategories();
    renderJobs();
  });

  document.getElementById('hero-zone-select').addEventListener('change', (e) => {
    state.filters.workMode = e.target.value;
    document.getElementById('filter-workmode').value = e.target.value;
    renderCategories();
    renderJobs();
  });

  document.getElementById('search-input').addEventListener('input', (e) => {
    state.filters.search = e.target.value;
    renderJobs();
    renderSocialRadar();
  });

  document.getElementById('hero-search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    state.filters.search = document.getElementById('search-input').value;
    state.filters.domain = document.getElementById('hero-domain-select').value;
    state.filters.workMode = document.getElementById('hero-zone-select').value;
    document.getElementById('filter-workmode').value = state.filters.workMode;
    renderCategories();
    renderJobs();
    renderSocialRadar();
    document.getElementById('offres').scrollIntoView({ behavior: 'smooth' });
  });

  // Popular Searches
  document.querySelectorAll('[data-quick-search]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const term = btn.dataset.quickSearch;
      state.filters.search = term;
      state.filters.domain = 'all';
      state.filters.onlySaved = false;
      document.getElementById('search-input').value = term;
      document.getElementById('hero-domain-select').value = 'all';
      document.getElementById('btn-only-saved').setAttribute('aria-pressed', 'false');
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

    state.filters.onlySaved = false;
    document.getElementById('btn-only-saved').setAttribute('aria-pressed', 'false');

    if (categoryType === 'domain') {
      const nextDomain = state.filters.domain === categoryValue ? 'all' : categoryValue;
      state.filters.domain = nextDomain;
      if (nextDomain !== 'all' && state.filters.workMode === 'remote') {
        state.filters.workMode = 'all';
        document.getElementById('hero-zone-select').value = 'all';
        document.getElementById('filter-workmode').value = 'all';
      }
      document.getElementById('hero-domain-select').value = state.filters.domain;
    } else if (categoryType === 'remote') {
      const nextMode = state.filters.workMode === 'remote' ? 'all' : 'remote';
      state.filters.workMode = nextMode;
      state.filters.domain = 'all';
      document.getElementById('hero-domain-select').value = 'all';
      document.getElementById('hero-zone-select').value = nextMode;
      document.getElementById('filter-workmode').value = nextMode;
    }

    renderCategories();
    renderJobs();
    document.getElementById('offres').scrollIntoView({ behavior: 'smooth' });
  });

  // Timeframe Tabs
  document.querySelector('.tabs-bar').addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn[data-timeframe]');
    if (!btn) return;
    state.filters.timeframe = btn.dataset.timeframe;
    state.filters.onlySaved = false;
    document.getElementById('btn-only-saved').setAttribute('aria-pressed', 'false');
    document.querySelectorAll('.tabs-bar .tab-btn[data-timeframe]').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    renderJobs();
    renderSocialRadar();
  });

  // Saved / Favorites Filter Toggle
  document.getElementById('btn-only-saved').addEventListener('click', (e) => {
    state.filters.onlySaved = !state.filters.onlySaved;
    e.currentTarget.setAttribute('aria-pressed', String(state.filters.onlySaved));
    renderJobs();
  });

  // Toolbar Selects
  document.getElementById('filter-workmode').addEventListener('change', (e) => {
    state.filters.workMode = e.target.value;
    document.getElementById('hero-zone-select').value = e.target.value;
    renderCategories();
    renderJobs();
  });

  document.getElementById('filter-education').addEventListener('change', (e) => {
    state.filters.educationFilter = e.target.value;
    renderJobs();
  });

  document.getElementById('filter-source').addEventListener('change', (e) => {
    state.filters.source = e.target.value;
    renderJobs();
  });

  document.getElementById('filter-sort').addEventListener('change', (e) => {
    state.filters.sortBy = e.target.value;
    renderJobs();
  });

  document.getElementById('btn-reset-filters-inline').addEventListener('click', resetAllFilters);
  document.getElementById('btn-clear-filters').addEventListener('click', resetAllFilters);

  // Job Card Actions
  document.getElementById('jobs-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const { action, jobId } = btn.dataset;

    if (action === 'toggle-save') {
      const prev = state.tracker[jobId] || {};
      state.tracker[jobId] = { ...prev, saved: !prev.saved };
      saveJson(STORAGE_KEYS.TRACKER, state.tracker);
      renderJobs();
    } else if (action === 'toggle-applied') {
      const prev = state.tracker[jobId] || {};
      state.tracker[jobId] = { ...prev, applied: !prev.applied, saved: true };
      saveJson(STORAGE_KEYS.TRACKER, state.tracker);
      renderJobs();
    } else if (action === 'open-detail') {
      openJobDetailModal(jobId);
    }
  });

  // Profile Modal Interactions
  document.getElementById('domain-chips').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-profile-domain]');
    if (!btn) return;
    const id = btn.dataset.profileDomain;
    const set = new Set(state.profile.selectedDomains || []);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    state.profile.selectedDomains = Array.from(set);
    saveJson(STORAGE_KEYS.PROFILE, state.profile);
    renderProfileSummaryAndModal();
    renderJobs();
  });

  document.getElementById('profile-edu-mode').addEventListener('change', (e) => {
    state.profile.educationMode = e.target.value;
    saveJson(STORAGE_KEYS.PROFILE, state.profile);
    renderProfileSummaryAndModal();
    renderJobs();
  });

  document.getElementById('toggle-certifs').addEventListener('change', (e) => {
    state.profile.prioritizeCertifications = e.target.checked;
    saveJson(STORAGE_KEYS.PROFILE, state.profile);
    renderProfileSummaryAndModal();
    renderJobs();
  });

  document.getElementById('toggle-polyvalence').addEventListener('change', (e) => {
    state.profile.prioritizePolyvalence = e.target.checked;
    saveJson(STORAGE_KEYS.PROFILE, state.profile);
    renderProfileSummaryAndModal();
    renderJobs();
  });

  const addSkill = () => {
    const input = document.getElementById('skill-input');
    const val = input.value.trim();
    if (!val) return;
    const current = state.profile.customSkills || [];
    if (!current.some((s) => s.toLowerCase() === val.toLowerCase())) {
      state.profile.customSkills = [...current, val];
      saveJson(STORAGE_KEYS.PROFILE, state.profile);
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

  document.getElementById('custom-skills-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove-skill]');
    if (!btn) return;
    const skill = btn.dataset.removeSkill;
    state.profile.customSkills = (state.profile.customSkills || []).filter((s) => s !== skill);
    saveJson(STORAGE_KEYS.PROFILE, state.profile);
    renderProfileSummaryAndModal();
    renderJobs();
  });

  document.getElementById('btn-reset-profile').addEventListener('click', () => {
    state.profile = structuredClone(DEFAULT_USER_PROFILE);
    saveJson(STORAGE_KEYS.PROFILE, state.profile);
    renderProfileSummaryAndModal();
    renderJobs();
    showNotice('Profil polyvalent par défaut restauré.');
  });

  // Importer Form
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
    closeModal('modal-importer');
    populateSourceDropdown();
    renderCategories();
    renderJobs();
    showNotice(`Offre « ${analyzed.title} » analysée, scorée et ajoutée en tête du classement.`);
    document.getElementById('offres').scrollIntoView({ behavior: 'smooth' });
  });

  // Modal Close handlers
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal('modal-detail');
      closeModal('modal-profile');
      closeModal('modal-importer');
    }
  });
}

/* ----------------------------- Bootstrap ----------------------------- */

bindEvents();
loadInitialData();
