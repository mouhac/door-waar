#!/usr/bin/env node
/**
 * Door Waar — Bot d'agrégation universel multi-secteurs v5
 * (Tous métiers Sénégal + Remote International • Deep-links 100% directs • Dates réelles
 *  • Hygiène entreprises • Dédoublonnage cross-sources • Couverture 15 secteurs V3)
 *
 * RÈGLE ABSOLUE : Chaque offre retenue DOIT pointer vers la page exacte de l'offre
 * (validée par isDirectOfferUrl), jamais vers la page d'accueil d'un portail.
 *
 * OPTIONS CLI :
 *  - (par défaut)       Collecte live multi-sources + purge + vérif HTTP HEAD + dédoublonnage + scoring
 *  - --reprocess-only   Ignore le scraping réseau et nettoie/dédoublonne/re-score data/jobs.json localement
 *  - --skip-head-check  Ignore la vérification HTTP HEAD des liens en fin de collecte live
 *
 * ORDRE DE PRIORITÉ DE COLLECTE :
 *  === NIVEAU 1 : 4 SITES PRIORITAIRES SÉNÉGAL (TOUS SECTEURS) ===
 *  1. Senjob (https://senjob.com/) — Général + 11 catégories (Commerce, Restauration, BTP, Transport, Santé, Finance, Admin, Tech, Marketing, Éducation, Services)
 *  2. Expat-Dakar (https://www.expat-dakar.com/emploi) — Général (pages 1–2) + 9 catégories métiers
 *  3. EmploiSénégal (https://www.emploisenegal.com/) — Tous secteurs
 *  4. CoinAfrique Sénégal (https://sn.coinafrique.com/categorie/offres-demploi) — Pages 1–3 (métiers terrain, commerce, artisanat, services)
 *
 *  === NIVEAU 2 : PORTAILS COMPLÉMENTAIRES SÉNÉGAL & REMOTE ===
 *  5. Concoursn (WP REST API — liens directs vers chaque article d'offre)
 *  6. EmploiDakar (WP REST API)
 *  7. OpportunitesAuSenegal (WP REST API)
 *  8. Remotive / Jobicy / Arbeitnow (APIs JSON officielles Remote)
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_USER_PROFILE,
  scoreJobForProfile,
  buildSmartSummary,
  normalizeText,
  sanitizeUrl,
  isDirectOfferUrl,
  detectDomains,
  getJobAgeDays
} from '../js/scoring.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT_DIR, 'data', 'jobs.json');
const STATS_PATH = path.join(ROOT_DIR, 'data', 'stats.json');

const HEADERS_HTML = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8'
};
const HEADERS_JSON = {
  'User-Agent': 'DoorWaarJobBot/5.0 (+https://github.com/mouhac/door-waar; job-aggregator-senegal)',
  Accept: 'application/json'
};
const TIMEOUT_MS = 14000;
const MAX_AGE_DAYS = 45;
const DEFAULT_MAX_DESC_LEN = 2200;
const MAX_DATASET_JOBS = 450;
const FALLBACK_DOMAIN_ID = 'services-polyvalent';

/**
 * Filtres strictement éditoriaux / anti-bruit (aucun métier réel n'est exclu).
 */
const NON_JOB_NOISE_PATTERNS = [
  /\b(grand\s+recapitulatif|recapitulatif\s+(?:des\s+offres|de\s+la\s+semaine)|resultats?\s+du\s+concours|resultats?\s+d['’]?admissibilite|resultats?\s+definitifs?|liste\s+des\s+admis|liste\s+definitive\s+des\s+admis|article\s+de\s+blog)\b/i,
  /\b(comment\s+rediger\s+un\s+cv|modele\s+de\s+cv|lettre\s+de\s+motivation\s+gratuite|guide\s+complet\s+pour\s+trouver|astuces?\s+pour\s+reussir\s+son\s+entretien)\b/i
];

const GENERIC_NON_OFFER_TITLES = /^(?:offres?\s*d['’\s]?emploi|emploi|emplois|voir\s+plus|lire\s+la\s+suite|toutes?\s+les?\s+offres?|accueil|connexion|s['’\s]?inscrire|page\s+\d+|suivant|precedent)$/i;

const MONTHS_MAP = {
  jan: 1, janv: 1, janvier: 1, january: 1,
  fev: 2, fevr: 2, fevrier: 2, feb: 2, february: 2,
  mar: 3, mars: 3, march: 3,
  avr: 4, avril: 4, apr: 4, april: 4,
  mai: 5, may: 5,
  juin: 6, jun: 6, june: 6,
  juil: 7, juill: 7, juillet: 7, jul: 7, july: 7,
  aou: 8, aout: 8, aug: 8, august: 8,
  sep: 9, sept: 9, septembre: 9, september: 9,
  oct: 10, octobre: 10, october: 10,
  nov: 11, novembre: 11, november: 11,
  dec: 12, decembre: 12, december: 12
};

const GENERIC_COMPANY_PATTERNS = [
  /^$/,
  /^(?:recruteur|entreprise|annonceur|societe|cabinet|employeur)\s*(?:via\s+.*|locale?.*|senjob|expat[- ]dakar|coinafrique|emploisenegal|concoursn|emploidakar|opportunitesausenegal)?$/i,
  /^expat[- ]dakar(?:\s+jobs)?$/i,
  /^recrutement$/i,
  /^offre\s*d['’]?emploi$/i,
  /^offre$/i,
  /^emploi$/i,
  /^stage$/i,
  /^cdi(?:\s*\/\s*cdd)?$/i,
  /^cdd$/i,
  /^confidentiel(?:le)?$/i,
  /^anonyme$/i,
  /^non\s+precis[ee]?$/i,
  /^(?:n\/a|na|null|undefined|none|inconnu)$/i,
  /^(?:webmaster|graphiste|commerciale?|assistante?|developpeur|stagiaire|community\s+manager|boucher|cuisiniere?|chauffeur|livreur|plombier|electricien|macon|gardien|infirmiere?|comptable|vendeure?s?|caissiere?|serveure?s?|technicien(?:ne)?)$/i
];

/* ============================================================================
   UTILITAIRES TEXTE, HTML, DATES & EXTRACTION MÉTADONNÉES
   ============================================================================ */

export function decodeEntities(str = '') {
  return String(str)
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&#39;|&apos;|&#8217;|&#8216;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&#8211;|&#8212;|&ndash;|&mdash;/gi, '-')
    .replace(/&eacute;/gi, 'é')
    .replace(/&egrave;/gi, 'è')
    .replace(/&ecirc;/gi, 'ê')
    .replace(/&agrave;/gi, 'à')
    .replace(/&Agrave;/gi, 'À')
    .replace(/&ccedil;/gi, 'ç')
    .replace(/&ocirc;/gi, 'ô')
    .replace(/&ucirc;/gi, 'û')
    .replace(/&icirc;/gi, 'î')
    .replace(/&laquo;|&raquo;/gi, '"')
    .replace(/location_on|favorite_border/gi, '')
    .replace(/\u00a0/g, ' ');
}

export function stripHtmlSingleLine(html = '') {
  return decodeEntities(
    String(html)
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  ).replace(/\s+/g, ' ').trim();
}

/**
 * Convertit du HTML d'offre en texte structuré avec vrais paragraphes et puces (•),
 * pour éviter les descriptions compressées en un seul bloc illisible.
 */
export function htmlToStructuredText(html = '') {
  const withBreaks = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h1|h2|h3|h4|ul|ol|tr|section)>/gi, '\n\n')
    .replace(/<[^>]+>/g, ' ');

  return decodeEntities(withBreaks)
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Coupe proprement une description sur une limite de paragraphe, phrase ou mot
 * (jamais au milieu d'un mot) et n'ajoute « … » que si le texte a effectivement été tronqué.
 */
export function truncateCleanly(text = '', maxLen = DEFAULT_MAX_DESC_LEN) {
  const cleaned = String(text || '')
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (cleaned.length <= maxLen) return cleaned;

  const slice = cleaned.slice(0, maxLen);

  // 1. Limite de paragraphe si suffisamment proche de maxLen
  const lastPara = slice.lastIndexOf('\n\n');
  if (lastPara >= Math.floor(maxLen * 0.62)) {
    const candidate = slice.slice(0, lastPara).trim();
    if (candidate.length > 0) return finalizeTruncatedText(candidate);
  }

  // 2. Limite de phrase (. ! ?) suivie d'un espace ou d'un retour ligne
  const sentenceMatches = [...slice.matchAll(/[.!?](?:\s+|$)/g)];
  if (sentenceMatches.length > 0) {
    const lastSent = sentenceMatches[sentenceMatches.length - 1];
    const cutPos = lastSent.index + 1;
    if (cutPos >= Math.floor(maxLen * 0.62)) {
      const candidate = slice.slice(0, cutPos).trim();
      if (candidate.length > 0) return finalizeTruncatedText(candidate);
    }
  }

  // 3. Limite de ligne
  const lastLine = slice.lastIndexOf('\n');
  if (lastLine >= Math.floor(maxLen * 0.72)) {
    const candidate = slice.slice(0, lastLine).trim();
    if (candidate.length > 0) return finalizeTruncatedText(candidate);
  }

  // 4. Limite de mot (jamais de coupure au milieu d'un mot)
  const lastSpace = slice.search(/\s+\S*$/);
  const wordSafe = lastSpace > 0 ? slice.slice(0, lastSpace) : slice;
  return finalizeTruncatedText(wordSafe);
}

function finalizeTruncatedText(rawCandidate = '') {
  let out = rawCandidate
    .replace(/(?:\n+\s*•\s*)+$/g, '')
    .replace(/[\s,;:\-–—•(]+$/g, '')
    .trim();

  // Retirer un titre de section isolé ou une amorce orpheline en toute fin (ex: "\n\nMust-haves", "\n\nYou have")
  const lastParaBreak = out.lastIndexOf('\n\n');
  if (lastParaBreak > 80) {
    const trailingBlock = out.slice(lastParaBreak + 2).trim();
    if (trailingBlock.length <= 32 && !/[.!?]$/.test(trailingBlock)) {
      out = out.slice(0, lastParaBreak).trim();
    }
  }

  // Retirer un mot de liaison pendant en toute fin de coupe
  out = out.replace(/\s+(?:et|ou|de|du|des|le|la|les|d'|l'|à|au|aux|en|un|une|pour|avec|sur|dans|par|and|or|of|the|to|in|for|with|a|an|as|on)$/i, '').trim();
  out = out.replace(/[\s,;:\-–—•(]+$/g, '').trim();

  if (!out) return '';
  if (out.endsWith('…')) return out;
  // Typographie française : jamais ".…" collé ; on remplace un point final par "…"
  if (out.endsWith('.')) return `${out.slice(0, -1).trimEnd()}…`;
  return `${out}…`;
}

/**
 * Répare les descriptions déjà présentes dans le cache qui avaient été brutalement
 * tranchées par l'ancien `.slice(0, 1800|1500|750|650)` au milieu d'un mot ou d'un titre.
 */
export function repairTruncatedDescription(text = '', maxLen = DEFAULT_MAX_DESC_LEN) {
  let cleaned = String(text || '')
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!cleaned) return '';
  if (cleaned.length > maxLen) return truncateCleanly(cleaned, maxLen);

  // Détecte une ancienne coupe brutale (650 / 750 / 1500 / 1800) ou une fin incomplète
  const rawLen = String(text || '').length;
  const nearLegacyCap = [650, 750, 1500, 1800].some((cap) => rawLen >= cap - 3 && rawLen <= cap + 3);
  const endsWithPunctuation = /[.!?…»")]$/.test(cleaned);
  const endsWithDanglingBulletOrFragment =
    /(?:\n\n[A-Za-zÀ-ÿ]{1,3}|•\s*\S{1,4})$/.test(cleaned)
    || /\s(?:et|ou|de|du|des|le|la|les|pour|avec|dans|sur|à|and|the|to|for|with|as|a)$/i.test(cleaned);

  if (!nearLegacyCap && !endsWithDanglingBulletOrFragment) {
    return cleaned;
  }

  if (endsWithPunctuation && !endsWithDanglingBulletOrFragment) {
    return cleaned;
  }

  // On recule jusqu'à une frontière propre (paragraphe, phrase ou mot complet précédent)
  const dropLastIncompleteWord = cleaned.replace(/\S+$/, '').trim();
  const base = dropLastIncompleteWord.length >= Math.floor(cleaned.length * 0.85)
    ? dropLastIncompleteWord
    : cleaned;

  const lastPara = base.lastIndexOf('\n\n');
  if (lastPara >= Math.floor(base.length * 0.78)) {
    const cand = base.slice(0, lastPara).trim();
    if (cand.length > 60) return finalizeTruncatedText(cand);
  }

  const sentenceMatches = [...base.matchAll(/[.!?](?:\s+|$)/g)];
  if (sentenceMatches.length > 0) {
    const lastSent = sentenceMatches[sentenceMatches.length - 1];
    const cutPos = lastSent.index + 1;
    if (cutPos >= Math.floor(base.length * 0.76)) {
      const cand = base.slice(0, cutPos).trim();
      if (cand.length > 60) return finalizeTruncatedText(cand);
    }
  }

  return finalizeTruncatedText(base);
}

/**
 * Répare un titre coupé au milieu d'un mot par un portail (ex. cartes CoinAfrique
 * finissant par « siège de da... », « b2b expérime... », « et placem... »).
 */
export function repairTruncatedTitle(rawTitle = '', description = '', rawUrl = '') {
  const title = stripHtmlSingleLine(rawTitle || '');
  if (!title || !/(?:\.\.\.|…)$/.test(title)) return title;

  const base = title.replace(/(?:\.\.\.|…)+$/, '').trimEnd();
  const match = base.match(/^(.*?)([A-Za-zÀ-ÿ0-9]+)$/);
  if (!match) return base;

  const [, head, fragment] = match;
  const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const foldedFrag = fold(fragment);

  // 1. Chercher le mot complet avec ses accents dans la description
  if (foldedFrag.length >= 2 && description) {
    const descWords = String(description).match(/[A-Za-zÀ-ÿ0-9'-]{3,}/g) || [];
    const foundInDesc = descWords.find((w) => {
      const fw = fold(w);
      return fw.startsWith(foldedFrag) && fw.length > foldedFrag.length;
    });
    if (foundInDesc) {
      const replacement = fragment[0] === fragment[0].toUpperCase() && fragment[0] !== fragment[0].toLowerCase()
        ? foundInDesc[0].toUpperCase() + foundInDesc.slice(1)
        : foundInDesc;
      return `${head}${replacement}`.replace(/\s+/g, ' ').trim();
    }
  }

  // 2. Sinon compléter depuis le slug d'URL (en conservant les accents du préfixe)
  if (foldedFrag.length >= 2 && rawUrl) {
    const slugTokens = fold(rawUrl).split(/[^a-z0-9]+/).filter((t) => t.length > foldedFrag.length);
    const foundInSlug = slugTokens.find((t) => t.startsWith(foldedFrag));
    if (foundInSlug) {
      const completed = fragment + foundInSlug.slice(foldedFrag.length);
      return `${head}${completed}`.replace(/\s+/g, ' ').trim();
    }
  }

  // 3. Repli propre : retirer le fragment tronqué et un éventuel mot de liaison pendant
  const cleanedHead = head
    .replace(/[\s,;:\-–—]+$/g, '')
    .replace(/\s+(?:et|ou|de|du|des|le|la|les|d'|l'|à|au|aux|en|un|une|pour|avec|sur|dans|par)$/i, '')
    .replace(/[\s,;:\-–—]+$/g, '')
    .trim();
  return cleanedHead || base;
}

function formatUtcIsoDate(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  if (year < 2020 || year > 2035 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
    return null;
  }
  return d.toISOString().slice(0, 10);
}

/**
 * Parse une date ISO, numérique (DD/MM/YYYY), française ("12 novembre 2026"),
 * anglaise ("Dec 14, 2026") ou relative ("Il y a 3 jours", "Hier", "Aujourd'hui")
 * vers le format strict YYYY-MM-DD.
 */
export function parseFrenchOrIsoDate(raw = '', now = new Date(), { mode = 'past' } = {}) {
  if (!raw) return null;
  const cleaned = decodeEntities(String(raw)).replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;

  const norm = normalizeText(cleaned);
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  // 1. Dates relatives (FR / EN)
  if (/\b(aujourd'?hui|today|a l'instant|just now|maintenant)\b/.test(norm)) {
    return todayUtc.toISOString().slice(0, 10);
  }
  if (/\b(avant[- ]hier)\b/.test(norm)) {
    const d = new Date(todayUtc.getTime() - 2 * 86400000);
    return d.toISOString().slice(0, 10);
  }
  if (/\b(hier|yesterday)\b/.test(norm)) {
    const d = new Date(todayUtc.getTime() - 86400000);
    return d.toISOString().slice(0, 10);
  }
  if (/(?:il y a\s+\d+\s*(?:min(?:ute)?s?|heures?|h\b)|\d+\s*(?:minutes?|hours?|hrs?)\s+ago)/.test(norm)) {
    return todayUtc.toISOString().slice(0, 10);
  }
  const relDays = norm.match(/(?:il y a\s+(\d+)\s*jours?|(\d+)\s*days?\s+ago)/);
  if (relDays) {
    const n = Number(relDays[1] || relDays[2]);
    if (Number.isFinite(n) && n >= 0 && n <= 365) {
      return new Date(todayUtc.getTime() - n * 86400000).toISOString().slice(0, 10);
    }
  }
  const relWeeks = norm.match(/(?:il y a\s+(\d+)\s*semaines?|(\d+)\s*weeks?\s+ago)/);
  if (relWeeks) {
    const n = Number(relWeeks[1] || relWeeks[2]);
    if (Number.isFinite(n) && n >= 0 && n <= 52) {
      return new Date(todayUtc.getTime() - n * 7 * 86400000).toISOString().slice(0, 10);
    }
  }
  const relMonths = norm.match(/(?:il y a\s+(\d+)\s*mois|(\d+)\s*months?\s+ago)/);
  if (relMonths) {
    const n = Number(relMonths[1] || relMonths[2]);
    if (Number.isFinite(n) && n >= 0 && n <= 18) {
      return new Date(todayUtc.getTime() - n * 30 * 86400000).toISOString().slice(0, 10);
    }
  }

  // 2. ISO YYYY-MM-DD (avec ou sans heure T...Z)
  const isoMatch = cleaned.match(/(?:^|[^\d])(20\d{2})-(\d{1,2})-(\d{1,2})(?:$|[^\d])/);
  if (isoMatch) {
    return formatUtcIsoDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }

  // 3. Format numérique DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY ou DD/MM/YY
  const dmyMatch = cleaned.match(/\b(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})\b/);
  if (dmyMatch) {
    let year = Number(dmyMatch[3]);
    if (year < 100) year += 2000;
    return formatUtcIsoDate(year, Number(dmyMatch[2]), Number(dmyMatch[1]));
  }

  // 4. Format "12 novembre 2026", "1er déc. 2026", "14 decembre"
  const frMonthMatch = norm.match(/\b(\d{1,2})(?:er|e|eme|th|st|nd|rd)?\s+([a-z]{3,10})\.?(?:\s*,?\s*(20\d{2}))?\b/);
  if (frMonthMatch) {
    const day = Number(frMonthMatch[1]);
    const monthKey = frMonthMatch[2].replace(/\.$/, '');
    const month = MONTHS_MAP[monthKey];
    if (month) {
      let year = frMonthMatch[3] ? Number(frMonthMatch[3]) : now.getUTCFullYear();
      if (!frMonthMatch[3]) {
        const candidate = Date.UTC(year, month - 1, day);
        if (mode === 'past' && candidate > todayUtc.getTime() + 2 * 86400000) year -= 1;
        if (mode === 'future' && candidate < todayUtc.getTime() - 180 * 86400000) year += 1;
      }
      return formatUtcIsoDate(year, month, day);
    }
  }

  // 5. Format anglais "December 14, 2026" ou "Dec 14 2026"
  const enMonthMatch = norm.match(/\b([a-z]{3,10})\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*,?\s*(20\d{2}))?\b/);
  if (enMonthMatch) {
    const month = MONTHS_MAP[enMonthMatch[1].replace(/\.$/, '')];
    const day = Number(enMonthMatch[2]);
    if (month) {
      const year = enMonthMatch[3] ? Number(enMonthMatch[3]) : now.getUTCFullYear();
      return formatUtcIsoDate(year, month, day);
    }
  }

  // 6. Format DD/MM sans année
  const dmOnly = cleaned.match(/\b(\d{1,2})\/(\d{1,2})\b/);
  if (dmOnly) {
    const day = Number(dmOnly[1]);
    const month = Number(dmOnly[2]);
    let year = now.getUTCFullYear();
    const candidate = Date.UTC(year, month - 1, day);
    if (mode === 'past' && candidate > todayUtc.getTime() + 2 * 86400000) year -= 1;
    if (mode === 'future' && candidate < todayUtc.getTime() - 180 * 86400000) year += 1;
    return formatUtcIsoDate(year, month, day);
  }

  return null;
}

/**
 * Extrait la vraie date de publication depuis le HTML d'une page d'offre
 * (JSON-LD, meta tags, <time datetime>, classes de date, libellés FR/relatifs).
 * Ne bascule sur la date du jour (avec publishedAtEstimated: true) qu'en dernier recours.
 */
export function extractPublishedDateFromHtml(html = '', now = new Date()) {
  const candidates = [];

  // 1. JSON-LD datePosted / datePublished
  for (const m of html.matchAll(/"(?:datePosted|datePublished|uploadDate)"\s*:\s*"([^"]{6,40})"/gi)) {
    candidates.push(m[1]);
  }

  // 2. Meta tags OpenGraph / Article / DC
  const metaPatterns = [
    /<meta[^>]+(?:property|name)=["'](?:article:published_time|og:updated_time|date|publish_date|publication_date|dc\.date(?:\.issued)?)["'][^>]+content=["']([^"']{6,45})["']/gi,
    /<meta[^>]+content=["']([^"']{6,45})["'][^>]+(?:property|name)=["'](?:article:published_time|og:updated_time|date|publish_date|publication_date|dc\.date(?:\.issued)?)["']/gi
  ];
  for (const rx of metaPatterns) {
    for (const m of html.matchAll(rx)) candidates.push(m[1]);
  }

  // 3. <time datetime="..."> et <time>...</time>
  for (const m of html.matchAll(/<time[^>]+datetime=["']([^"']{4,45})["']/gi)) {
    candidates.push(m[1]);
  }
  for (const m of html.matchAll(/<time[^>]*>([\s\S]{3,60}?)<\/time>/gi)) {
    candidates.push(stripHtmlSingleLine(m[1]));
  }

  // 4. Éléments HTML porteurs d'une classe de date (Expat-Dakar, CoinAfrique, Senjob, EmploiSénégal)
  const classRx = /<(?:span|div|p|li|td|dd|small)[^>]+class=["'][^"']*(?:listing-item__date|ad__info__date|posted-date|date-publication|job-date|offer-date|published|post-date|created-at|date)[^"']*["'][^>]*>([\s\S]{3,80}?)<\/(?:span|div|p|li|td|dd|small)>/gi;
  for (const m of html.matchAll(classRx)) {
    candidates.push(stripHtmlSingleLine(m[1]));
  }

  // 5. Libellés textuels explicites ("Publiée le ...", "Date de publication : ...", "Mise en ligne ...")
  const plain = stripHtmlSingleLine(html);
  const labelRx = /(?:publi[ée]e?\s+(?:le|il\s+y\s+a)|post[ée]e?\s+(?:le|il\s+y\s+a)|date\s+de\s+publication|mise\s+en\s+ligne(?:\s+le)?|ajout[ée]e?\s+le)\s*:?\s*([^.,;|]{3,42})/gi;
  for (const m of plain.matchAll(labelRx)) {
    candidates.push(m[0]);
    candidates.push(m[1]);
  }

  // 6. Dates relatives visibles dans les 4000 premiers caractères de la page
  const relMatch = plain.slice(0, 4000).match(/\b(?:aujourd'?hui|hier|avant-hier|il y a \d+\s*(?:minutes?|heures?|jours?|semaines?|mois))\b/i);
  if (relMatch) candidates.push(relMatch[0]);

  const maxAllowed = now.getTime() + 2 * 86400000;
  for (const raw of candidates) {
    const iso = parseFrenchOrIsoDate(raw, now, { mode: 'past' });
    if (!iso) continue;
    const ts = new Date(`${iso}T00:00:00Z`).getTime();
    if (Number.isFinite(ts) && ts <= maxAllowed) {
      return { publishedAt: iso, publishedAtEstimated: false };
    }
  }

  return {
    publishedAt: now.toISOString().slice(0, 10),
    publishedAtEstimated: true
  };
}

export function extractDeadline(text = '') {
  const m = String(text || '').match(
    /(?:date limite(?:\s+de\s+(?:candidature|d[ée]p[ôo]t))?|avant le|jusqu['’]au|cl[ôo]ture(?:\s+des\s+candidatures)?|deadline|expire\s+le)\s*:?\s*([^\n.;@|]{4,40}?)(?:\s+(?:[àa]|au|sur|par|via|pour|et)\b|[.;\n|]|$)/i
  );
  if (!m) return null;
  const cleaned = decodeEntities(m[1]).replace(/\s+/g, ' ').trim();
  if (cleaned.length < 4 || /^(?:non\s+pr[ée]cis[ée]e?|n\/a|aucune)$/i.test(cleaned)) return null;
  return cleaned;
}

export function parseDeadlineIso(deadlineStr = '', now = new Date()) {
  if (!deadlineStr) return null;
  return parseFrenchOrIsoDate(deadlineStr, now, { mode: 'future' });
}

export function extractOgImage(html = '') {
  if (!html) return null;
  const patterns = [
    /<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image(?::secure_url)?["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i
  ];
  for (const rx of patterns) {
    const m = html.match(rx);
    if (!m || !m[1]) continue;
    const safe = sanitizeUrl(decodeEntities(m[1].trim()));
    if (!safe || !safe.startsWith('https://')) continue;
    if (/\/(?:pixel|spacer|blank|1x1|favicon)\b/i.test(safe)) continue;
    return safe;
  }
  return null;
}

export function extractSalary(title = '', desc = '') {
  const text = decodeEntities(`${title}\n${desc}`);

  // 1. Fourchette ou montant FCFA / F CFA / XOF (ex: "250 000 à 400 000 FCFA / mois", "70 000 F CFA / mois")
  const fcfaRange = text.match(
    /\b(\d{1,3}(?:[\s.,]\d{3})+|\d{5,7})\s*(?:(?:-|–|—|à|a|to)\s*(\d{1,3}(?:[\s.,]\d{3})+|\d{5,7})\+?)\s*(?:f\s*cfa|fcfa|xof|francs?\s*cfa)\s*(?:\/\s*(?:mois|an|semaine|jour)|par\s+(?:mois|vente|an))?/i
  );
  if (fcfaRange) {
    const min = formatNumberFr(fcfaRange[1]);
    const max = formatNumberFr(fcfaRange[2]);
    const unitMatch = fcfaRange[0].match(/\/\s*(mois|an|semaine|jour)|par\s+(mois|vente|an)/i);
    const unit = unitMatch ? (unitMatch[1] ? ` / ${unitMatch[1].toLowerCase()}` : ` par ${unitMatch[2].toLowerCase()}`) : '';
    return `${min} à ${max} FCFA${unit}`;
  }

  const fcfaSingle = text.match(
    /(?:salaire(?:\s+net|\s+brut)?|r[ée]mun[ée]ration|indemnit[ée]|paie)?\s*:?\s*(\d{1,3}(?:[\s.,]\d{3})+|\d{5,7})\s*(?:f\s*cfa|fcfa|xof|francs?\s*cfa)\s*(?:\/\s*(?:mois|an|semaine|jour)|par\s+(?:mois|vente|an))?/i
  );
  if (fcfaSingle) {
    const val = formatNumberFr(fcfaSingle[1]);
    const unitMatch = fcfaSingle[0].match(/\/\s*(mois|an|semaine|jour)|par\s+(mois|vente|an)/i);
    const unit = unitMatch ? (unitMatch[1] ? ` / ${unitMatch[1].toLowerCase()}` : ` par ${unitMatch[2].toLowerCase()}`) : '';
    return `${val} FCFA${unit}`;
  }

  // 2. Format court local "salaire: 70000f" ou "salaire : 150 000 F"
  const shortLocal = text.match(/(?:salaire(?:\s+net)?|r[ée]mun[ée]ration)\s*:?\s*(\d{1,3}(?:[\s.,]\d{3})+|\d{5,7})\s*f\b/i);
  if (shortLocal) {
    return `${formatNumberFr(shortLocal[1])} FCFA`;
  }

  // 3. Devises EUR / USD (€ / $) avec fourchette ou montant
  const intlCurrency = text.match(
    /(?:(?:\$|€|USD|EUR)\s?\d{2,3}(?:[.,]\d{3})*(?:k)?(?:\s*(?:-|–|—|to|à)\s*(?:\$|€|USD|EUR)?\s?\d{2,3}(?:[.,]\d{3})*(?:k)?)?|\d{2,3}(?:[\s.,]\d{3})*(?:k)?(?:\s*(?:-|–|—|to|à)\s*\d{2,3}(?:[\s.,]\d{3})*(?:k)?)?\s?(?:€|\$|EUR|USD))(?:\s*(?:\/\s*(?:year|yr|month|mo|an|mois|hour|hr)|per\s+(?:year|month|hour)))?/i
  );
  if (intlCurrency && /\d{2,}/.test(intlCurrency[0])) {
    const raw = intlCurrency[0].replace(/\s+/g, ' ').trim();
    // Éviter les faux positifs minuscules comme "$5" ou "10€"
    const digits = Number(raw.replace(/[^\d]/g, '').slice(0, 6));
    if (digits >= 100 || /k\b/i.test(raw)) return raw;
  }

  // 4. Mention explicite "Rémunéré" (ex: "STAGE RÉMUNÉRÉ" ou "STAGE RÉMUNERÉ")
  if (/\b(?:stage\s+remunere|remuneree?|paid\s+internship)\b/i.test(normalizeText(text))) {
    return 'Rémunéré';
  }

  return null;
}

function formatNumberFr(numStr = '') {
  const digits = String(numStr).replace(/[^\d]/g, '');
  if (!digits) return numStr;
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/**
 * Classe le niveau d'expérience attendu parmi :
 * 'stage' | 'junior' | 'confirme' | 'senior' | 'non-precise'
 */
export function extractExperienceLevel(title = '', desc = '', contractType = '') {
  const normTitle = normalizeText(title);
  const normContract = normalizeText(contractType);
  const normAll = normalizeText(`${title} ${contractType} ${desc}`);

  if (/\b(stage|stagiaire|intern|internship|alternance)\b/.test(`${normTitle} ${normContract}`)) {
    return 'stage';
  }
  if (/\b(senior|head of|lead|principal|directeur|directrice|responsable|chef de projet senior|architecte)\b/.test(normTitle)) {
    return 'senior';
  }
  if (/\b(junior|debutant|debutante|entry[- ]level|premier emploi|jeune diplome)\b/.test(normTitle)) {
    return 'junior';
  }
  if (/\b(confirme|confirmee|experimente|experimentee|mid[- ]level)\b/.test(normTitle)) {
    return 'confirme';
  }

  // Analyse dans le corps du texte (années d'expérience & mots-clés)
  const yearsMatch = normAll.match(/(?:minimum|au moins|min\.?|at least|\+)?\s*(\d{1,2})\s*(?:a|-|–)?\s*(\d{1,2})?\s*ans?\s+d['’ ]?experience|\b(\d{1,2})\+?\s*years?\s+(?:of\s+)?experience|experience\s*:\s*(\d{1,2})\s*(?:a|-|–)?\s*(\d{1,2})?\s*ans?/i);
  if (yearsMatch) {
    const minY = Number(yearsMatch[1] || yearsMatch[3] || yearsMatch[4]);
    const maxY = yearsMatch[2] || yearsMatch[5] ? Number(yearsMatch[2] || yearsMatch[5]) : minY;
    if (Number.isFinite(minY)) {
      if (minY >= 5 || maxY >= 6) return 'senior';
      if (minY >= 2 || maxY >= 3) return 'confirme';
      return 'junior';
    }
  }

  if (/\b(stagiaire|stage pre-embauche|stage remunere|internship)\b/.test(normAll)) return 'stage';
  if (/\b(senior|profil senior|expert confirme)\b/.test(normAll)) return 'senior';
  if (/\b(profil confirme|professionnel\(le\) confirme|experimente|experimentee)\b/.test(normAll)) return 'confirme';
  if (/\b(junior|debutant|premier emploi|premiere experience|jeune diplome|bootcamp|autodidacte)\b/.test(normAll)) return 'junior';

  return 'non-precise';
}

export function isGenericCompany(name = '') {
  const cleaned = normalizeText(name).trim();
  if (!cleaned || cleaned.length < 2) return true;
  return GENERIC_COMPANY_PATTERNS.some((rx) => rx.test(cleaned));
}

export function sanitizeCompanyName(raw = '') {
  let c = decodeEntities(String(raw || ''))
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\([^)]*https?:\/\/[^)]*\)/gi, '')
    .replace(/^[\s•\-–—:|.,]+|[\s•\-–—:|,]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Retirer un point final sauf abréviations légales (Inc., Ltd., Corp., Co., S.A.)
  if (c.endsWith('.') && !/\b(?:Inc|Ltd|Corp|Co|S\.A|Sarl|SAS|LLC)\.$/i.test(c)) {
    c = c.slice(0, -1).trim();
  }

  if (!c) return '';

  // Nettoyer les préfixes pollués comme "OFFRE D'EMPLOI - WEBMASTER. B-INTECH" ou "WEBMASTER. B-INTECH"
  c = c.replace(/^(?:offre\s*d['’]?emploi|recrutement|avis\s+de\s+recrutement)\s*[:\-–—.]?\s*/i, '').trim();
  if (/^[A-ZÀ-Ÿ\s/\-]{4,35}\.\s+[A-Z0-9]/.test(c)) {
    const parts = c.split(/\.\s+/);
    const tail = parts[parts.length - 1].trim();
    if (tail.length >= 2 && !isGenericCompany(tail)) {
      c = tail;
    }
  }

  // Supprimer les articles / présentations génériques en tête
  c = c
    .replace(/^(?:le\s+cabinet(?:\s+de\s+conseil[^A-ZÀ-Ÿ]*)?|l['’]agence(?:\s+de\s+voyages)?|la\s+soci[ée]t[ée]|l['’]entreprise|contexte|description)\s+/i, '')
    .replace(/^(?:la|le|l['’]|les)\s+/i, '')
    .replace(/\s*\((?:antenne|bureau|filiale)[^)]*\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Mettre en Title Case si entièrement en minuscules (ex: "agence dakar terminus")
  if (c && c === c.toLowerCase() && /[a-zà-ÿ]/.test(c)) {
    c = c.replace(/\b([a-zà-ÿ])/g, (m) => m.toUpperCase());
  }

  if (c.length > 68) return '';
  if (isGenericCompany(c)) return '';
  return c;
}

export function fallbackCompanyForSource(source = '') {
  const s = String(source || '').trim();
  if (!s) return 'Entreprise vérifiée';
  if (/coinafrique/i.test(s)) return 'Annonceur CoinAfrique';
  if (/expat[- ]dakar/i.test(s)) return 'Entreprise locale (Expat-Dakar)';
  if (/emplois[ée]n[ée]gal/i.test(s)) return 'Entreprise via EmploiSénégal';
  return `Entreprise via ${s}`;
}

export function extractCompanyFromText(title = '', desc = '', existingCompany = '', source = '') {
  const cleanTitle = decodeEntities(String(title || '')).replace(/\s+/g, ' ').trim();
  const cleanDesc = decodeEntities(String(desc || '')).trim();

  // Si le nom d'entreprise existant est déjà propre et spécifique (et non pollué), on le garde
  const sanitizedExisting = sanitizeCompanyName(existingCompany);
  const existingWasPolluted = /webmaster\.|offre\s*d['’]?emploi|recrutement/i.test(String(existingCompany || ''));

  const tryCandidate = (raw) => {
    const cleaned = sanitizeCompanyName(raw);
    if (!cleaned || cleaned.length < 2) return null;
    if (/^(?:nous|vous|notre|votre|un|une|des|cette|ce|poste|profil|mission|taches|candidat)/i.test(cleaned)) {
      return null;
    }
    return cleaned;
  };

  if (sanitizedExisting && !existingWasPolluted) {
    return sanitizedExisting;
  }

  // 1. Champ structuré explicite dans la description ("• Entreprise / Employeur : ORCA Sénégal", "Entreprise : Concord AI")
  const labeledMatch = cleanDesc.match(
    /(?:^|\n|•)\s*(?:Entreprise|Employeur|Soci[ée]t[ée]|Organisme|Structure)(?:\s*\/\s*(?:Employeur|Soci[ée]t[ée]|Structure))?\s*:\s*([^\n(|]{2,65})/i
  );
  if (labeledMatch) {
    const rawVal = labeledMatch[1].split(/\s+(?:Type|Lieu|Localisation|Contrat|Exp[ée]rience|R[ée]mun[ée]ration)\s*:/i)[0];
    const cand = tryCandidate(rawVal);
    if (cand) return cand;
  }

  // 2. Titre de type "Recrutement ORCA Sénégal : Community Manager..."
  const titleRecruitMatch = cleanTitle.match(/^Recrutement\s+([^:–—\-]{2,55}?)\s*[:–—]\s+.+/i);
  if (titleRecruitMatch) {
    const cand = tryCandidate(titleRecruitMatch[1]);
    if (cand && !/\b(?:agent|assistant|community|developpeur|stagiaire|operateur|commercial|graphiste|webmaster|technicien|boucher|cuisinier|chauffeur|plombier|electricien|infirmier|comptable|vendeur|caissier|gardien|macon|serveur|livreur|mecanicien)\b/i.test(normalizeText(cand))) {
      return cand;
    }
  }

  // 3. Description explicite "<Entreprise> recrute ..." ou "<Entreprise> renforce ... et recrute"
  const descRecrutePatterns = [
    /(?:^|\n|\.\s+)([A-Z0-9][A-Za-zÀ-ÿ0-9&.+\-' ]{1,42}?)\s+recrute\b/,
    /(?:^|\n)([a-z][a-zà-ÿ0-9&.+\-' ]{3,38}?)\s+recrute\b/,
    /(?:^|\n|\.\s+)([A-Z][A-Za-zÀ-ÿ0-9&.+\-' ]{2,42}?)\s+renforce\s+[^.\n]{3,95}\s+et\s+recrute\b/,
    /cabinet(?:\s+de\s+conseil[^.\n]{0,55})?\s+([A-Z][A-Za-zÀ-ÿ0-9&.+\-' ]{2,40}?)\s+recrute\b/i,
    /agence(?:\s+de\s+voyages)?\s+([A-Z][A-Za-zÀ-ÿ0-9&.+\-' ]{2,40}?)(?:\s*\([^)]*\))?(?:,\s*[^.\n]{5,120},)?\s+recrute\b/i
  ];
  for (const rx of descRecrutePatterns) {
    const m = cleanDesc.match(rx);
    if (m) {
      const cand = tryCandidate(m[1]);
      if (cand) return cand;
    }
  }

  // 4. Présentations d'organisations fréquentes au Sénégal (ALTEN, SDI Inc., FHI 360, Ministères, ONG)
  const orgIntroPatterns = [
    /Implant[ée]e?\s+[àa]\s+[^,\n]{2,35},\s+([A-Z][A-Za-zÀ-ÿ0-9&.+\-' ]{2,45}?)\s+est\s+(?:la\s+filiale|une?\s+(?:entreprise|soci[ée]t[ée]|cabinet|organisation|ONG|leader))/i,
    /La\s+Delivery\s+Unit\s+du\s+(Minist[èe]re\s+[^(\n.,]{5,65}(?:\s*\([A-Z]{2,8}\))?)/i,
    /(?:La\s+)?Soci[ée]t[ée]\s+de\s+D[ée]veloppement\s+International\s*\(([^)]{2,30})\)/i,
    /(?:^|\n)(?:Contexte\s+|Description\s+)?([A-Z][A-Za-zÀ-ÿ0-9&.+\-' ]{2,40}(?:\s*\([A-Z0-9 .\-]{2,15}\))?)\s+(?:est\s+une\s+(?:Organisation|ONG|entreprise|soci[ée]t[ée])|,\s*(?:organisme|enseigne|fondation|cabinet|soci[ée]t[ée])\s+)/i
  ];
  for (const rx of orgIntroPatterns) {
    const m = cleanDesc.match(rx);
    if (m) {
      const cand = tryCandidate(m[1]);
      if (cand) return cand;
    }
  }

  // 5. Suffixe de titre "Développeur Full Stack débutant (Télétravail) - Concord AI"
  const titleSuffixMatch = cleanTitle.match(/\s+-\s+([A-Z][A-Za-zÀ-ÿ0-9&.+ ]{2,35})$/);
  if (titleSuffixMatch) {
    const rawSuffix = titleSuffixMatch[1].trim();
    if (!/\b(?:dakar|senegal|thies|remote|teletravail|cdi|cdd|stage|session|h\/f|f\/h|commerciale?|assistante?|stagiaire|support|erp|ia|data|gestion|base de donnees|operations|telecoms|entreprises|cloud|solutions|marketing|digital|communication|infographie|web|mobile|design|reseau|systeme)\b/i.test(normalizeText(rawSuffix))) {
      const cand = tryCandidate(rawSuffix);
      if (cand) return cand;
    }
  }

  // 6. Titre "<Entreprise> recrute ..."
  const titleStartsRecrute = cleanTitle.match(/^([A-Z0-9][A-Za-zÀ-ÿ0-9 &.\-']{2,32})\s+recrute\b/i);
  if (titleStartsRecrute) {
    const cand = tryCandidate(titleStartsRecrute[1]);
    if (cand) return cand;
  }

  // 7. Fallback sur l'existant nettoyé (ex: "WEBMASTER. B-INTECH" -> "B-INTECH")
  if (sanitizedExisting) return sanitizedExisting;

  return fallbackCompanyForSource(source);
}

/**
 * Filtre universel v5 : accepte TOUTE véritable offre d'emploi (tous métiers et secteurs :
 * boucherie, restauration, commerce, BTP, transport, santé, finance, admin, tech, services...)
 * et écarte uniquement le bruit éditorial (résultats de concours, listes d'admis, articles de blog, récapitulatifs).
 */
export function isValidJobOffer(title = '', desc = '') {
  const cleanTitle = stripHtmlSingleLine(title);
  if (!cleanTitle || cleanTitle.length < 4) return false;

  const normTitle = normalizeText(cleanTitle);
  if (!normTitle || normTitle.length < 4) return false;
  if (GENERIC_NON_OFFER_TITLES.test(normTitle)) return false;
  if (NON_JOB_NOISE_PATTERNS.some((rx) => rx.test(normTitle))) return false;

  // Rejeter les annonces génériques "Les candidatures sont ouvertes" qui ne désignent aucun poste précis
  if (/\bles\s+candidatures\s+sont\s+ouvertes\b/i.test(normTitle)) {
    const hasSpecificRole = /\b(recrute|poste\s+de|emploi\s*:|offre\s+de\s+poste|technicien|chauffeur|boucher|cuisinier|commercial|comptable|infirmier|developpeur|assistant|agent|responsable|charge\s+de|directeur|ingenieur|stagiaire|vendeur|caissier|plombier|electricien|macon|medecin|enseignant|professeur|gardien|magasinier|pharmacien)\b/i.test(normTitle);
    if (!hasSpecificRole) return false;
  }

  // Filtrer les articles éditoriaux non-offres sur les portails WordPress
  const normDescHead = normalizeText(String(desc || '').slice(0, 280));
  if (/^(?:resultats?\s+du\s+concours|liste\s+des\s+admis|liste\s+definitive\s+des\s+admis|article\s+de\s+blog)\b/i.test(normDescHead)) {
    return false;
  }

  return true;
}

// Alias de rétrocompatibilité
export const isRelevantJob = isValidJobOffer;

export function extractEmail(text = '') {
  const m = String(text || '').match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (!m) return null;
  if (/example\.com|senjob\.com|expat-dakar\.com|coinafrique\.com|sentry|wixpress/i.test(m[0])) return null;
  return m[0];
}

export function extractPhone(text = '') {
  const m = String(text || '').match(/(?:\+221|00221)?\s*(?:7[05678]\s*\d{3}\s*\d{2}\s*\d{2})/);
  return m ? m[0].trim() : null;
}

export function inferContract(text = '') {
  const norm = normalizeText(text);
  if (/\bcdi\b/.test(norm)) return 'CDI';
  if (/\bcdd\b/.test(norm)) return 'CDD';
  if (/pre-embauche|preembauche/.test(norm)) return 'Stage pré-embauche';
  if (/stage|stagiaire/.test(norm)) return 'Stage';
  if (/freelance|prestation|consultant/.test(norm)) return 'Freelance / Prestation';
  return 'CDI / CDD';
}

async function safeFetchJson(url) {
  const res = await fetch(url, { headers: HEADERS_JSON, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function safeFetchHtml(url) {
  const res = await fetch(url, { headers: HEADERS_HTML, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

/**
 * Intercale les candidats issus de plusieurs pages/catégories en round-robin
 * afin de garantir une représentation équilibrée de tous les secteurs dans le plafond fixé.
 */
function interleaveUniqueCandidates(buckets, keyFn, maxItems) {
  const seen = new Set();
  const out = [];
  let round = 0;
  while (out.length < maxItems) {
    let sawAny = false;
    for (const bucket of buckets) {
      if (round < bucket.length) {
        sawAny = true;
        const item = bucket[round];
        const key = keyFn(item);
        if (key && !seen.has(key)) {
          seen.add(key);
          out.push(item);
          if (out.length >= maxItems) break;
        }
      }
    }
    if (!sawAny) break;
    round += 1;
  }
  return out;
}

async function mapWithConcurrency(items, concurrency, mapper) {
  const results = new Array(items.length);
  let cursor = 0;

  async function worker() {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await mapper(items[index], index);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length || 1) }, () => worker());
  await Promise.all(workers);
  return results.filter(Boolean);
}

/* ============================================================================
   NIVEAU 1 : LES 4 SITES PRIORITAIRES SÉNÉGAL (COUVERTURE UNIVERSELLE TOUS SECTEURS)
   ============================================================================ */

async function fetchSenjobPriority() {
  const pages = [
    'https://senjob.com/offres-d-emploi.php',             // Listing général page 1
    'https://senjob.com/offres-d-emploi.php?page=2',      // Listing général page 2
    'https://senjob.com/offres-d-emploi.php?Category=8',  // Informatique, Télécoms
    'https://senjob.com/offres-d-emploi.php?Category=3',  // Marketing, Communication
    'https://senjob.com/offres-d-emploi.php?Category=1',  // Commercial, Vente
    'https://senjob.com/offres-d-emploi.php?Category=2',  // Finances, Comptabilité
    'https://senjob.com/offres-d-emploi.php?Category=15', // Administration, Secrétariat
    'https://senjob.com/offres-d-emploi.php?Category=16', // Hôtellerie, Restauration
    'https://senjob.com/offres-d-emploi.php?Category=12', // BTP, Industrie
    'https://senjob.com/offres-d-emploi.php?Category=18', // Transport, Logistique
    'https://senjob.com/offres-d-emploi.php?Category=20', // Santé, Médical
    'https://senjob.com/offres-d-emploi.php?Category=25', // Éducation, Formation
    'https://senjob.com/offres-d-emploi.php?Category=19'  // Services, Artisanat
  ];

  const pageBuckets = [];
  for (const pageUrl of pages) {
    const bucket = [];
    try {
      const html = await safeFetchHtml(pageUrl);
      const regex = /<a[^>]+href=["'](https?:\/\/senjob\.com\/jobseekers\/[^"']*_e_\d+\.html)["'][^>]*>([\s\S]*?)<\/a>/gi;
      let m;
      while ((m = regex.exec(html)) !== null) {
        const href = m[1];
        const title = stripHtmlSingleLine(m[2]);
        if (!title || title.length < 4 || !isDirectOfferUrl(href)) continue;
        if (!isValidJobOffer(title, '')) continue;
        bucket.push({ href, title });
      }
    } catch {
      // Poursuivre sur les autres catégories
    }
    if (bucket.length > 0) pageBuckets.push(bucket);
  }

  const selected = interleaveUniqueCandidates(pageBuckets, (c) => c.href, 45);
  const now = new Date();
  const nowIso = now.toISOString();

  return mapWithConcurrency(selected, 4, async ({ href, title }, idx) => {
    let description = `${title} — Offre publiée sur Senjob (Dakar, Sénégal).`;
    let rawCompany = '';
    let email = null;
    let phone = null;
    let deadline = null;
    let ogImage = null;
    let dateInfo = { publishedAt: nowIso.slice(0, 10), publishedAtEstimated: true };

    try {
      const detailHtml = await safeFetchHtml(href);
      const metaDesc = (detailHtml.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) || [])[1] || '';
      const bodyMatch =
        detailHtml.match(/<div[^>]+class=["'][^"']*(?:description|job-desc|detail|content-job|annonce)[^"']*["'][^>]*>([\s\S]{80,5000}?)<\/div>/i)
        || detailHtml.match(/<td[^>]+class=["'][^"']*text[^"']*["'][^>]*>([\s\S]{80,5000}?)<\/td>/i);

      const structured = htmlToStructuredText(bodyMatch ? bodyMatch[1] : metaDesc);
      if (structured.length >= 45) {
        description = truncateCleanly(structured, DEFAULT_MAX_DESC_LEN);
      }
      const companyMatch = detailHtml.match(/(?:Entreprise|Soci[ée]t[ée]|Recruteur)\s*:?\s*<\/[^>]+>\s*<[^>]+>([^<]{2,60})</i);
      rawCompany = companyMatch ? stripHtmlSingleLine(companyMatch[1]) : '';
      dateInfo = extractPublishedDateFromHtml(detailHtml, now);
      ogImage = extractOgImage(detailHtml);
      email = extractEmail(description);
      phone = extractPhone(description);
      deadline = extractDeadline(description) || extractDeadline(stripHtmlSingleLine(detailHtml));
    } catch {
      // Conserver le résumé de base
    }

    const company = extractCompanyFromText(title, description, rawCompany, 'Senjob');
    const isRemote = /télétravail|teletravail|remote|à distance/i.test(`${title} ${description}`);
    const contractType = inferContract(`${title} ${description}`);
    const idMatch = href.match(/_e_(\d+)\.html/);

    return {
      id: `senjob-live-${idMatch ? idMatch[1] : idx}`,
      title,
      company,
      location: isRemote ? 'Dakar / Télétravail' : 'Dakar, Sénégal',
      region: 'senegal',
      workMode: isRemote ? 'remote' : /hybride/i.test(description) ? 'hybrid' : 'onsite',
      contractType,
      source: 'Senjob',
      sourceCategory: 'priority-senegal',
      publishedAt: dateInfo.publishedAt,
      publishedAtEstimated: dateInfo.publishedAtEstimated,
      deadline,
      deadlineIso: parseDeadlineIso(deadline, now),
      salary: extractSalary(title, description),
      experienceLevel: extractExperienceLevel(title, description, contractType),
      ogImage,
      url: sanitizeUrl(href),
      applyEmail: email,
      applyPhone: phone,
      lastVerifiedAt: nowIso,
      linkVerified: true,
      description
    };
  });
}

async function fetchExpatDakarPriority() {
  const pages = [
    'https://www.expat-dakar.com/emploi',
    'https://www.expat-dakar.com/emploi?page=2',
    'https://www.expat-dakar.com/emploi-commerce-vente',
    'https://www.expat-dakar.com/emploi-restauration-hotellerie',
    'https://www.expat-dakar.com/emploi-transport-logistique',
    'https://www.expat-dakar.com/emploi-btp-construction',
    'https://www.expat-dakar.com/emploi-sante-medical',
    'https://www.expat-dakar.com/emploi-comptabilite-finance',
    'https://www.expat-dakar.com/emploi-informatique',
    'https://www.expat-dakar.com/emploi-marketing-communication',
    'https://www.expat-dakar.com/emploi-administration-secretariat'
  ];

  const pageBuckets = [];
  for (const pageUrl of pages) {
    const bucket = [];
    try {
      const html = await safeFetchHtml(pageUrl);
      const regex = /<a[^>]+href=["'](https:\/\/www\.expat-dakar\.com\/annonce\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
      let m;
      while ((m = regex.exec(html)) !== null) {
        const href = m[1];
        const title = stripHtmlSingleLine(m[2]);
        if (!title || title.length < 4 || !isDirectOfferUrl(href)) continue;
        if (!isValidJobOffer(title, '')) continue;
        bucket.push({ href, title });
      }
    } catch {
      // Poursuivre sur les autres catégories
    }
    if (bucket.length > 0) pageBuckets.push(bucket);
  }

  const selected = interleaveUniqueCandidates(pageBuckets, (c) => c.href, 45);
  const now = new Date();
  const nowIso = now.toISOString();

  return mapWithConcurrency(selected, 4, async ({ href, title }, idx) => {
    let description = `${title} — Offre publiée sur Expat-Dakar.`;
    let rawCompany = '';
    let location = 'Dakar, Sénégal';
    let email = null;
    let phone = null;
    let deadline = null;
    let ogImage = null;
    let dateInfo = { publishedAt: nowIso.slice(0, 10), publishedAtEstimated: true };

    try {
      const detailHtml = await safeFetchHtml(href);
      const bodyMatch = detailHtml.match(/class="listing-item__description"[^>]*>([\s\S]*?)<\/div>/i);
      const metaDesc = (detailHtml.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i) || [])[1] || '';
      const locMatch = detailHtml.match(/class="listing-item__address-location"[^>]*>([\s\S]*?)<\/span>/i);

      const structured = htmlToStructuredText(bodyMatch ? bodyMatch[1] : metaDesc);
      if (structured.length >= 35) {
        description = truncateCleanly(structured, DEFAULT_MAX_DESC_LEN);
      }
      if (locMatch) {
        const loc = stripHtmlSingleLine(locMatch[1]);
        if (loc.length >= 3) location = `${loc}, Sénégal`;
      }
      const authorMatch = metaDesc.match(/publiée par\s+([^.!]+)/i);
      rawCompany = authorMatch ? stripHtmlSingleLine(authorMatch[1]) : '';
      dateInfo = extractPublishedDateFromHtml(detailHtml, now);
      ogImage = extractOgImage(detailHtml);
      email = extractEmail(description);
      phone = extractPhone(description);
      deadline = extractDeadline(description);
    } catch {
      // Conserver le résumé de base
    }

    const company = extractCompanyFromText(title, description, rawCompany, 'Expat-Dakar');
    const isRemote = /télétravail|teletravail|remote|à distance/i.test(`${title} ${description}`);
    const contractType = inferContract(`${title} ${description}`);
    const idMatch = href.match(/-(\d+)$/);

    return {
      id: `expatdakar-live-${idMatch ? idMatch[1] : idx}`,
      title,
      company,
      location,
      region: 'senegal',
      workMode: isRemote ? 'remote' : /hybride/i.test(description) ? 'hybrid' : 'onsite',
      contractType,
      source: 'Expat-Dakar',
      sourceCategory: 'priority-senegal',
      publishedAt: dateInfo.publishedAt,
      publishedAtEstimated: dateInfo.publishedAtEstimated,
      deadline,
      deadlineIso: parseDeadlineIso(deadline, now),
      salary: extractSalary(title, description),
      experienceLevel: extractExperienceLevel(title, description, contractType),
      ogImage,
      url: sanitizeUrl(href),
      applyEmail: email,
      applyPhone: phone,
      lastVerifiedAt: nowIso,
      linkVerified: true,
      description
    };
  });
}

async function fetchEmploiSenegalPriority() {
  const firstHtml = await safeFetchHtml('https://www.emploisenegal.com/recherche-jobs-senegal');
  if (/cf-challenge|just a moment|attention required/i.test(firstHtml)) {
    throw new Error('Protection Cloudflare active — consultation directe via Radar Door Waar');
  }

  const pagesHtml = [firstHtml];
  try {
    const page2Html = await safeFetchHtml('https://www.emploisenegal.com/recherche-jobs-senegal?page=1');
    if (page2Html && !/cf-challenge|just a moment|attention required/i.test(page2Html)) {
      pagesHtml.push(page2Html);
    }
  } catch {
    // Page 2 optionnelle
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const candidates = [];
  const seen = new Set();

  for (const html of pagesHtml) {
    const regex = /<a[^>]+href=["'](\/offre-emploi-senegal\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let m;
    while ((m = regex.exec(html)) !== null && candidates.length < 25) {
      const fullUrl = `https://www.emploisenegal.com${m[1]}`;
      const title = stripHtmlSingleLine(m[2]);
      if (!title || title.length < 5 || seen.has(fullUrl) || !isDirectOfferUrl(fullUrl)) continue;
      if (!isValidJobOffer(title, '')) continue;
      seen.add(fullUrl);
      candidates.push({ url: fullUrl, title });
    }
    if (candidates.length >= 25) break;
  }

  return mapWithConcurrency(candidates, 4, async (c, idx) => {
    let description = `Offre publiée sur EmploiSénégal : ${c.title}.`;
    let rawCompany = '';
    let email = null;
    let phone = null;
    let deadline = null;
    let ogImage = null;
    let dateInfo = { publishedAt: nowIso.slice(0, 10), publishedAtEstimated: true };

    try {
      const detailHtml = await safeFetchHtml(c.url);
      const bodyMatch =
        detailHtml.match(/<div[^>]+class=["'][^"']*(?:job-ad-description|job-description|field-name-body)[^"']*["'][^>]*>([\s\S]{60,6000}?)<\/div>/i)
        || detailHtml.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
      const structured = htmlToStructuredText(bodyMatch ? bodyMatch[1] : '');
      if (structured.length >= 40) {
        description = truncateCleanly(structured, DEFAULT_MAX_DESC_LEN);
      }
      const companyMatch = detailHtml.match(/class=["'][^"']*(?:company-title|company-name)[^"']*["'][^>]*>([\s\S]{2,80}?)<\//i);
      rawCompany = companyMatch ? stripHtmlSingleLine(companyMatch[1]) : '';
      dateInfo = extractPublishedDateFromHtml(detailHtml, now);
      ogImage = extractOgImage(detailHtml);
      email = extractEmail(description);
      phone = extractPhone(description);
      deadline = extractDeadline(description);
    } catch {
      // Conserver le résumé de base
    }

    const company = extractCompanyFromText(c.title, description, rawCompany, 'EmploiSénégal');
    const contractType = inferContract(`${c.title} ${description}`);
    const isRemote = /remote|télétravail|teletravail|à distance/i.test(`${c.title} ${description}`);

    return {
      id: `emploisenegal-live-${idx}-${Date.now().toString(36)}`,
      title: c.title,
      company,
      location: isRemote ? 'Dakar / Télétravail' : 'Dakar, Sénégal',
      region: 'senegal',
      workMode: isRemote ? 'remote' : /hybride/i.test(description) ? 'hybrid' : 'onsite',
      contractType,
      source: 'EmploiSénégal',
      sourceCategory: 'priority-senegal',
      publishedAt: dateInfo.publishedAt,
      publishedAtEstimated: dateInfo.publishedAtEstimated,
      deadline,
      deadlineIso: parseDeadlineIso(deadline, now),
      salary: extractSalary(c.title, description),
      experienceLevel: extractExperienceLevel(c.title, description, contractType),
      ogImage,
      url: sanitizeUrl(c.url),
      applyEmail: email,
      applyPhone: phone,
      lastVerifiedAt: nowIso,
      linkVerified: true,
      description
    };
  });
}

async function fetchCoinAfriquePriority() {
  const pages = [
    'https://sn.coinafrique.com/categorie/offres-demploi',
    'https://sn.coinafrique.com/categorie/offres-demploi?page=2',
    'https://sn.coinafrique.com/categorie/offres-demploi?page=3'
  ];

  const candidates = [];
  const seen = new Set();

  for (const pageUrl of pages) {
    try {
      const html = await safeFetchHtml(pageUrl);
      const cards = html.split(/class="col s6 m4 l3"/i).slice(1);

      for (const card of cards) {
        const hrefMatch = card.match(/href="(\/annonce\/offres-demploi\/[^"]+)"/i);
        const titleMatch = card.match(/class="ad__card-description"[^>]*>([\s\S]*?)<\/a>/i)
          || card.match(/title="([^"]+)"/i);
        const locMatch = card.match(/class="ad__card-location"[^>]*>([\s\S]*?)<\/p>/i);
        const cardDateMatch = card.match(/class="ad__card-timesince"[^>]*>([\s\S]*?)<\/span>/i);

        if (!hrefMatch || !titleMatch) continue;
        const fullUrl = `https://sn.coinafrique.com${hrefMatch[1]}`;
        const title = stripHtmlSingleLine(titleMatch[1]);
        if (!title || title.length < 4 || seen.has(fullUrl) || !isDirectOfferUrl(fullUrl)) continue;
        if (!isValidJobOffer(title, '')) continue;

        seen.add(fullUrl);
        candidates.push({
          url: fullUrl,
          title,
          location: locMatch ? stripHtmlSingleLine(locMatch[1]) : 'Dakar, Sénégal',
          cardDateHint: cardDateMatch ? stripHtmlSingleLine(cardDateMatch[1]) : ''
        });
        if (candidates.length >= 45) break;
      }
    } catch {
      // Poursuivre sur les pages suivantes
    }
    if (candidates.length >= 45) break;
  }

  const now = new Date();
  const nowIso = now.toISOString();

  return mapWithConcurrency(candidates, 4, async (c, idx) => {
    let description = `${c.title} — Annonce publiée sur CoinAfrique Sénégal (${c.location}).`;
    let email = null;
    let phone = null;
    let deadline = null;
    let ogImage = null;
    let dateInfo = { publishedAt: nowIso.slice(0, 10), publishedAtEstimated: true };

    if (c.cardDateHint) {
      const parsedHint = parseFrenchOrIsoDate(c.cardDateHint, now, { mode: 'past' });
      if (parsedHint) dateInfo = { publishedAt: parsedHint, publishedAtEstimated: false };
    }

    try {
      const detailHtml = await safeFetchHtml(c.url);
      if (/(?:\.\.\.|…)$/.test(c.title)) {
        const h1Match = detailHtml.match(/<h1[^>]*>([\s\S]{4,180}?)<\/h1>/i)
          || detailHtml.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']{4,180})["']/i);
        if (h1Match) {
          const fullTitle = stripHtmlSingleLine(h1Match[1]).replace(/\s*[-|–]\s*CoinAfrique.*$/i, '').trim();
          if (fullTitle.length > c.title.length - 3 && !/(?:\.\.\.|…)$/.test(fullTitle)) {
            c.title = fullTitle;
          }
        }
      }
      const descMatch = detailHtml.match(/class="ad__info__box ad__info__box-descriptions"[^>]*>([\s\S]*?)<\/div>/i)
        || detailHtml.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i);
      const structured = htmlToStructuredText(descMatch ? descMatch[1] : '').replace(/^Détails du produit\s*/i, '').trim();
      if (structured.length >= 35) {
        description = truncateCleanly(structured, DEFAULT_MAX_DESC_LEN);
      }
      const detailDate = extractPublishedDateFromHtml(detailHtml, now);
      if (!detailDate.publishedAtEstimated) {
        dateInfo = detailDate;
      }
      ogImage = extractOgImage(detailHtml);
      email = extractEmail(description);
      phone = extractPhone(description);
      deadline = extractDeadline(description);
    } catch {
      // Conserver le résumé de base
    }

    const company = extractCompanyFromText(c.title, description, '', 'CoinAfrique');
    const contractType = inferContract(`${c.title} ${description}`);
    const idMatch = c.url.match(/-(\d+)$/);

    return {
      id: `coinafrique-live-${idMatch ? idMatch[1] : idx}`,
      title: c.title,
      company,
      location: c.location || 'Dakar, Sénégal',
      region: 'senegal',
      workMode: /télétravail|teletravail|remote|à distance/i.test(`${c.title} ${description}`) ? 'remote' : 'onsite',
      contractType,
      source: 'CoinAfrique',
      sourceCategory: 'priority-senegal',
      publishedAt: dateInfo.publishedAt,
      publishedAtEstimated: dateInfo.publishedAtEstimated,
      deadline,
      deadlineIso: parseDeadlineIso(deadline, now),
      salary: extractSalary(c.title, description),
      experienceLevel: extractExperienceLevel(c.title, description, contractType),
      ogImage,
      url: sanitizeUrl(c.url),
      applyEmail: email,
      applyPhone: phone,
      lastVerifiedAt: nowIso,
      linkVerified: true,
      description
    };
  });
}

/* ============================================================================
   NIVEAU 2 : PORTAILS COMPLÉMENTAIRES SÉNÉGAL & REMOTE INTERNATIONAL
   ============================================================================ */

async function fetchWordPressSource({ name, baseUrl, region = 'senegal', defaultLocation = 'Dakar, Sénégal' }) {
  const endpoint = `${baseUrl.replace(/\/$/, '')}/wp-json/wp/v2/posts?per_page=45&_embed=wp:featuredmedia`;
  const posts = await safeFetchJson(endpoint);
  if (!Array.isArray(posts)) return [];

  const now = new Date();
  const nowIso = now.toISOString();
  const results = [];
  for (const post of posts) {
    if (results.length >= 30) break;
    if (!isDirectOfferUrl(post.link)) continue;
    const title = stripHtmlSingleLine(post?.title?.rendered || '');
    const fullStructured = htmlToStructuredText(post?.content?.rendered || post?.excerpt?.rendered || '');
    const structured = truncateCleanly(fullStructured, DEFAULT_MAX_DESC_LEN);
    if (!title || !isValidJobOffer(title, structured)) continue;

    const isRemote = /télétravail|teletravail|remote|à distance/i.test(structured);
    const contractType = inferContract(`${title} ${structured}`);
    const deadline = extractDeadline(fullStructured);
    const featuredUrl = post?._embedded?.['wp:featuredmedia']?.[0]?.source_url || '';
    const safeOg = sanitizeUrl(featuredUrl);
    const ogImage = safeOg && safeOg.startsWith('https://') ? safeOg : null;
    const hasPostDate = Boolean(post.date && /^\d{4}-\d{2}-\d{2}/.test(post.date));

    results.push({
      id: `wp-${normalizeText(name).replace(/\s+/g, '-')}-${post.id}`,
      title,
      company: extractCompanyFromText(title, fullStructured, '', name),
      location: isRemote ? `${defaultLocation} / Télétravail` : defaultLocation,
      region,
      workMode: isRemote ? 'remote' : 'onsite',
      contractType,
      source: name,
      sourceCategory: 'local-senegal',
      publishedAt: hasPostDate ? post.date.slice(0, 10) : nowIso.slice(0, 10),
      publishedAtEstimated: !hasPostDate,
      deadline,
      deadlineIso: parseDeadlineIso(deadline, now),
      salary: extractSalary(title, fullStructured),
      experienceLevel: extractExperienceLevel(title, fullStructured, contractType),
      ogImage,
      url: sanitizeUrl(post.link),
      applyEmail: extractEmail(fullStructured),
      applyPhone: extractPhone(fullStructured),
      lastVerifiedAt: nowIso,
      linkVerified: true,
      description: structured
    });
  }
  return results;
}

async function fetchRemotive() {
  const data = await safeFetchJson('https://remotive.com/api/remote-jobs?limit=30');
  const jobs = Array.isArray(data?.jobs) ? data.jobs : [];
  const now = new Date();
  const nowIso = now.toISOString();

  return jobs
    .filter((j) => isDirectOfferUrl(j.url) && isValidJobOffer(j.title, `${j.category} ${(j.tags || []).join(' ')}`))
    .slice(0, 10)
    .map((j) => {
      const fullDesc = htmlToStructuredText(j.description || '');
      const desc = truncateCleanly(fullDesc, DEFAULT_MAX_DESC_LEN);
      const contractType = j.job_type === 'freelance' ? 'Freelance / Remote' : 'CDI / Remote International';
      const hasDate = Boolean(j.publication_date);
      const safeLogo = sanitizeUrl(j.company_logo || '');
      return {
        id: `remotive-${j.id}`,
        title: stripHtmlSingleLine(j.title),
        company: extractCompanyFromText(j.title, fullDesc, j.company_name, 'Remotive'),
        location: j.candidate_required_location || 'Worldwide Remote',
        region: 'international',
        workMode: 'remote',
        contractType,
        source: 'Remotive',
        sourceCategory: 'remote-international',
        publishedAt: hasDate ? String(j.publication_date).slice(0, 10) : nowIso.slice(0, 10),
        publishedAtEstimated: !hasDate,
        deadline: extractDeadline(fullDesc),
        deadlineIso: parseDeadlineIso(extractDeadline(fullDesc), now),
        salary: (j.salary && String(j.salary).trim()) || extractSalary(j.title, fullDesc),
        experienceLevel: extractExperienceLevel(j.title, fullDesc, contractType),
        ogImage: safeLogo && safeLogo.startsWith('https://') ? safeLogo : null,
        url: sanitizeUrl(j.url),
        lastVerifiedAt: nowIso,
        linkVerified: true,
        description: desc
      };
    });
}

async function fetchJobicy() {
  const data = await safeFetchJson('https://jobicy.com/api/v2/remote-jobs?count=25');
  const jobs = Array.isArray(data?.jobs) ? data.jobs : [];
  const now = new Date();
  const nowIso = now.toISOString();

  return jobs
    .filter((j) => isDirectOfferUrl(j.url) && isValidJobOffer(j.jobTitle, `${j.jobIndustry?.join(' ') || ''} ${j.jobExcerpt || ''}`))
    .slice(0, 10)
    .map((j) => {
      const title = stripHtmlSingleLine(j.jobTitle);
      const fullDesc = htmlToStructuredText(j.jobDescription || j.jobExcerpt || '');
      const desc = truncateCleanly(fullDesc, DEFAULT_MAX_DESC_LEN);
      const contractType = Array.isArray(j.jobType) ? j.jobType.join(' / ') : 'Remote';
      const hasDate = Boolean(j.pubDate);
      const safeLogo = sanitizeUrl(j.companyLogo || '');
      const apiSalary = j.annualSalaryMin && j.annualSalaryMax
        ? `${j.annualSalaryMin} - ${j.annualSalaryMax} ${j.salaryCurrency || 'USD'}/an`
        : null;
      return {
        id: `jobicy-${j.id}`,
        title,
        company: extractCompanyFromText(title, fullDesc, j.companyName, 'Jobicy'),
        location: j.jobGeo || 'Remote Worldwide',
        region: 'international',
        workMode: 'remote',
        contractType,
        source: 'Jobicy',
        sourceCategory: 'remote-international',
        publishedAt: hasDate ? String(j.pubDate).slice(0, 10) : nowIso.slice(0, 10),
        publishedAtEstimated: !hasDate,
        deadline: extractDeadline(fullDesc),
        deadlineIso: parseDeadlineIso(extractDeadline(fullDesc), now),
        salary: apiSalary || extractSalary(title, fullDesc),
        experienceLevel: extractExperienceLevel(title, `${j.jobLevel || ''} ${fullDesc}`, contractType),
        ogImage: safeLogo && safeLogo.startsWith('https://') ? safeLogo : null,
        url: sanitizeUrl(j.url),
        lastVerifiedAt: nowIso,
        linkVerified: true,
        description: desc
      };
    });
}

async function fetchArbeitnow() {
  const data = await safeFetchJson('https://www.arbeitnow.com/api/job-board-api');
  const jobs = Array.isArray(data?.data) ? data.data : [];
  const now = new Date();
  const nowIso = now.toISOString();

  return jobs
    .filter((j) => j.remote && isDirectOfferUrl(j.url) && isValidJobOffer(j.title, (j.tags || []).join(' ')))
    .slice(0, 8)
    .map((j) => {
      const title = stripHtmlSingleLine(j.title);
      const fullDesc = htmlToStructuredText(j.description || '');
      const desc = truncateCleanly(fullDesc, DEFAULT_MAX_DESC_LEN);
      const contractType = (j.job_types || []).join(' / ') || 'Remote';
      const hasDate = Boolean(j.created_at);
      return {
        id: `arbeitnow-${j.slug}`,
        title,
        company: extractCompanyFromText(title, fullDesc, j.company_name, 'Arbeitnow'),
        location: `${j.location || 'Europe'} (Remote)`,
        region: 'international',
        workMode: 'remote',
        contractType,
        source: 'Arbeitnow',
        sourceCategory: 'remote-international',
        publishedAt: hasDate
          ? new Date(j.created_at * 1000).toISOString().slice(0, 10)
          : nowIso.slice(0, 10),
        publishedAtEstimated: !hasDate,
        deadline: extractDeadline(fullDesc),
        deadlineIso: parseDeadlineIso(extractDeadline(fullDesc), now),
        salary: extractSalary(title, fullDesc),
        experienceLevel: extractExperienceLevel(title, fullDesc, contractType),
        ogImage: null,
        url: sanitizeUrl(j.url),
        lastVerifiedAt: nowIso,
        linkVerified: true,
        description: desc
      };
    });
}

async function enrichWithHuggingFace(job) {
  const token = process.env.HF_TOKEN;
  if (!token || !job.description || job.description.length < 120) return null;
  try {
    const res = await fetch('https://router.huggingface.co/hf-inference/models/facebook/bart-large-cnn', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ inputs: job.description.slice(0, 900), parameters: { max_length: 110, min_length: 35 } }),
      signal: AbortSignal.timeout(10000)
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && data[0]?.summary_text) return data[0].summary_text.trim();
  } catch {
    return null;
  }
  return null;
}

/* ============================================================================
   HYGIÈNE DES DONNÉES : NORMALISATION, DÉDOUBLONNAGE CROSS-SOURCES & PURGE
   ============================================================================ */

export function normalizeAndCleanJob(job, now = new Date()) {
  const nowIso = now.toISOString();
  const description = repairTruncatedDescription(job.description || '', DEFAULT_MAX_DESC_LEN);
  const title = repairTruncatedTitle(job.title || '', description, job.url || '');
  const source = String(job.source || 'Direct').trim();
  const company = extractCompanyFromText(title, description, job.company || '', source);
  const contractType = job.contractType || inferContract(`${title} ${description}`);

  const deadline = job.deadline ? decodeEntities(String(job.deadline)).trim() : extractDeadline(description);
  const deadlineIso = job.deadlineIso || parseDeadlineIso(deadline, now);

  const parsedPub = parseFrenchOrIsoDate(job.publishedAt, now, { mode: 'past' });
  const publishedAt = parsedPub || nowIso.slice(0, 10);
  const publishedAtEstimated = typeof job.publishedAtEstimated === 'boolean'
    ? job.publishedAtEstimated
    : !parsedPub;

  const rawOg = job.ogImage ? sanitizeUrl(job.ogImage) : null;
  const ogImage = rawOg && rawOg.startsWith('https://') ? rawOg : null;

  const salary = job.salary || extractSalary(title, description);
  const experienceLevel = job.experienceLevel && ['stage', 'junior', 'confirme', 'senior', 'non-precise'].includes(job.experienceLevel)
    ? job.experienceLevel
    : extractExperienceLevel(title, description, contractType);

  const applyEmail = job.applyEmail || extractEmail(description);
  const applyPhone = job.applyPhone || extractPhone(description);

  const cleaned = {
    ...job,
    title,
    company,
    location: stripHtmlSingleLine(job.location || (job.region === 'international' ? 'Remote' : 'Dakar, Sénégal')),
    contractType,
    source,
    publishedAt,
    publishedAtEstimated,
    deadline: deadline || null,
    deadlineIso: deadlineIso || null,
    salary: salary || null,
    experienceLevel,
    ogImage,
    url: sanitizeUrl(job.url),
    applyEmail: applyEmail || null,
    applyPhone: applyPhone || null,
    lastVerifiedAt: job.lastVerifiedAt || nowIso,
    linkVerified: job.linkVerified !== false,
    description
  };

  return cleaned;
}

function canonicalUrlKey(rawUrl = '') {
  try {
    const u = new URL(rawUrl);
    for (const k of Array.from(u.searchParams.keys())) {
      if (/^(?:utm_|fbclid|gclid|ref|source)/i.test(k)) u.searchParams.delete(k);
    }
    return `${u.origin}${u.pathname.replace(/\/+$/, '')}${u.search}`.toLowerCase();
  } catch {
    return String(rawUrl || '').trim().toLowerCase().replace(/\/+$/, '');
  }
}

function canonicalCoreTitle(title = '') {
  return normalizeText(title)
    .replace(/\b(?:offre d emploi|offre d'emploi|recrutement|avis de recrutement|session 20\d{2}|urgent|h f|f h|h\/f|f\/h|cdi|cdd|stage|dakar|senegal|teletravail|remote)\b/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function titleTokenSimilarity(coreA, coreB) {
  if (!coreA || !coreB) return 0;
  if (coreA === coreB) return 1;
  const setA = new Set(coreA.split(' ').filter((w) => w.length >= 2));
  const setB = new Set(coreB.split(' ').filter((w) => w.length >= 2));
  if (setA.size === 0 || setB.size === 0) return 0;
  let inter = 0;
  for (const w of setA) {
    if (setB.has(w)) inter += 1;
  }
  const union = new Set([...setA, ...setB]).size;
  return inter / union;
}

function jobRichnessScore(job) {
  let score = Math.min(2200, (job.description || '').length);
  if (!isGenericCompany(job.company)) score += 300;
  if (job.deadlineIso) score += 220;
  else if (job.deadline) score += 120;
  if (job.applyEmail) score += 150;
  if (job.applyPhone) score += 80;
  if (job.salary) score += 120;
  if (job.ogImage) score += 80;
  if (job.publishedAtEstimated === false) score += 100;
  return score;
}

function mergeTwoJobs(primary, secondary) {
  const [winner, loser] = jobRichnessScore(primary) >= jobRichnessScore(secondary)
    ? [primary, secondary]
    : [secondary, primary];

  const altMap = new Map();
  const winnerUrlKey = canonicalUrlKey(winner.url);

  for (const src of [...(winner.alternateSources || []), ...(loser.alternateSources || [])]) {
    if (!src?.url) continue;
    const k = canonicalUrlKey(src.url);
    if (k !== winnerUrlKey && !altMap.has(k)) {
      altMap.set(k, { source: src.source, url: sanitizeUrl(src.url) });
    }
  }
  const loserUrlKey = canonicalUrlKey(loser.url);
  if (loserUrlKey && loserUrlKey !== winnerUrlKey && !altMap.has(loserUrlKey)) {
    altMap.set(loserUrlKey, { source: loser.source, url: sanitizeUrl(loser.url) });
  }

  const mergedCompany = !isGenericCompany(winner.company)
    ? winner.company
    : (!isGenericCompany(loser.company) ? loser.company : winner.company);

  const mergedPublishedAt = winner.publishedAtEstimated === false
    ? winner.publishedAt
    : (loser.publishedAtEstimated === false ? loser.publishedAt : winner.publishedAt);

  const mergedEstimated = winner.publishedAtEstimated === false || loser.publishedAtEstimated === false
    ? false
    : Boolean(winner.publishedAtEstimated);

  const merged = {
    ...winner,
    company: mergedCompany,
    publishedAt: mergedPublishedAt,
    publishedAtEstimated: mergedEstimated,
    deadline: winner.deadline || loser.deadline || null,
    deadlineIso: winner.deadlineIso || loser.deadlineIso || null,
    salary: winner.salary || loser.salary || null,
    ogImage: winner.ogImage || loser.ogImage || null,
    applyEmail: winner.applyEmail || loser.applyEmail || null,
    applyPhone: winner.applyPhone || loser.applyPhone || null,
    experienceLevel: winner.experienceLevel && winner.experienceLevel !== 'non-precise'
      ? winner.experienceLevel
      : (loser.experienceLevel || 'non-precise')
  };

  const alternateSources = Array.from(altMap.values());
  if (alternateSources.length > 0) {
    merged.alternateSources = alternateSources;
  }

  return merged;
}

function areCrossSourceDuplicates(a, b) {
  if (normalizeText(a.source) === normalizeText(b.source)) return false;

  const coreA = canonicalCoreTitle(a.title);
  const coreB = canonicalCoreTitle(b.title);
  if (coreA.length < 8 || coreB.length < 8) return false;

  const sim = titleTokenSimilarity(coreA, coreB);
  if (sim < 0.8) return false;

  const compA = normalizeText(a.company);
  const compB = normalizeText(b.company);
  const sameNonGenericCompany = !isGenericCompany(a.company) && !isGenericCompany(b.company)
    && (compA === compB || compA.includes(compB) || compB.includes(compA));

  if (sameNonGenericCompany && sim >= 0.8) return true;

  // Titre quasi-identique (>= 0.95) dans la même région avec au moins une entreprise générique ou même zone
  const sameRegion = (a.region || 'senegal') === (b.region || 'senegal');
  if (sim >= 0.95 && sameRegion) {
    const locA = normalizeText(a.location);
    const locB = normalizeText(b.location);
    const compatibleLoc = locA === locB
      || (locA.includes('senegal') && locB.includes('senegal'))
      || (locA.includes('dakar') && locB.includes('dakar'));
    const oneGeneric = isGenericCompany(a.company) || isGenericCompany(b.company);
    if (compatibleLoc || oneGeneric) return true;
  }

  return false;
}

export function deduplicateJobs(jobs) {
  // 1. Dédoublonnage exact par URL canonique
  const byUrl = new Map();
  for (const job of jobs) {
    if (!isDirectOfferUrl(job.url)) continue;
    const key = canonicalUrlKey(job.url);
    const existing = byUrl.get(key);
    byUrl.set(key, existing ? mergeTwoJobs(existing, job) : job);
  }

  // 2. Dédoublonnage secondaire par titre normalisé + source (reposts sur le même site)
  const byTitleSource = new Map();
  for (const job of byUrl.values()) {
    const key = `${normalizeText(job.source)}|${canonicalCoreTitle(job.title) || normalizeText(job.title)}`;
    const existing = byTitleSource.get(key);
    byTitleSource.set(key, existing ? mergeTwoJobs(existing, job) : job);
  }

  // 3. Dédoublonnage cross-sources (titre quasi-identique + entreprise/localisation compatibles)
  const crossDeduped = [];
  for (const job of byTitleSource.values()) {
    const matchIdx = crossDeduped.findIndex((existing) => areCrossSourceDuplicates(existing, job));
    if (matchIdx >= 0) {
      crossDeduped[matchIdx] = mergeTwoJobs(crossDeduped[matchIdx], job);
    } else {
      crossDeduped.push(job);
    }
  }

  return crossDeduped;
}

export function purgeStaleJobs(jobs, now = new Date()) {
  const todayIso = now.toISOString().slice(0, 10);
  const kept = [];
  let purgedExpiredCount = 0;
  let purgedOldCount = 0;

  for (const job of jobs) {
    if (job.deadlineIso && /^\d{4}-\d{2}-\d{2}$/.test(job.deadlineIso) && job.deadlineIso < todayIso) {
      purgedExpiredCount += 1;
      continue;
    }
    const ageDays = getJobAgeDays(job.publishedAt, now);
    if (ageDays > MAX_AGE_DAYS) {
      purgedOldCount += 1;
      continue;
    }
    kept.push(job);
  }

  return { kept, purgedExpiredCount, purgedOldCount };
}

/**
 * Vérification HTTP HEAD légère avec concurrence limitée.
 * Supprime UNIQUEMENT les liens confirmés morts (HTTP 404 ou 410).
 * Conserve prudemment l'offre en cas de 403/405/429/5xx ou timeout (anti-bot).
 */
async function verifyJobLinks(jobs, { concurrency = 5, timeoutMs = 6000 } = {}) {
  const nowIso = new Date().toISOString();
  const kept = [];
  let purgedDeadCount = 0;
  let idx = 0;

  async function worker() {
    while (idx < jobs.length) {
      const current = jobs[idx++];
      try {
        const res = await fetch(current.url, {
          method: 'HEAD',
          redirect: 'follow',
          headers: HEADERS_HTML,
          signal: AbortSignal.timeout(timeoutMs)
        });
        if (res.status === 404 || res.status === 410) {
          purgedDeadCount += 1;
          continue;
        }
        if (res.status >= 200 && res.status < 400) {
          kept.push({ ...current, lastVerifiedAt: nowIso, linkVerified: true });
        } else {
          // 403 / 405 / 429 / 5xx : fallback sûr
          kept.push(current);
        }
      } catch {
        // Erreur réseau / timeout : fallback sûr
        kept.push(current);
      }
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, jobs.length || 1) }, () => worker());
  await Promise.all(workers);

  return { kept, purgedDeadCount };
}

/* ============================================================================
   EXÉCUTION PRINCIPALE
   ============================================================================ */

async function run() {
  const args = new Set(process.argv.slice(2));
  const reprocessOnly = args.has('--reprocess-only');
  const skipHeadCheck = args.has('--skip-head-check') || reprocessOnly;
  const now = new Date();

  console.log(
    reprocessOnly
      ? 'Door Waar Bot v5 — Mode --reprocess-only (hygiène universelle, dédoublonnage & re-scoring local)...\n'
      : 'Door Waar Bot v5 — Collecte universelle tous métiers Sénégal + Remote (100% liens directs)...\n'
  );

  let existingJobs = [];
  let previousSources = [];
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    previousSources = Array.isArray(parsed?.meta?.sources) ? parsed.meta.sources : [];
    existingJobs = (Array.isArray(parsed.jobs) ? parsed.jobs : [])
      .filter((j) => isDirectOfferUrl(j.url) && isValidJobOffer(j.title, j.description))
      .map((j) => normalizeAndCleanJob(j, now));
  } catch {
    existingJobs = [];
  }

  const fetched = [];
  const sourceStatus = [];

  if (!reprocessOnly) {
    const tasks = [
      { name: 'Senjob', tier: 1, fn: fetchSenjobPriority },
      { name: 'Expat-Dakar', tier: 1, fn: fetchExpatDakarPriority },
      { name: 'EmploiSénégal', tier: 1, fn: fetchEmploiSenegalPriority },
      { name: 'CoinAfrique', tier: 1, fn: fetchCoinAfriquePriority },
      { name: 'Concoursn', tier: 2, fn: () => fetchWordPressSource({ name: 'Concoursn', baseUrl: 'https://www.concoursn.com' }) },
      { name: 'EmploiDakar', tier: 2, fn: () => fetchWordPressSource({ name: 'EmploiDakar', baseUrl: 'https://www.emploidakar.com' }) },
      { name: 'OpportunitesAuSenegal', tier: 2, fn: () => fetchWordPressSource({ name: 'OpportunitesAuSenegal', baseUrl: 'https://opportunitesausenegal.sn' }) },
      { name: 'Remotive', tier: 2, fn: fetchRemotive },
      { name: 'Jobicy', tier: 2, fn: fetchJobicy },
      { name: 'Arbeitnow', tier: 2, fn: fetchArbeitnow }
    ];

    for (const task of tasks) {
      const label = task.tier === 1 ? `[PRIORITÉ 1] ${task.name}` : `[Niveau 2] ${task.name}`;
      try {
        const items = (await task.fn()).map((j) => normalizeAndCleanJob(j, now));
        fetched.push(...items);
        sourceStatus.push({ name: task.name, tier: task.tier, status: 'ok', count: items.length });
        console.log(`  OK   ${label} : ${items.length} offre(s) directe(s) extraite(s)`);
      } catch (err) {
        sourceStatus.push({ name: task.name, tier: task.tier, status: 'fallback', count: 0, note: err.message });
        console.log(`  WARN ${label} : ${err.message}`);
      }
    }
  }

  const combined = [...fetched, ...existingJobs];
  const { kept: freshJobs, purgedExpiredCount, purgedOldCount } = purgeStaleJobs(combined, now);
  const deduped = deduplicateJobs(freshJobs);
  const deduplicatedCount = Math.max(0, freshJobs.length - deduped.length);

  let verifiedJobs = deduped;
  let purgedDeadCount = 0;
  if (!skipHeadCheck && deduped.length > 0) {
    const headRes = await verifyJobLinks(deduped, { concurrency: 5, timeoutMs: 6000 });
    verifiedJobs = headRes.kept;
    purgedDeadCount = headRes.purgedDeadCount;
    if (purgedDeadCount > 0) {
      console.log(`  CLEAN Liens morts supprimés (404/410) : ${purgedDeadCount}`);
    }
  }

  let hfCount = 0;
  const processed = [];
  for (const job of verifiedJobs) {
    const analysis = scoreJobForProfile(job, DEFAULT_USER_PROFILE, now);
    const detectedDomains = Array.isArray(analysis.domains) && analysis.domains.length > 0
      ? analysis.domains
      : detectDomains(job.title, job.description);
    const finalDomains = Array.isArray(detectedDomains) && detectedDomains.length > 0
      ? detectedDomains
      : [FALLBACK_DOMAIN_ID];

    let aiSummary = buildSmartSummary(job, { ...analysis, domains: finalDomains });

    if (!reprocessOnly && process.env.HF_TOKEN && hfCount < 8 && analysis.score >= 70) {
      const hfRes = await enrichWithHuggingFace(job);
      if (hfRes) {
        aiSummary = hfRes;
        hfCount += 1;
      }
    }

    processed.push({
      ...job,
      domains: finalDomains,
      skills: analysis.skills,
      educationLevel: analysis.education.level,
      educationLabel: analysis.education.label,
      certificationsAccepted: analysis.education.certificationsAccepted,
      aiSummary,
      defaultScore: analysis.score
    });
  }

  processed.sort((a, b) => (b.defaultScore || 0) - (a.defaultScore || 0));
  const finalJobs = processed.slice(0, MAX_DATASET_JOBS);

  const finalCountsBySource = new Map();
  for (const job of finalJobs) {
    const s = job.source || 'Direct';
    finalCountsBySource.set(s, (finalCountsBySource.get(s) || 0) + 1);
  }

  const tier1Names = new Set(['Senjob', 'Expat-Dakar', 'EmploiSénégal', 'CoinAfrique']);
  const mergedSources = Array.from(finalCountsBySource.entries())
    .map(([name, count]) => {
      const liveEntry = sourceStatus.find((st) => st.name === name);
      const prevEntry = previousSources.find((st) => st.name === name);
      return {
        name,
        tier: liveEntry?.tier || prevEntry?.tier || (tier1Names.has(name) ? 1 : 2),
        status: liveEntry?.status || (reprocessOnly ? (prevEntry?.status || 'cached') : 'cached'),
        count,
        liveCount: reprocessOnly ? (prevEntry?.liveCount || 0) : (liveEntry?.count || 0)
      };
    })
    .sort((a, b) => (a.tier - b.tier) || (b.count - a.count));

  const payload = {
    meta: {
      platform: 'Door Waar',
      scraperVersion: '5.0',
      updatedAt: now.toISOString(),
      totalJobs: finalJobs.length,
      liveFetchedCount: fetched.length,
      reprocessedOnly: reprocessOnly,
      allDirectLinks: true,
      hygiene: {
        deduplicatedCount,
        purgedExpiredCount,
        purgedOldCount,
        purgedDeadCount
      },
      prioritySites: [
        'https://senjob.com/',
        'https://www.expat-dakar.com/emploi',
        'https://www.emploisenegal.com/',
        'https://sn.coinafrique.com/categorie/offres-demploi'
      ],
      sources: mergedSources
    },
    jobs: finalJobs
  };

  await fs.mkdir(path.dirname(DATA_PATH), { recursive: true });
  await fs.writeFile(DATA_PATH, JSON.stringify(payload, null, 2), 'utf8');
  await fs.writeFile(STATS_PATH, JSON.stringify(payload.meta, null, 2), 'utf8');

  console.log(
    `\nTerminé : ${payload.jobs.length} offres 100% liens directs enregistrées dans data/jobs.json`
    + ` (${fetched.length} en direct, ${deduplicatedCount} doublon(s) fusionné(s),`
    + ` ${purgedExpiredCount + purgedOldCount + purgedDeadCount} offre(s) obsolète(s)/morte(s) purgée(s)).`
  );
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  run().catch((err) => {
    console.error('Erreur fatale du bot Door Waar :', err);
    process.exit(1);
  });
}
