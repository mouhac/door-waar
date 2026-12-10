/**
 * Door Waar — Module Mini-CRM & Espace Candidat
 * Pipeline de suivi des candidatures, relance J+5, export CSV Excel (UTF-8 BOM)
 * et sauvegarde/restauration JSON complète entre téléphone et PC.
 */

import { DEFAULT_USER_PROFILE, sanitizeUrl } from './scoring.js';

export const BACKUP_SCHEMA = 'doorwaar-workspace-backup';
export const BACKUP_VERSION = 2;
export const FOLLOWUP_DELAY_DAYS = 5;

export const CRM_STATUSES = [
  {
    id: 'none',
    label: 'Non suivi',
    shortLabel: 'Non suivi',
    badgeClass: 'crm-status-none',
    color: '#66789c',
    bg: '#f2f6fd'
  },
  {
    id: 'saved',
    label: 'Favori',
    shortLabel: 'Favori',
    badgeClass: 'crm-status-saved',
    color: '#3c65f5',
    bg: '#eef2ff'
  },
  {
    id: 'applied',
    label: 'Postulé',
    shortLabel: 'Postulé',
    badgeClass: 'crm-status-applied',
    color: '#0f8a5f',
    bg: '#e6f7f0'
  },
  {
    id: 'interview',
    label: 'Entretien',
    shortLabel: 'Entretien',
    badgeClass: 'crm-status-interview',
    color: '#1d4ed8',
    bg: '#dbeafe'
  },
  {
    id: 'followup',
    label: 'À relancer',
    shortLabel: 'À relancer',
    badgeClass: 'crm-status-followup',
    color: '#b45309',
    bg: '#fef3c7'
  },
  {
    id: 'offer',
    label: 'Offre reçue',
    shortLabel: 'Offre reçue',
    badgeClass: 'crm-status-offer',
    color: '#047857',
    bg: '#d1fae5'
  },
  {
    id: 'rejected',
    label: 'Refusé',
    shortLabel: 'Refusé',
    badgeClass: 'crm-status-rejected',
    color: '#64748b',
    bg: '#f1f5f9'
  }
];

export const CRM_STATUS_MAP = Object.freeze(
  Object.fromEntries(CRM_STATUSES.map((s) => [s.id, s]))
);

const APPLIED_PIPELINE_STATUSES = new Set(['applied', 'interview', 'followup', 'offer', 'rejected']);

/**
 * Retourne les métadonnées UI d'un statut CRM.
 */
export function getCrmStatusMeta(statusId) {
  return CRM_STATUS_MAP[statusId] || CRM_STATUS_MAP.none;
}

/**
 * Normalise une entrée du tracker (y compris l'ancien format v2 `{ saved, applied }`)
 * sans aucune perte de données utilisateur.
 */
export function normalizeTrackerEntry(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};

  let status = 'none';
  if (typeof src.status === 'string' && Object.prototype.hasOwnProperty.call(CRM_STATUS_MAP, src.status)) {
    status = src.status;
  } else if (src.applied) {
    status = 'applied';
  } else if (src.saved) {
    status = 'saved';
  }

  const saved = typeof src.saved === 'boolean'
    ? src.saved
    : status === 'saved';

  const applied = typeof src.applied === 'boolean'
    ? src.applied
    : APPLIED_PIPELINE_STATUSES.has(status);

  const appliedAt = normalizeIsoString(src.appliedAt);
  const updatedAt = normalizeIsoString(src.updatedAt);
  const notes = typeof src.notes === 'string' ? src.notes : '';
  const hidden = Boolean(src.hidden);

  return {
    status,
    saved,
    applied,
    appliedAt,
    updatedAt,
    notes,
    hidden
  };
}

/**
 * Met à jour de manière immuable une entrée du tracker CRM en synchronisant
 * `status`, `saved`, `applied`, `appliedAt` et `updatedAt`.
 */
export function updateTrackerEntry(existingRaw, patch = {}, now = new Date()) {
  const current = normalizeTrackerEntry(existingRaw);
  const nowIso = (now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date()).toISOString();

  const next = { ...current };

  if (typeof patch.notes === 'string') {
    next.notes = patch.notes;
  }
  if (typeof patch.hidden === 'boolean') {
    next.hidden = patch.hidden;
  }

  if (typeof patch.status === 'string' && Object.prototype.hasOwnProperty.call(CRM_STATUS_MAP, patch.status)) {
    next.status = patch.status;
    if (patch.status === 'saved') {
      next.saved = true;
      next.applied = false;
    } else if (patch.status === 'none') {
      next.saved = false;
      next.applied = false;
    } else if (APPLIED_PIPELINE_STATUSES.has(patch.status)) {
      next.applied = true;
      if (!next.appliedAt) {
        next.appliedAt = nowIso.slice(0, 10);
      }
    }
  } else {
    if (typeof patch.saved === 'boolean') {
      next.saved = patch.saved;
      if (patch.saved && next.status === 'none') {
        next.status = 'saved';
      } else if (!patch.saved && next.status === 'saved') {
        next.status = next.applied ? 'applied' : 'none';
      }
    }
    if (typeof patch.applied === 'boolean') {
      next.applied = patch.applied;
      if (patch.applied) {
        if (!APPLIED_PIPELINE_STATUSES.has(next.status)) {
          next.status = 'applied';
        }
        if (!next.appliedAt) {
          next.appliedAt = nowIso.slice(0, 10);
        }
      } else if (APPLIED_PIPELINE_STATUSES.has(next.status)) {
        next.status = next.saved ? 'saved' : 'none';
      }
    }
  }

  if (patch.appliedAt !== undefined) {
    next.appliedAt = normalizeIsoString(patch.appliedAt);
  }

  next.updatedAt = nowIso;
  return next;
}

/**
 * Indique si une candidature mérite une relance (J+5) :
 * retourne `true` lorsque le statut est `'applied'` et que `appliedAt` date d'au moins 5 jours.
 */
export function needsFollowUp(entry, now = new Date()) {
  const normalized = normalizeTrackerEntry(entry);
  if (normalized.status !== 'applied' || !normalized.appliedAt) {
    return false;
  }

  const appliedMs = parseTimestampMs(normalized.appliedAt);
  if (appliedMs === null) return false;

  const ref = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const refDayMs = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate());
  const appliedDate = new Date(appliedMs);
  const appliedDayMs = Date.UTC(
    appliedDate.getUTCFullYear(),
    appliedDate.getUTCMonth(),
    appliedDate.getUTCDate()
  );

  const elapsedDays = Math.floor((refDayMs - appliedDayMs) / 86400000);
  return elapsedDays >= FOLLOWUP_DELAY_DAYS;
}

/**
 * Exporte les offres suivies dans le Mini-CRM au format CSV RFC-4180 avec BOM UTF-8
 * (ouverture propre des accents français dans Microsoft Excel).
 */
export function exportTrackerToCsv(jobs = [], tracker = {}, options = {}) {
  const BOM = '\uFEFF';
  const headers = [
    'Titre',
    'Entreprise',
    'Statut',
    'Score',
    'Source',
    'Date candidature',
    'Notes',
    'Permalien',
    'Lien direct'
  ];

  const baseUrl = typeof options.baseUrl === 'string' ? options.baseUrl.replace(/#.*$/, '') : '';
  const rows = [headers.map(escapeCsvCell).join(',')];

  const trackedMap = tracker && typeof tracker === 'object' ? tracker : {};
  const list = Array.isArray(jobs) ? jobs : [];

  for (const job of list) {
    if (!job || !job.id) continue;
    const rawEntry = trackedMap[job.id];
    if (!rawEntry) continue;

    const entry = normalizeTrackerEntry(rawEntry);
    const isTracked = entry.status !== 'none' || entry.saved || entry.applied || entry.notes.trim().length > 0;
    if (!isTracked) continue;

    const statusMeta = getCrmStatusMeta(entry.status);
    const score = job._analysis?.score ?? job.score ?? '';
    const permalink = job.permalink
      ? String(job.permalink)
      : `${baseUrl}#offre=${encodeURIComponent(String(job.id))}`;
    const directUrl = sanitizeUrl(job.url || '') || (job.applyEmail ? `mailto:${job.applyEmail}` : '');

    const row = [
      job.title || '',
      job.company || '',
      statusMeta.label,
      score === '' ? '' : `${score}%`,
      job.source || '',
      entry.appliedAt || '',
      entry.notes || '',
      permalink,
      directUrl
    ];

    rows.push(row.map(escapeCsvCell).join(','));
  }

  return BOM + rows.join('\r\n');
}

/**
 * Sérialise l'espace candidat complet (profil, suivi CRM, offres importées) en JSON
 * portable entre téléphone et ordinateur.
 */
export function exportWorkspaceBackup({ profile = {}, tracker = {}, importedJobs = [] } = {}) {
  const safeProfile = normalizeBackupProfile(profile);
  const safeTracker = {};

  if (tracker && typeof tracker === 'object' && !Array.isArray(tracker)) {
    for (const [jobId, rawEntry] of Object.entries(tracker)) {
      if (!jobId) continue;
      safeTracker[jobId] = normalizeTrackerEntry(rawEntry);
    }
  }

  const safeImported = Array.isArray(importedJobs)
    ? importedJobs.filter((j) => j && typeof j === 'object' && j.id && j.title)
    : [];

  const payload = {
    schema: BACKUP_SCHEMA,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    profile: safeProfile,
    tracker: safeTracker,
    importedJobs: safeImported
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * Valide et restaure une sauvegarde JSON d'espace candidat Door Waar.
 * Lève une erreur explicite en français si le fichier est corrompu ou incompatible.
 */
export function parseWorkspaceBackup(jsonStr) {
  if (typeof jsonStr !== 'string' || !jsonStr.trim()) {
    throw new Error('Fichier de sauvegarde vide ou illisible.');
  }

  let parsed;
  try {
    parsed = JSON.parse(jsonStr);
  } catch {
    throw new Error('Format JSON invalide : impossible de lire cette sauvegarde.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Structure de sauvegarde invalide (objet JSON attendu).');
  }

  if (parsed.schema !== BACKUP_SCHEMA) {
    throw new Error('Ce fichier ne correspond pas à une sauvegarde Door Waar valide.');
  }

  if (typeof parsed.version !== 'number' || parsed.version < 1 || parsed.version > BACKUP_VERSION) {
    throw new Error(`Version de sauvegarde non prise en charge (${String(parsed.version)}).`);
  }

  if (parsed.profile !== undefined && (typeof parsed.profile !== 'object' || parsed.profile === null || Array.isArray(parsed.profile))) {
    throw new Error('Section "profile" invalide dans la sauvegarde.');
  }
  if (parsed.tracker !== undefined && (typeof parsed.tracker !== 'object' || parsed.tracker === null || Array.isArray(parsed.tracker))) {
    throw new Error('Section "tracker" invalide dans la sauvegarde.');
  }
  if (parsed.importedJobs !== undefined && !Array.isArray(parsed.importedJobs)) {
    throw new Error('Section "importedJobs" invalide dans la sauvegarde.');
  }

  const profile = normalizeBackupProfile(parsed.profile || {});

  const tracker = {};
  for (const [jobId, rawEntry] of Object.entries(parsed.tracker || {})) {
    if (!jobId || typeof rawEntry !== 'object' || rawEntry === null) continue;
    tracker[String(jobId)] = normalizeTrackerEntry(rawEntry);
  }

  const importedJobs = (parsed.importedJobs || [])
    .filter((j) => j && typeof j === 'object' && typeof j.id === 'string' && typeof j.title === 'string')
    .map((j) => ({
      ...j,
      url: sanitizeUrl(j.url || ''),
      isUserImported: true
    }));

  return {
    schema: BACKUP_SCHEMA,
    version: parsed.version,
    exportedAt: normalizeIsoString(parsed.exportedAt),
    profile,
    tracker,
    importedJobs
  };
}

/* =========================== Helpers internes =========================== */

function normalizeBackupProfile(raw = {}) {
  const base = { ...DEFAULT_USER_PROFILE };
  const src = raw && typeof raw === 'object' ? raw : {};

  return {
    ...base,
    id: typeof src.id === 'string' && src.id.trim() ? src.id.trim() : base.id,
    name: typeof src.name === 'string' && src.name.trim() ? src.name.trim() : base.name,
    isConfigured: typeof src.isConfigured === 'boolean' ? src.isConfigured : Boolean(src.targetRole || (Array.isArray(src.selectedDomains) && src.selectedDomains.length > 0)),
    targetRole: typeof src.targetRole === 'string' ? src.targetRole.trim() : '',
    preferredCity: typeof src.preferredCity === 'string' ? src.preferredCity.trim() : (typeof src.city === 'string' ? src.city.trim() : ''),
    fullName: typeof src.fullName === 'string' ? src.fullName.trim() : '',
    phone: typeof src.phone === 'string' ? src.phone.trim() : '',
    portfolioUrl: typeof src.portfolioUrl === 'string' ? sanitizeUrl(src.portfolioUrl.trim()) : '',
    selectedDomains: Array.isArray(src.selectedDomains)
      ? src.selectedDomains.filter((d) => typeof d === 'string' && d.trim())
      : [...base.selectedDomains],
    customSkills: Array.isArray(src.customSkills)
      ? src.customSkills.filter((s) => typeof s === 'string' && s.trim())
      : [...base.customSkills],
    educationMode: ['sans-diplome', 'bac-licence-certifs', 'master', 'all'].includes(src.educationMode)
      ? src.educationMode
      : base.educationMode,
    prioritizeCertifications: typeof src.prioritizeCertifications === 'boolean'
      ? src.prioritizeCertifications
      : base.prioritizeCertifications,
    prioritizePolyvalence: typeof src.prioritizePolyvalence === 'boolean'
      ? src.prioritizePolyvalence
      : base.prioritizePolyvalence,
    preferredLocations: Array.isArray(src.preferredLocations)
      ? src.preferredLocations.filter((l) => typeof l === 'string' && l.trim())
      : [...base.preferredLocations]
  };
}

function normalizeIsoString(val) {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  const ms = parseTimestampMs(trimmed);
  return ms === null ? null : trimmed;
}

function parseTimestampMs(str) {
  if (typeof str !== 'string' || !str.trim()) return null;
  const trimmed = str.trim();
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? `${trimmed}T00:00:00Z` : trimmed;
  const ms = Date.parse(normalized);
  return Number.isNaN(ms) ? null : ms;
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
