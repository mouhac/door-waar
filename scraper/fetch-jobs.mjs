#!/usr/bin/env node
/**
 * Door Waar — Bot d'agrégation multi-sources v3 (Deep-links 100% directs + Texte structuré)
 *
 * RÈGLE ABSOLUE : Chaque offre retenue DOIT pointer vers la page exacte de l'offre
 * (validée par isDirectOfferUrl), jamais vers la page d'accueil d'un portail.
 *
 * ORDRE DE PRIORITÉ DE COLLECTE :
 *  === NIVEAU 1 : 4 SITES PRIORITAIRES SÉNÉGAL ===
 *  1. Senjob (https://senjob.com/) — Informatique, Marketing, Éducation, Gestion, Admin
 *  2. Expat-Dakar (https://www.expat-dakar.com/emploi) — Informatique, Marketing, Général
 *  3. EmploiSénégal (https://www.emploisenegal.com/)
 *  4. CoinAfrique Sénégal (https://sn.coinafrique.com/categorie/offres-demploi)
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
  detectDomains
} from '../js/scoring.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT_DIR, 'data', 'jobs.json');
const STATS_PATH = path.join(ROOT_DIR, 'data', 'stats.json');

const HEADERS_HTML = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8'
};
const HEADERS_JSON = {
  'User-Agent': 'DoorWaarJobBot/3.0 (+https://github.com/mouhac/door-waar; job-aggregator-senegal)',
  Accept: 'application/json'
};
const TIMEOUT_MS = 14000;

const RELEVANT_KEYWORDS = [
  'community', 'social media', 'digital', 'marketing', 'communication',
  'wordpress', 'webmaster', 'web', 'web designer', 'développeur', 'developpeur', 'developer',
  'application', 'mobile', 'flutter', 'react', 'javascript', 'python', 'php',
  'ia', 'ai', 'intelligence artificielle', 'automatisation', 'automation',
  'n8n', 'make', 'zapier', 'data', 'données', 'donnees', 'power bi', 'excel', 'bi', 'reporting',
  'montage', 'vidéo', 'video', 'motion', 'after effects', 'graphiste', 'infographiste',
  'design', 'designer', 'contenu', 'polyvalent', 'informatique', 'e-commerce', 'seo', 'ads',
  'saisie', 'assistant', 'support', 'commercial', 'téléconseiller', 'teleconseiller', 'technique',
  'formation', 'école', 'ecole', 'gestionnaire', 'analyste'
];

function decodeEntities(str = '') {
  return String(str)
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&#39;|&apos;|&#8217;|&#8216;|&rsquo;/gi, "'")
    .replace(/&#8211;|&#8212;|&ndash;|&mdash;/gi, '-')
    .replace(/&eacute;/gi, 'é')
    .replace(/&egrave;/gi, 'è')
    .replace(/&ecirc;/gi, 'ê')
    .replace(/&agrave;/gi, 'à')
    .replace(/&Agrave;/g, 'À')
    .replace(/&ccedil;/gi, 'ç')
    .replace(/&ocirc;/gi, 'ô')
    .replace(/&ucirc;/gi, 'û')
    .replace(/&icirc;/gi, 'î')
    .replace(/&laquo;|&raquo;/gi, '"')
    .replace(/location_on|favorite_border/gi, '');
}

function stripHtmlSingleLine(html = '') {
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
function htmlToStructuredText(html = '') {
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

const EXCLUDED_TITLE_PATTERNS = [
  /\b(chauffeur|conducteur|coursier|livreur|cuisinier|cuisiniere|femme de menage|menagere|gardien|vigile|macon|soudeur|plombier|electricien batiment|nounou|baby[- ]sitter|atelier de couture|grand recapitulatif|les candidatures sont ouvertes|productrice arraw)\b/i
];

function isRelevantJob(title = '', desc = '') {
  const normTitle = normalizeText(title);
  if (EXCLUDED_TITLE_PATTERNS.some((rx) => rx.test(normTitle))) return false;
  // Une offre est retenue si elle appartient clairement à au moins un de nos 7 domaines cibles
  const domains = detectDomains(title, desc);
  return domains.length > 0;
}

function extractEmail(text = '') {
  const m = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (!m) return null;
  if (/example\.com|senjob\.com|expat-dakar\.com|coinafrique\.com|sentry|wixpress/i.test(m[0])) return null;
  return m[0];
}

function extractPhone(text = '') {
  const m = text.match(/(?:\+221|00221)?\s*(?:7[05678]\s*\d{3}\s*\d{2}\s*\d{2})/);
  return m ? m[0].trim() : null;
}

function extractDeadline(text = '') {
  const m = text.match(/(?:date limite|avant le|jusqu'au|clôture|deadline)\s*:?\s*([^\n.,;@]{4,32}?)(?:\s+(?:à|au|sur|par|via|pour)\b|[.,;\n]|$)/i);
  return m ? m[1].trim() : null;
}

function extractCompanyFromText(title = '', desc = '') {
  const combined = `${title}. ${desc}`;
  const m = combined.match(/\b([A-Z][A-Z0-9&.\- ]{1,30})\s+recrute\b/);
  if (m && m[1].trim().length >= 2) return m[1].trim();
  const m2 = title.match(/^([A-Z0-9][A-Za-z0-9 &.\-']{2,32})\s+recrute\b/i);
  if (m2) return m2[1].trim();
  return null;
}

function inferContract(text = '') {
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

/* ============================================================================
   NIVEAU 1 : LES 4 SITES PRIORITAIRES SÉNÉGAL
   ============================================================================ */

async function fetchSenjobPriority() {
  const pages = [
    'https://senjob.com/offres-d-emploi.php?Category=8',  // Informatique, Télécoms
    'https://senjob.com/offres-d-emploi.php?Category=3',  // Marketing, Communication
    'https://senjob.com/offres-d-emploi.php?Category=25', // Éducation, Enseignement
    'https://senjob.com/offres-d-emploi.php?Category=15', // Administration, Services généraux
    'https://senjob.com/offres-d-emploi.php?Category=2',  // Finances, Gestion (Excel/Power BI)
    'https://senjob.com/offres-d-emploi.php'
  ];

  const candidates = new Map();
  for (const pageUrl of pages) {
    try {
      const html = await safeFetchHtml(pageUrl);
      const regex = /<a[^>]+href=["'](https?:\/\/senjob\.com\/jobseekers\/[^"']*_e_\d+\.html)["'][^>]*>([\s\S]*?)<\/a>/gi;
      let m;
      while ((m = regex.exec(html)) !== null) {
        const href = m[1];
        const title = stripHtmlSingleLine(m[2]);
        if (!title || title.length < 6 || candidates.has(href)) continue;
        if (!isRelevantJob(title, '')) continue;
        candidates.set(href, title);
      }
    } catch {
      // Poursuivre
    }
  }

  const results = [];
  for (const [href, title] of Array.from(candidates.entries()).slice(0, 18)) {
    if (!isDirectOfferUrl(href)) continue;
    let description = `${title} — Offre publiée sur Senjob (Dakar, Sénégal).`;
    let company = extractCompanyFromText(title, '') || 'Entreprise via Senjob';
    let email = null;
    let phone = null;
    let deadline = null;

    try {
      const detailHtml = await safeFetchHtml(href);
      const metaDesc = (detailHtml.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) || [])[1] || '';
      const bodyMatch =
        detailHtml.match(/<div[^>]+class=["'][^"']*(?:description|job-desc|detail|content-job|annonce)[^"']*["'][^>]*>([\s\S]{80,4000}?)<\/div>/i)
        || detailHtml.match(/<td[^>]+class=["'][^"']*text[^"']*["'][^>]*>([\s\S]{80,4000}?)<\/td>/i);

      const structured = htmlToStructuredText(bodyMatch ? bodyMatch[1] : metaDesc);
      if (structured.length >= 45) {
        description = structured.slice(0, 1800);
      }
      const companyMatch = detailHtml.match(/(?:Entreprise|Société|Recruteur)\s*:?\s*<\/[^>]+>\s*<[^>]+>([^<]{2,60})</i);
      company = extractCompanyFromText(title, description)
        || (companyMatch ? stripHtmlSingleLine(companyMatch[1]) : company);
      email = extractEmail(description);
      phone = extractPhone(description);
      deadline = extractDeadline(description);
    } catch {
      // Conserver le résumé de base
    }

    const isRemote = /télétravail|teletravail|remote|à distance/i.test(`${title} ${description}`);
    const idMatch = href.match(/_e_(\d+)\.html/);

    results.push({
      id: `senjob-live-${idMatch ? idMatch[1] : results.length}`,
      title,
      company,
      location: isRemote ? 'Dakar / Télétravail' : 'Dakar, Sénégal',
      region: 'senegal',
      workMode: isRemote ? 'remote' : /hybride/i.test(description) ? 'hybrid' : 'onsite',
      contractType: inferContract(`${title} ${description}`),
      source: 'Senjob',
      sourceCategory: 'priority-senegal',
      publishedAt: new Date().toISOString().slice(0, 10),
      deadline,
      url: sanitizeUrl(href),
      applyEmail: email,
      applyPhone: phone,
      description
    });
  }

  return results;
}

async function fetchExpatDakarPriority() {
  const pages = [
    'https://www.expat-dakar.com/emploi-informatique',
    'https://www.expat-dakar.com/emploi-marketing-communication',
    'https://www.expat-dakar.com/emploi-vente-commercial',
    'https://www.expat-dakar.com/emploi'
  ];

  const candidates = new Map();
  for (const pageUrl of pages) {
    try {
      const html = await safeFetchHtml(pageUrl);
      const regex = /<a[^>]+href=["'](https:\/\/www\.expat-dakar\.com\/annonce\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
      let m;
      while ((m = regex.exec(html)) !== null) {
        const href = m[1];
        const title = stripHtmlSingleLine(m[2]);
        if (!title || title.length < 6 || /^offre d'emploi$/i.test(title) || candidates.has(href)) continue;
        const hint = pageUrl.includes('informatique') ? 'informatique web' : pageUrl.includes('marketing') ? 'marketing communication' : '';
        if (!isRelevantJob(title, hint)) continue;
        candidates.set(href, title);
      }
    } catch {
      // Poursuivre
    }
  }

  const results = [];
  for (const [href, title] of Array.from(candidates.entries()).slice(0, 16)) {
    if (!isDirectOfferUrl(href)) continue;
    let description = `${title} — Offre publiée sur Expat-Dakar.`;
    let company = extractCompanyFromText(title, '') || 'Entreprise locale (Expat-Dakar)';
    let location = 'Dakar, Sénégal';
    let email = null;
    let phone = null;
    let deadline = null;

    try {
      const detailHtml = await safeFetchHtml(href);
      const bodyMatch = detailHtml.match(/class="listing-item__description"[^>]*>([\s\S]*?)<\/div>/i);
      const metaDesc = (detailHtml.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i) || [])[1] || '';
      const locMatch = detailHtml.match(/class="listing-item__address-location"[^>]*>([\s\S]*?)<\/span>/i);

      const structured = htmlToStructuredText(bodyMatch ? bodyMatch[1] : metaDesc);
      if (structured.length >= 35) {
        description = structured.slice(0, 1800);
      }
      if (locMatch) {
        const loc = stripHtmlSingleLine(locMatch[1]);
        if (loc.length >= 3) location = `${loc}, Sénégal`;
      }
      const authorMatch = metaDesc.match(/publiée par\s+([^.!]+)/i);
      company = extractCompanyFromText(title, description)
        || (authorMatch ? stripHtmlSingleLine(authorMatch[1]) : company);
      email = extractEmail(description);
      phone = extractPhone(description);
      deadline = extractDeadline(description);
    } catch {
      // Conserver le résumé de base
    }

    const isRemote = /télétravail|teletravail|remote|à distance/i.test(`${title} ${description}`);
    const idMatch = href.match(/-(\d+)$/);

    results.push({
      id: `expatdakar-live-${idMatch ? idMatch[1] : results.length}`,
      title,
      company,
      location,
      region: 'senegal',
      workMode: isRemote ? 'remote' : /hybride/i.test(description) ? 'hybrid' : 'onsite',
      contractType: inferContract(`${title} ${description}`),
      source: 'Expat-Dakar',
      sourceCategory: 'priority-senegal',
      publishedAt: new Date().toISOString().slice(0, 10),
      deadline,
      url: sanitizeUrl(href),
      applyEmail: email,
      applyPhone: phone,
      description
    });
  }

  return results;
}

async function fetchEmploiSenegalPriority() {
  const html = await safeFetchHtml('https://www.emploisenegal.com/recherche-jobs-senegal');
  if (/cf-challenge|just a moment|attention required/i.test(html)) {
    throw new Error('Protection Cloudflare active — consultation directe via Radar Door Waar');
  }

  const results = [];
  const seen = new Set();
  const regex = /<a[^>]+href=["'](\/offre-emploi-senegal\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = regex.exec(html)) !== null && results.length < 12) {
    const fullUrl = `https://www.emploisenegal.com${m[1]}`;
    const title = stripHtmlSingleLine(m[2]);
    if (!title || title.length < 8 || seen.has(fullUrl) || !isDirectOfferUrl(fullUrl)) continue;
    if (!isRelevantJob(title, '')) continue;
    seen.add(fullUrl);
    results.push({
      id: `emploisenegal-live-${results.length}-${Date.now().toString(36)}`,
      title,
      company: extractCompanyFromText(title, '') || 'Recruteur EmploiSénégal',
      location: 'Dakar, Sénégal',
      region: 'senegal',
      workMode: /remote|télétravail/i.test(title) ? 'remote' : 'onsite',
      contractType: inferContract(title),
      source: 'EmploiSénégal',
      sourceCategory: 'priority-senegal',
      publishedAt: new Date().toISOString().slice(0, 10),
      url: sanitizeUrl(fullUrl),
      description: `Offre publiée sur EmploiSénégal : ${title}.`
    });
  }
  return results;
}

async function fetchCoinAfriquePriority() {
  const html = await safeFetchHtml('https://sn.coinafrique.com/categorie/offres-demploi');
  const cards = html.split(/class="col s6 m4 l3"/i).slice(1);
  const candidates = [];
  const seen = new Set();

  for (const card of cards) {
    const hrefMatch = card.match(/href="(\/annonce\/offres-demploi\/[^"]+)"/i);
    const titleMatch = card.match(/class="ad__card-description"[^>]*>([\s\S]*?)<\/a>/i)
      || card.match(/title="([^"]+)"/i);
    const locMatch = card.match(/class="ad__card-location"[^>]*>([\s\S]*?)<\/p>/i);

    if (!hrefMatch || !titleMatch) continue;
    const fullUrl = `https://sn.coinafrique.com${hrefMatch[1]}`;
    const title = stripHtmlSingleLine(titleMatch[1]);
    if (!title || title.length < 6 || seen.has(fullUrl) || !isDirectOfferUrl(fullUrl)) continue;
    if (!isRelevantJob(title, '')) continue;

    seen.add(fullUrl);
    candidates.push({
      url: fullUrl,
      title,
      location: locMatch ? stripHtmlSingleLine(locMatch[1]) : 'Dakar, Sénégal'
    });
    if (candidates.length >= 14) break;
  }

  const results = [];
  for (const c of candidates) {
    let description = `${c.title} — Annonce publiée sur CoinAfrique Sénégal (${c.location}).`;
    let company = extractCompanyFromText(c.title, '') || 'Annonceur CoinAfrique';
    let email = null;
    let phone = null;
    let deadline = null;

    try {
      const detailHtml = await safeFetchHtml(c.url);
      const descMatch = detailHtml.match(/class="ad__info__box ad__info__box-descriptions"[^>]*>([\s\S]*?)<\/div>/i)
        || detailHtml.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i);
      const structured = htmlToStructuredText(descMatch ? descMatch[1] : '').replace(/^Détails du produit\s*/i, '').trim();
      if (structured.length >= 35) {
        description = structured.slice(0, 1800);
      }
      company = extractCompanyFromText(c.title, description) || company;
      email = extractEmail(description);
      phone = extractPhone(description);
      deadline = extractDeadline(description);
    } catch {
      // Conserver le résumé de base
    }

    const idMatch = c.url.match(/-(\d+)$/);
    results.push({
      id: `coinafrique-live-${idMatch ? idMatch[1] : results.length}`,
      title: c.title,
      company,
      location: c.location || 'Dakar, Sénégal',
      region: 'senegal',
      workMode: /télétravail|teletravail|remote|à distance/i.test(`${c.title} ${description}`) ? 'remote' : 'onsite',
      contractType: inferContract(`${c.title} ${description}`),
      source: 'CoinAfrique',
      sourceCategory: 'priority-senegal',
      publishedAt: new Date().toISOString().slice(0, 10),
      deadline,
      url: sanitizeUrl(c.url),
      applyEmail: email,
      applyPhone: phone,
      description
    });
  }

  return results;
}

/* ============================================================================
   NIVEAU 2 : PORTAILS COMPLÉMENTAIRES SÉNÉGAL & REMOTE INTERNATIONAL
   ============================================================================ */

async function fetchWordPressSource({ name, baseUrl, region = 'senegal', defaultLocation = 'Dakar, Sénégal' }) {
  const endpoint = `${baseUrl.replace(/\/$/, '')}/wp-json/wp/v2/posts?per_page=35`;
  const posts = await safeFetchJson(endpoint);
  if (!Array.isArray(posts)) return [];

  const results = [];
  for (const post of posts) {
    if (!isDirectOfferUrl(post.link)) continue;
    const title = stripHtmlSingleLine(post?.title?.rendered || '');
    const structured = htmlToStructuredText(post?.content?.rendered || post?.excerpt?.rendered || '').slice(0, 1800);
    if (!title || !isRelevantJob(title, structured)) continue;

    const isRemote = /télétravail|teletravail|remote|à distance/i.test(structured);

    results.push({
      id: `wp-${normalizeText(name).replace(/\s+/g, '-')}-${post.id}`,
      title,
      company: extractCompanyFromText(title, structured) || `Recruteur via ${name}`,
      location: isRemote ? `${defaultLocation} / Télétravail` : defaultLocation,
      region,
      workMode: isRemote ? 'remote' : 'onsite',
      contractType: inferContract(structured),
      source: name,
      sourceCategory: 'local-senegal',
      publishedAt: (post.date || new Date().toISOString()).slice(0, 10),
      deadline: extractDeadline(structured),
      url: sanitizeUrl(post.link),
      applyEmail: extractEmail(structured),
      applyPhone: extractPhone(structured),
      description: structured
    });
  }
  return results;
}

async function fetchRemotive() {
  const data = await safeFetchJson('https://remotive.com/api/remote-jobs?limit=25');
  const jobs = Array.isArray(data?.jobs) ? data.jobs : [];
  return jobs
    .filter((j) => isDirectOfferUrl(j.url) && isRelevantJob(j.title, `${j.category} ${(j.tags || []).join(' ')}`))
    .slice(0, 8)
    .map((j) => ({
      id: `remotive-${j.id}`,
      title: j.title,
      company: j.company_name || 'Entreprise Internationale',
      location: j.candidate_required_location || 'Worldwide Remote',
      region: 'international',
      workMode: 'remote',
      contractType: j.job_type === 'freelance' ? 'Freelance / Remote' : 'CDI / Remote International',
      source: 'Remotive',
      sourceCategory: 'remote-international',
      publishedAt: (j.publication_date || new Date().toISOString()).slice(0, 10),
      url: sanitizeUrl(j.url),
      description: htmlToStructuredText(j.description || '').slice(0, 1500)
    }));
}

async function fetchJobicy() {
  const data = await safeFetchJson('https://jobicy.com/api/v2/remote-jobs?count=20');
  const jobs = Array.isArray(data?.jobs) ? data.jobs : [];
  return jobs
    .filter((j) => isDirectOfferUrl(j.url) && isRelevantJob(j.jobTitle, `${j.jobIndustry?.join(' ') || ''} ${j.jobExcerpt || ''}`))
    .slice(0, 8)
    .map((j) => ({
      id: `jobicy-${j.id}`,
      title: stripHtmlSingleLine(j.jobTitle),
      company: stripHtmlSingleLine(j.companyName || 'Entreprise Remote'),
      location: j.jobGeo || 'Remote Worldwide',
      region: 'international',
      workMode: 'remote',
      contractType: Array.isArray(j.jobType) ? j.jobType.join(' / ') : 'Remote',
      source: 'Jobicy',
      sourceCategory: 'remote-international',
      publishedAt: (j.pubDate || new Date().toISOString()).slice(0, 10),
      url: sanitizeUrl(j.url),
      description: htmlToStructuredText(j.jobDescription || j.jobExcerpt || '').slice(0, 1500)
    }));
}

async function fetchArbeitnow() {
  const data = await safeFetchJson('https://www.arbeitnow.com/api/job-board-api');
  const jobs = Array.isArray(data?.data) ? data.data : [];
  return jobs
    .filter((j) => j.remote && isDirectOfferUrl(j.url) && isRelevantJob(j.title, (j.tags || []).join(' ')))
    .slice(0, 6)
    .map((j) => ({
      id: `arbeitnow-${j.slug}`,
      title: stripHtmlSingleLine(j.title),
      company: stripHtmlSingleLine(j.company_name || 'Entreprise Remote'),
      location: `${j.location || 'Europe'} (Remote)`,
      region: 'international',
      workMode: 'remote',
      contractType: (j.job_types || []).join(' / ') || 'Remote',
      source: 'Arbeitnow',
      sourceCategory: 'remote-international',
      publishedAt: j.created_at
        ? new Date(j.created_at * 1000).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10),
      url: sanitizeUrl(j.url),
      description: htmlToStructuredText(j.description || '').slice(0, 1500)
    }));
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

function deduplicateJobs(jobs) {
  const byUrl = new Map();
  for (const job of jobs) {
    if (!isDirectOfferUrl(job.url)) continue;
    const key = job.url.toLowerCase();
    const existing = byUrl.get(key);
    if (!existing || (job.description || '').length > (existing.description || '').length) {
      byUrl.set(key, job);
    }
  }
  // Dédoublonnage secondaire par titre normalisé + source (ex: reposts Senjob)
  const byTitleSource = new Map();
  for (const job of byUrl.values()) {
    const key = `${normalizeText(job.source)}|${normalizeText(job.title)}`;
    const existing = byTitleSource.get(key);
    if (!existing || (job.description || '').length > (existing.description || '').length) {
      byTitleSource.set(key, job);
    }
  }
  return Array.from(byTitleSource.values());
}

async function run() {
  console.log('Door Waar Bot v3 — Collecte prioritaire 100% liens directs...\n');

  let existingJobs = [];
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    // Ne garder du cache QUE les offres pertinentes disposant d'un vrai lien direct (deep-link)
    existingJobs = (Array.isArray(parsed.jobs) ? parsed.jobs : []).filter(
      (j) => isDirectOfferUrl(j.url) && isRelevantJob(j.title, j.description)
    );
  } catch {
    existingJobs = [];
  }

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

  const fetched = [];
  const sourceStatus = [];

  for (const task of tasks) {
    const label = task.tier === 1 ? `[PRIORITÉ 1] ${task.name}` : `[Niveau 2] ${task.name}`;
    try {
      const items = await task.fn();
      fetched.push(...items);
      sourceStatus.push({ name: task.name, tier: task.tier, status: 'ok', count: items.length });
      console.log(`  OK   ${label} : ${items.length} offre(s) directe(s) extraite(s)`);
    } catch (err) {
      sourceStatus.push({ name: task.name, tier: task.tier, status: 'fallback', count: 0, note: err.message });
      console.log(`  WARN ${label} : ${err.message}`);
    }
  }

  const merged = deduplicateJobs([...fetched, ...existingJobs]);

  let hfCount = 0;
  const processed = [];
  for (const job of merged) {
    const analysis = scoreJobForProfile(job, DEFAULT_USER_PROFILE);
    let aiSummary = buildSmartSummary(job, analysis);

    if (process.env.HF_TOKEN && hfCount < 8 && analysis.score >= 70) {
      const hfRes = await enrichWithHuggingFace(job);
      if (hfRes) {
        aiSummary = hfRes;
        hfCount += 1;
      }
    }

    processed.push({
      ...job,
      domains: analysis.domains,
      skills: analysis.skills,
      educationLevel: analysis.education.level,
      educationLabel: analysis.education.label,
      certificationsAccepted: analysis.education.certificationsAccepted,
      aiSummary,
      defaultScore: analysis.score
    });
  }

  processed.sort((a, b) => (b.defaultScore || 0) - (a.defaultScore || 0));

  const finalCountsBySource = new Map();
  for (const job of processed) {
    const s = job.source || 'Direct';
    finalCountsBySource.set(s, (finalCountsBySource.get(s) || 0) + 1);
  }
  const mergedSources = Array.from(finalCountsBySource.entries())
    .map(([name, count]) => {
      const liveEntry = sourceStatus.find((st) => st.name === name);
      return {
        name,
        tier: liveEntry?.tier || 2,
        status: liveEntry?.status || 'cached',
        count,
        liveCount: liveEntry?.count || 0
      };
    })
    .sort((a, b) => (a.tier - b.tier) || (b.count - a.count));

  const payload = {
    meta: {
      platform: 'Door Waar',
      updatedAt: new Date().toISOString(),
      totalJobs: processed.length,
      liveFetchedCount: fetched.length,
      allDirectLinks: true,
      prioritySites: [
        'https://senjob.com/',
        'https://www.expat-dakar.com/emploi',
        'https://www.emploisenegal.com/',
        'https://sn.coinafrique.com/categorie/offres-demploi'
      ],
      sources: mergedSources
    },
    jobs: processed.slice(0, 250)
  };

  await fs.mkdir(path.dirname(DATA_PATH), { recursive: true });
  await fs.writeFile(DATA_PATH, JSON.stringify(payload, null, 2), 'utf8');
  await fs.writeFile(STATS_PATH, JSON.stringify(payload.meta, null, 2), 'utf8');

  console.log(`\nTerminé : ${payload.jobs.length} offres 100% liens directs enregistrées dans data/jobs.json (${fetched.length} extraites en direct).`);
}

run().catch((err) => {
  console.error('Erreur fatale du bot Door Waar :', err);
  process.exit(1);
});
