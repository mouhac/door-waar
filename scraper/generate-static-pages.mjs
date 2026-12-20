/**
 * Door Waar — Générateur statique de permaliens SEO (/offres/<slug>/index.html),
 * Sitemap XML (sitemap.xml) et flux RSS 2.0 (feed.xml).
 *
 * Zéro dépendance externe (Node.js >= 20 built-ins uniquement).
 * 100% CSP-compliant : zéro script inline, zéro attribut onclick/onerror.
 * Exécution : node scraper/generate-static-pages.mjs
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildStaticOfferSlug } from '../js/link-preview.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const DEFAULT_SITE_URL = (process.env.DOORWAAR_SITE_URL || 'https://mouhac.github.io/door-waar').replace(/\/+$/, '');
const MAX_FEED_ITEMS = 50;
const WRITE_CONCURRENCY = 24;

function escapeHtml(value = '') {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(value = '') {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function safeJsonLd(obj) {
  return JSON.stringify(obj, null, 2).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

function sanitizeHttpUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return '';
  } catch {
    return '';
  }
}

function sanitizeHttpsUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' ? parsed.href : '';
  } catch {
    return '';
  }
}

function toIsoDate(value, fallbackIso) {
  if (!value) return fallbackIso.slice(0, 10);
  const str = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return fallbackIso.slice(0, 10);
}

function toRfc822Date(value, fallbackDate) {
  const parsed = value ? new Date(value) : fallbackDate;
  if (Number.isNaN(parsed.getTime())) return fallbackDate.toUTCString();
  return parsed.toUTCString();
}

function buildDescriptionExcerpt(job, maxLen = 220) {
  const base = String(job.aiSummary || job.description || `${job.title} chez ${job.company || 'Recruteur'} (${job.location || 'Sénégal'})`)
    .replace(/\s+/g, ' ')
    .trim();
  if (base.length <= maxLen) return base;
  const sliced = base.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const cleanCut = (lastSpace > Math.floor(maxLen * 0.6) ? sliced.slice(0, lastSpace) : sliced)
    .replace(/[\s,;:\-–—]+$/u, '')
    .trim();
  return `${cleanCut}…`;
}

function mapEmploymentType(contractType = '') {
  const lower = String(contractType).toLowerCase();
  if (/stage|intern/i.test(lower)) return 'INTERN';
  if (/freelance|mission|consultant/i.test(lower)) return 'CONTRACTOR';
  if (/temps partiel|part[- ]?time/i.test(lower)) return 'PART_TIME';
  if (/\bcdi\b/i.test(lower)) return 'FULL_TIME';
  if (/\bcdd\b|temporaire|temp/i.test(lower)) return 'TEMPORARY';
  return 'FULL_TIME';
}

function buildJobPostingSchema(job, staticPageUrl, updatedAtIso) {
  const datePosted = toIsoDate(job.publishedAt, updatedAtIso);
  const rawValidThrough = job.deadlineIso || job.deadline;
  const validThrough = rawValidThrough && /^\d{4}-\d{2}-\d{2}/.test(String(rawValidThrough))
    ? toIsoDate(rawValidThrough, updatedAtIso)
    : undefined;

  const isRemote = job.workMode === 'remote';
  const locationText = String(job.location || 'Dakar, Sénégal').trim();
  const isSenegal = /s[eé]n[eé]gal|dakar|thi[eè]s|diamniadio|m[eé]dina|almadies|plateau|saint-louis|mbour|saly|touba|kaolack|ziguinchor|diourbel|rufisque|pikine|gu[eé]diawaye|louga|tambacounda|kolda/i.test(locationText)
    || job.region === 'senegal';

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: String(job.title || 'Offre d’emploi'),
    description: String(job.description || job.aiSummary || job.title || '').slice(0, 2500),
    datePosted,
    employmentType: mapEmploymentType(job.contractType),
    identifier: {
      '@type': 'PropertyValue',
      name: 'Door Waar',
      value: String(job.id || '')
    },
    hiringOrganization: {
      '@type': 'Organization',
      name: String(job.company || 'Recruteur')
    },
    url: staticPageUrl,
    directApply: Boolean(sanitizeHttpUrl(job.url))
  };

  if (validThrough) {
    schema.validThrough = validThrough;
  }

  if (isRemote) {
    schema.jobLocationType = 'TELECOMMUTE';
    schema.applicantLocationRequirements = {
      '@type': 'Country',
      name: isSenegal ? 'SN' : 'Worldwide'
    };
  } else {
    schema.jobLocation = {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: locationText,
        addressCountry: isSenegal ? 'SN' : undefined
      }
    };
  }

  return schema;
}

function renderStaticOfferHtml(job, slug, siteUrl, updatedAtIso) {
  const encodedId = encodeURIComponent(String(job.id || ''));
  const redirectTarget = `../../?offre=${encodedId}`;
  const staticPageUrl = `${siteUrl}/offres/${slug}/`;
  const title = String(job.title || 'Offre d’emploi');
  const company = String(job.company || 'Recruteur');
  const location = String(job.location || 'Sénégal / Remote');
  const source = String(job.source || 'Door Waar');
  const contractType = String(job.contractType || 'CDI / CDD');
  const excerpt = buildDescriptionExcerpt(job, 220);
  const fullOgTitle = `${title} — ${company} | Door Waar`;
  const ogImage = sanitizeHttpsUrl(job.ogImage) || `${siteUrl}/assets/og-image.jpg`;
  const sourceUrl = sanitizeHttpUrl(job.url);
  const skills = Array.isArray(job.skills) ? job.skills.slice(0, 6) : [];
  const jsonLd = safeJsonLd(buildJobPostingSchema(job, staticPageUrl, updatedAtIso));

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta
    http-equiv="Content-Security-Policy"
    content="default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; script-src 'self';"
  />
  <meta name="doorwaar:target" content="${escapeHtml(redirectTarget)}" />
  <meta http-equiv="refresh" content="0; url=${escapeHtml(redirectTarget)}" />
  <title>${escapeHtml(fullOgTitle)}</title>
  <meta name="description" content="${escapeHtml(excerpt)}" />
  <link rel="canonical" href="${escapeHtml(staticPageUrl)}" />
  <link rel="icon" type="image/svg+xml" href="../../assets/favicon.svg" />

  <!-- Open Graph / WhatsApp / LinkedIn / Facebook -->
  <meta property="og:site_name" content="Door Waar" />
  <meta property="og:type" content="article" />
  <meta property="og:locale" content="fr_SN" />
  <meta property="og:title" content="${escapeHtml(fullOgTitle)}" />
  <meta property="og:description" content="${escapeHtml(excerpt)}" />
  <meta property="og:url" content="${escapeHtml(staticPageUrl)}" />
  <meta property="og:image" content="${escapeHtml(ogImage)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />

  <!-- Twitter / X -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(fullOgTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(excerpt)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImage)}" />

  <script type="application/ld+json">
${jsonLd}
  </script>
  <script src="../redirect.js" defer></script>

  <style>
    :root {
      color-scheme: light;
      --dark: #111827;
      --teal: #309689;
      --teal-hover: #267b70;
      --teal-soft: #ebf5f4;
      --teal-border: #cde5e2;
      --text: #4b5563;
      --muted: #6c757d;
      --bg: #ebf5f4;
      --border: #e6eaee;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px 16px;
      background: var(--bg);
      color: var(--text);
      font-family: 'Figtree', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      line-height: 1.6;
    }
    .offer-card {
      width: min(640px, 100%);
      background: #ffffff;
      border: 1px solid var(--teal-border);
      border-radius: 20px;
      padding: 28px;
      box-shadow: 0 18px 40px -18px rgba(17, 24, 39, 0.12);
    }
    .brand-row {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 18px;
      text-decoration: none;
    }
    .brand-row img {
      width: 34px;
      height: 34px;
      display: block;
    }
    .brand-word {
      font-size: 1.15rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: var(--dark);
    }
    .brand-word span {
      color: var(--teal);
    }
    .meta-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 0 0 12px;
    }
    .pill {
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--teal-hover);
      background: var(--teal-soft);
      border: 1px solid var(--teal-border);
      border-radius: 999px;
      padding: 4px 10px;
    }
    h1 {
      margin: 0 0 8px;
      font-size: 1.35rem;
      line-height: 1.3;
      color: var(--dark);
    }
    .company-line {
      margin: 0 0 14px;
      font-size: 0.92rem;
      color: var(--muted);
      font-weight: 600;
    }
    .excerpt {
      margin: 0 0 18px;
      font-size: 0.94rem;
      color: var(--text);
    }
    .skills {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 0 0 22px;
    }
    .skill {
      font-size: 0.76rem;
      font-weight: 600;
      background: var(--teal-soft);
      color: var(--teal-hover);
      border: 1px solid var(--teal-border);
      border-radius: 8px;
      padding: 4px 10px;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      padding-top: 16px;
      border-top: 1px solid var(--border);
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 10px 18px;
      border-radius: 8px;
      font-size: 0.9rem;
      font-weight: 600;
      text-decoration: none;
      border: 1px solid transparent;
    }
    .btn-primary {
      background: var(--teal);
      color: #ffffff;
    }
    .btn-primary:hover {
      background: var(--teal-hover);
    }
    .btn-outline {
      background: #ffffff;
      color: var(--dark);
      border-color: var(--teal-border);
    }
    .btn-outline:hover {
      background: var(--teal-soft);
      color: var(--teal-hover);
    }
    .redirect-note {
      margin: 14px 0 0;
      font-size: 0.8rem;
      color: var(--muted);
    }
  </style>
</head>
<body>
  <main class="offer-card">
    <a class="brand-row" href="../../">
      <img src="../../assets/door-waar-logo.svg" alt="Door Waar" width="34" height="34" />
      <strong class="brand-word">Door <span>Waar</span></strong>
    </a>

    <div class="meta-pills">
      <span class="pill">${escapeHtml(source)}</span>
      <span class="pill">${escapeHtml(contractType)}</span>
      <span class="pill">${escapeHtml(location)}</span>
    </div>

    <h1>${escapeHtml(title)}</h1>
    <p class="company-line">${escapeHtml(company)}</p>
    <p class="excerpt">${escapeHtml(excerpt)}</p>

    ${skills.length > 0 ? `<div class="skills">${skills.map((s) => `<span class="skill">${escapeHtml(s)}</span>`).join('')}</div>` : ''}

    <div class="actions">
      <a class="btn btn-primary" href="${escapeHtml(redirectTarget)}">Ouvrir la fiche complète sur Door Waar</a>
      ${sourceUrl ? `<a class="btn btn-outline" href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">Voir l’annonce source</a>` : ''}
    </div>

    <p class="redirect-note">Redirection automatique vers la fiche interactive Door Waar…</p>
  </main>
</body>
</html>
`;
}

function renderRedirectHelperJs() {
  return `/**
 * Door Waar — CSP-safe static offer redirect helper.
 * Reads <meta name="doorwaar:target"> and redirects smoothly without inline JS.
 */
(function () {
  var meta = document.querySelector('meta[name="doorwaar:target"]');
  var target = meta && meta.getAttribute('content');
  if (target && /^\\.\\.\\/\\.\\.\\/\\?offre=/.test(target)) {
    window.location.replace(target);
  }
})();
`;
}

function renderSitemapXml(entries, siteUrl, updatedAtIso) {
  const rootLastmod = toIsoDate(updatedAtIso, updatedAtIso);
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '  <url>',
    `    <loc>${escapeXml(`${siteUrl}/`)}</loc>`,
    `    <lastmod>${escapeXml(rootLastmod)}</lastmod>`,
    '    <changefreq>daily</changefreq>',
    '    <priority>1.0</priority>',
    '  </url>'
  ];

  for (const { job, slug } of entries) {
    const loc = `${siteUrl}/offres/${slug}/`;
    const lastmod = toIsoDate(job.publishedAt, updatedAtIso);
    lines.push(
      '  <url>',
      `    <loc>${escapeXml(loc)}</loc>`,
      `    <lastmod>${escapeXml(lastmod)}</lastmod>`,
      '    <changefreq>weekly</changefreq>',
      '    <priority>0.8</priority>',
      '  </url>'
    );
  }

  lines.push('</urlset>', '');
  return lines.join('\n');
}

function renderRssFeedXml(entries, siteUrl, updatedAtIso) {
  const nowDate = new Date(updatedAtIso || Date.now());
  const sorted = [...entries]
    .sort((a, b) => {
      const dateDiff = toIsoDate(b.job.publishedAt, updatedAtIso).localeCompare(toIsoDate(a.job.publishedAt, updatedAtIso));
      if (dateDiff !== 0) return dateDiff;
      return (Number(b.job.defaultScore) || 0) - (Number(a.job.defaultScore) || 0);
    })
    .slice(0, MAX_FEED_ITEMS);

  const itemsXml = sorted.map(({ job, slug }) => {
    const staticUrl = `${siteUrl}/offres/${slug}/`;
    const title = `${job.title || 'Offre d’emploi'} — ${job.company || 'Recruteur'} (${job.location || 'Sénégal'})`;
    const excerpt = buildDescriptionExcerpt(job, 340);
    const pubDate = toRfc822Date(job.publishedAt, nowDate);
    const categories = [
      job.source,
      ...(Array.isArray(job.domains) ? job.domains : [])
    ].filter(Boolean);

    return [
      '    <item>',
      `      <title>${escapeXml(title)}</title>`,
      `      <link>${escapeXml(staticUrl)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(staticUrl)}</guid>`,
      `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
      ...categories.map((cat) => `      <category>${escapeXml(cat)}</category>`),
      `      <description>${escapeXml(excerpt)}</description>`,
      '    </item>'
    ].join('\n');
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>Door Waar — Offres d’emploi Sénégal &amp; Télétravail</title>',
    `    <link>${escapeXml(`${siteUrl}/`)}</link>`,
    `    <atom:link href="${escapeXml(`${siteUrl}/feed.xml`)}" rel="self" type="application/rss+xml" />`,
    '    <description>Flux RSS gratuit des dernières offres vérifiées au Sénégal (Dakar) et en télétravail international, agrégées par Door Waar.</description>',
    '    <language>fr-sn</language>',
    `    <lastBuildDate>${escapeXml(toRfc822Date(updatedAtIso, nowDate))}</lastBuildDate>`,
    ...itemsXml,
    '  </channel>',
    '</rss>',
    ''
  ].join('\n');
}

/**
 * Generates static permalink HTML pages under /offres/<slug>/index.html,
 * plus /sitemap.xml and /feed.xml from /data/jobs.json.
 */
export async function generateStaticOutputs(options = {}) {
  const rootDir = options.rootDir || ROOT_DIR;
  const siteUrl = String(options.siteUrl || DEFAULT_SITE_URL).replace(/\/+$/, '');
  const jobsJsonPath = path.join(rootDir, 'data', 'jobs.json');
  const offresDir = path.join(rootDir, 'offres');

  const raw = await fs.readFile(jobsJsonPath, 'utf8');
  const payload = JSON.parse(raw);
  const jobs = Array.isArray(payload?.jobs) ? payload.jobs : [];
  const updatedAtIso = payload?.meta?.updatedAt || new Date().toISOString();

  // Assign deterministic unique slugs
  const usedSlugs = new Set();
  const entries = jobs.map((job, idx) => {
    const baseSlug = buildStaticOfferSlug(job) || `offre-${idx + 1}`;
    let slug = baseSlug;
    let suffix = 2;
    while (usedSlugs.has(slug)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
    usedSlugs.add(slug);
    return { job, slug };
  });

  // Clean stale folders inside offres/
  await fs.rm(offresDir, { recursive: true, force: true });
  await fs.mkdir(offresDir, { recursive: true });

  // Write external CSP-safe redirect helper & clean /offres/ directory index
  await fs.writeFile(path.join(offresDir, 'redirect.js'), renderRedirectHelperJs(), 'utf8');
  const offresIndexHtml = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Offres d'emploi — Door Waar</title>
  <meta http-equiv="refresh" content="0; url=../?page=jobs" />
  <link rel="canonical" href="${escapeHtml(siteUrl)}/?page=jobs" />
</head>
<body>
  <p>Redirection vers <a href="../?page=jobs">toutes les offres Door Waar</a>…</p>
</body>
</html>
`;
  await fs.writeFile(path.join(offresDir, 'index.html'), offresIndexHtml, 'utf8');

  // Write individual offer pages in bounded parallel batches (fast for 300-450+ offers)
  let cursor = 0;
  async function writeWorker() {
    while (cursor < entries.length) {
      const { job, slug } = entries[cursor++];
      const dir = path.join(offresDir, slug);
      await fs.mkdir(dir, { recursive: true });
      const html = renderStaticOfferHtml(job, slug, siteUrl, updatedAtIso);
      await fs.writeFile(path.join(dir, 'index.html'), html, 'utf8');
    }
  }
  const workerCount = Math.min(WRITE_CONCURRENCY, entries.length || 1);
  await Promise.all(Array.from({ length: workerCount }, () => writeWorker()));

  // Write sitemap.xml and feed.xml
  const sitemapXml = renderSitemapXml(entries, siteUrl, updatedAtIso);
  const feedXml = renderRssFeedXml(entries, siteUrl, updatedAtIso);

  await fs.writeFile(path.join(rootDir, 'sitemap.xml'), sitemapXml, 'utf8');
  await fs.writeFile(path.join(rootDir, 'feed.xml'), feedXml, 'utf8');

  return {
    totalPages: entries.length,
    feedItems: Math.min(entries.length, MAX_FEED_ITEMS),
    offresDir,
    sitemapPath: path.join(rootDir, 'sitemap.xml'),
    feedPath: path.join(rootDir, 'feed.xml')
  };
}

// Execute when run directly via `node scraper/generate-static-pages.mjs`
const isDirectRun = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isDirectRun) {
  generateStaticOutputs()
    .then((summary) => {
      console.log(
        `[Door Waar] Static outputs generated: ${summary.totalPages} offer pages in offres/, sitemap.xml, and feed.xml (${summary.feedItems} items).`
      );
    })
    .catch((err) => {
      console.error('[Door Waar] Failed to generate static outputs:', err);
      process.exitCode = 1;
    });
}
