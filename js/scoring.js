/**
 * Door Waar — Moteur d'analyse NLP, de scoring V2 par priorité,
 * radar anti-arnaques, analyseur CV local et génération de candidatures.
 * Partagé entre l'application Web (frontend) et le bot d'agrégation (Node.js).
 * Zéro dépendance externe, 100% déterministe avec enrichissement IA optionnel (Hugging Face).
 */

export const DOMAIN_CATALOG = [
  {
    id: 'community-social',
    label: 'Community & Social Media',
    shortLabel: 'Social Media',
    icon: 'megaphone',
    color: '#3C65F5',
    titleKeywords: [
      'community manager', 'community management', 'social media', 'reseaux sociaux',
      'createur de contenu', 'creatrice de contenu', 'content creator', 'tiktok',
      'marketing digital', 'publicite digitale', 'media buyer', 'traffic manager'
    ],
    bodyKeywords: [
      'community manager', 'community management', 'social media', 'calendrier editorial',
      'animation des reseaux', 'gestion des reseaux sociaux', 'meta ads', 'facebook ads',
      'tiktok', 'instagram', 'createur de contenu', 'creatrice de contenu',
      'marketing digital', 'campagnes publicitaires', 'moderation des communautes'
    ]
  },
  {
    id: 'wordpress-web',
    label: 'WordPress & Sites Web',
    shortLabel: 'WordPress',
    icon: 'globe',
    color: '#3C65F5',
    titleKeywords: [
      'wordpress', 'woocommerce', 'elementor', 'webmaster', 'web designer',
      'webdesigner', 'integrateur web', 'seo', 'shopify', 'prestashop'
    ],
    bodyKeywords: [
      'wordpress', 'woocommerce', 'elementor', 'webmaster', 'web designer',
      'integrateur web', 'creation de site', 'refonte de site', 'administration de site',
      'referencement naturel', 'optimisation seo', 'tunnels de vente', 'cms'
    ]
  },
  {
    id: 'ia-automatisation',
    label: 'IA & Automatisation',
    shortLabel: 'IA & Auto',
    icon: 'cpu',
    color: '#3C65F5',
    titleKeywords: [
      'intelligence artificielle', 'ia', 'ai', 'automatisation', 'automation',
      'machine learning', 'deep learning', 'llm', 'n8n', 'zapier', 'chatbot',
      'generative ai', 'ia generative', 'prompt engineer', 'no-code', 'nocode'
    ],
    bodyKeywords: [
      'intelligence artificielle', 'ia generative', 'generative ai', 'machine learning',
      'deep learning', 'llm', 'chatgpt', 'openai', 'claude', 'n8n', 'zapier',
      'make.com', 'power automate', 'automatisation des taches', 'automatisation des processus',
      'assistant conversationnel', 'chatbot', 'agent ia', 'solutions ia', 'rag'
    ]
  },
  {
    id: 'video-motion',
    label: 'Montage Vidéo & Motion',
    shortLabel: 'Vidéo & Motion',
    icon: 'film-strip',
    color: '#3C65F5',
    titleKeywords: [
      'montage video', 'monteur video', 'motion design', 'motion designer',
      'after effects', 'premiere pro', 'graphiste', 'infographiste', 'infographie',
      'designer digital', 'audiovisuel', 'videaste', 'youtube', 'studio graphique'
    ],
    bodyKeywords: [
      'montage video', 'monteur video', 'motion design', 'after effects',
      'premiere pro', 'capcut', 'graphiste', 'infographiste', 'infographie',
      'audiovisuel', 'tournage', 'reels', 'shorts', 'youtube', 'studio graphique',
      'creation de visuels', 'retouche photo', 'canva'
    ]
  },
  {
    id: 'dev-apps',
    label: 'Développement Apps & Web',
    shortLabel: 'Dev Apps',
    icon: 'code',
    color: '#3C65F5',
    titleKeywords: [
      'developpeur', 'developer', 'full stack', 'fullstack', 'front-end', 'frontend',
      'back-end', 'backend', 'software engineer', 'ingenieur logiciel', 'programmeur',
      'flutter', 'react', 'angular', 'vue.js', 'node.js', 'laravel', 'php', 'python',
      'java', '.net', 'application mobile', 'technicien it', 'responsable informatique',
      'expert informatique'
    ],
    bodyKeywords: [
      'developpeur', 'developpement web', 'developpement d applications', 'application mobile',
      'full stack', 'fullstack', 'javascript', 'typescript', 'react', 'vue.js', 'angular',
      'flutter', 'node.js', 'laravel', 'symfony', 'django', 'spring boot', 'php',
      'python', 'html', 'css', 'integration api', 'architecture logicielle'
    ]
  },
  {
    id: 'data-bi',
    label: 'Data, Excel & Power BI',
    shortLabel: 'Data & BI',
    icon: 'chart-bar',
    color: '#3C65F5',
    titleKeywords: [
      'power bi', 'powerbi', 'power platform', 'data scientist', 'data analyst',
      'data engineer', 'data officer', 'head of data', 'base de donnees',
      'business intelligence', 'analyste de donnees', 'controleur de gestion',
      'controle de gestion', 'excel', 'sql', 'bi'
    ],
    bodyKeywords: [
      'power bi', 'powerbi', 'power platform', 'data scientist', 'data analyst',
      'data engineer', 'business intelligence', 'tableaux de bord', 'tableau de bord',
      'base de donnees', 'bases de donnees', 'excel avance', 'reporting financier',
      'sql', 'pyspark', 'kpi', 'analyse de donnees'
    ]
  },
  {
    id: 'polyvalent-digital',
    label: 'Polyvalent, PME & Écoles',
    shortLabel: 'Polyvalent',
    icon: 'briefcase',
    color: '#3C65F5',
    titleKeywords: [
      'polyvalent', 'polyvalente', 'assistant digital', 'assistant administratif',
      'assistante', 'assistant', 'charge de communication', 'appui aux programmes',
      'ecole', 'institut', 'support commercial', 'agent commercial', 'commerciale',
      'teleconseiller', 'operateur de saisie', 'gestionnaire', 'coordinateur'
    ],
    bodyKeywords: [
      'polyvalent', 'polyvalente', 'appui administratif', 'appui aux programmes',
      'ecole superieure', 'institut prive', 'support client', 'relation client',
      'secretariat', 'back-office', 'gestion administrative', 'suivi commercial',
      'couteau suisse', 'multitache'
    ]
  }
];

export const DEFAULT_USER_PROFILE = {
  name: 'Profil Polyvalent Tech & Digital (Bac–Licence + Certifications)',
  fullName: '',
  phone: '',
  portfolioUrl: '',
  selectedDomains: [
    'community-social',
    'wordpress-web',
    'ia-automatisation',
    'video-motion',
    'dev-apps',
    'data-bi',
    'polyvalent-digital'
  ],
  customSkills: [
    'IA', 'Automatisation', 'WordPress', 'After Effects', 'Montage vidéo',
    'Community Manager', 'Power BI', 'Excel', 'Publicité', 'Applications'
  ],
  educationMode: 'bac-licence-certifs', // 'sans-diplome' | 'bac-licence-certifs' | 'master' | 'all'
  prioritizeCertifications: true,
  prioritizePolyvalence: true,
  preferredLocations: ['dakar', 'senegal', 'remote', 'international']
};

const SKILL_ALIAS_MAP = {
  'ChatGPT / LLM': ['chatgpt', 'llm', 'claude', 'openai', 'rag', 'prompt', 'ia'],
  'IA Générative': ['ia generative', 'intelligence artificielle', 'generative ai', 'outils ia', 'contenu ia', 'ia', 'ai'],
  'Community Management': ['community manager', 'community management', 'animation des reseaux', 'moderation'],
  'Social Media': ['social media', 'reseaux sociaux', 'calendrier editorial'],
  'Montage Vidéo': ['montage video', 'monteur video', 'reels', 'shorts', 'video'],
  'Publicité digitale': ['publicite', 'publicite digitale', 'meta ads', 'facebook ads', 'google ads', 'campagnes sponsorisees', 'ads'],
  'Excel avancé': ['excel', 'excel avance', 'tableur', 'bureautique'],
  'Développement Web': ['developpeur web', 'webmaster', 'site web', 'html', 'css'],
  'Applications Mobiles': ['application mobile', 'app mobile', 'applications', 'flutter', 'react native'],
  'PHP / Laravel': ['php', 'laravel'],
  'Polyvalence': ['polyvalent', 'polyvalente', 'multitache', 'appui aux programmes'],
  'Reporting KPI': ['kpi', 'reporting', 'tableau de bord', 'tableaux de bord'],
  'Power BI': ['power bi', 'powerbi', 'dax'],
  'Automatisation': ['automatisation', 'automation', 'workflow', 'workflows', 'no-code', 'nocode']
};

const SKILL_BANK = [
  'WordPress', 'WooCommerce', 'Elementor', 'SEO',
  'Community Management', 'Social Media', 'TikTok', 'Instagram', 'Meta Ads', 'Publicité digitale',
  'Montage Vidéo', 'After Effects', 'Motion Design', 'Premiere Pro', 'CapCut', 'Canva',
  'IA Générative', 'ChatGPT / LLM', 'Automatisation', 'n8n', 'Make', 'Zapier', 'Python',
  'Excel avancé', 'Power BI', 'Power Platform', 'SQL', 'Data Analytics',
  'Développement Web', 'Applications Mobiles', 'JavaScript', 'React', 'PHP / Laravel',
  'Graphisme', 'Polyvalence', 'Reporting KPI', 'E-commerce'
];

const EXTRA_CV_SKILLS = [
  'Figma', 'Photoshop', 'Illustrator', 'Google Analytics', 'TypeScript',
  'Node.js', 'Flutter', 'Git', 'Notion', 'Shopify', 'PrestaShop', 'CRM'
];

const MONTH_MAP = {
  janvier: 1, janv: 1, jan: 1, january: 1,
  fevrier: 2, fevr: 2, fev: 2, february: 2, feb: 2,
  mars: 3, mar: 3, march: 3,
  avril: 4, avr: 4, april: 4, apr: 4,
  mai: 5, may: 5,
  juin: 6, jun: 6, june: 6,
  juillet: 7, juil: 7, jul: 7, july: 7,
  aout: 8, aug: 8, august: 8,
  septembre: 9, sept: 9, sep: 9, september: 9,
  octobre: 10, oct: 10, october: 10,
  novembre: 11, nov: 11, november: 11,
  decembre: 12, dec: 12, december: 12
};

/**
 * Normalise un texte (minuscules + suppression des accents pour matching robuste).
 */
export function normalizeText(str = '') {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Sécurise une URL externe pour éviter toute injection javascript: ou data:.
 */
export function sanitizeUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(trimmed)) return trimmed;
  return '';
}

/**
 * Vérifie qu'une URL pointe bien vers la page précise d'une offre (deep-link)
 * et NON vers la page d'accueil ou une page catégorie générique d'un portail.
 */
export function isDirectOfferUrl(url) {
  const clean = sanitizeUrl(url);
  if (!clean || clean.startsWith('mailto:')) return false;
  try {
    const parsed = new URL(clean);
    const p = parsed.pathname.replace(/\/+$/, '').toLowerCase();
    if (!p || p === '') return false;
    const genericPaths = new Set([
      '/emploi',
      '/emplois',
      '/offres',
      '/offres-d-emploi',
      '/offres-d-emploi.php',
      '/recherche-jobs-senegal',
      '/categorie/offres-demploi',
      '/jobs',
      '/remote-jobs',
      '/sn'
    ]);
    if (genericPaths.has(p)) return false;
    if (/^\/emploi-[a-z-]+$/.test(p)) return false;
    return p.length >= 6;
  } catch {
    return false;
  }
}

function matchesKeyword(normText, rawKw) {
  const nkw = normalizeText(rawKw);
  if (!nkw) return false;
  const boundaryPattern = `(^|[^a-z0-9])${escapeRegExp(nkw)}([^a-z0-9]|$)`;
  return new RegExp(boundaryPattern, 'i').test(normText);
}

/**
 * Détecte avec haute précision les domaines spécifiques d'une offre.
 */
export function detectDomains(title = '', description = '') {
  const normTitle = normalizeText(title);
  const normDesc = normalizeText(description);
  const scored = [];

  for (const domain of DOMAIN_CATALOG) {
    let score = 0;
    const matchedTitle = (domain.titleKeywords || []).some((kw) => matchesKeyword(normTitle, kw));
    if (matchedTitle) score += 4;

    let bodyHits = 0;
    for (const kw of (domain.bodyKeywords || [])) {
      if (matchesKeyword(normDesc, kw)) {
        bodyHits += 1;
        if (bodyHits >= 3) break;
      }
    }
    score += bodyHits * 2;

    if (score >= 4) {
      scored.push({ id: domain.id, score, titleHit: matchedTitle });
    }
  }

  scored.sort((a, b) => (Number(b.titleHit) - Number(a.titleHit)) || (b.score - a.score));
  return scored.slice(0, 3).map((s) => s.id);
}

/**
 * Détecte les compétences clés mentionnées dans l'offre.
 */
export function extractSkills(text = '', options = {}) {
  const maxSkills = Number.isInteger(options.maxSkills) ? options.maxSkills : 8;
  const includeExtra = Boolean(options.includeExtra);
  const bank = includeExtra ? [...SKILL_BANK, ...EXTRA_CV_SKILLS] : SKILL_BANK;

  const norm = normalizeText(text);
  const found = [];

  for (const skill of bank) {
    const rawAliases = SKILL_ALIAS_MAP[skill] || [normalizeText(skill)];
    // Exclure les alias trop courts ("ia", "ai") du matching générique pour éviter faux positifs
    const aliases = rawAliases.filter((a) => {
      const na = normalizeText(a);
      if (skill === 'ChatGPT / LLM' && na === 'ia') return false;
      if (skill === 'IA Générative' && (na === 'ia' || na === 'ai')) return false;
      if (skill === 'Applications Mobiles' && na === 'applications') return false;
      return true;
    });
    const matched = aliases.some((a) => {
      const na = normalizeText(a);
      if (na.length <= 3) {
        return new RegExp(`(^|[^a-z0-9])${escapeRegExp(na)}([^a-z0-9]|$)`).test(norm);
      }
      return norm.includes(na);
    });
    if (matched) found.push(skill);
  }

  return found.slice(0, maxSkills);
}

/**
 * Détecte le niveau de diplôme exigé et si les certifications/portfolio compensent.
 * Distingue 'non-precise' (neutre) de 'sans-diplome' (explicitement ouvert / portfolio).
 */
export function detectEducationRequirements(text = '') {
  const norm = normalizeText(text);

  const portfolioOrCertifs =
    /portfolio|certif|experience pratique|realisation|projets concrets|autodidacte|competences prime|preuve|behance|github|reel|demo|prestation|freelance|stage/.test(norm);

  const explicitOpen =
    /sans diplome|aucun diplome|diplome non exige|diplome non requis|pas de diplome|ouvert a tous|tous niveaux|autodidacte|competences prime|seules les competences|formation pratique/.test(norm);

  if (/(?:^|[^a-z])(?:bac\s*\+\s*5|master\s*[12]|master\s+(?:en|de|d'|specialise|professionnel)|ingenieur\s+diplome|diplome\s+d'ingenieur|doctorat|phd)(?:[^a-z]|$)/.test(norm)) {
    return {
      level: 'master',
      label: 'Master / Bac+5',
      certificationsAccepted: portfolioOrCertifs,
      diplomaStrict: !portfolioOrCertifs
    };
  }
  if (/(?:^|[^a-z])(?:bac\s*\+\s*3|bac\s*\+\s*4|licence|bachelor)(?:[^a-z]|$)/.test(norm)) {
    return {
      level: 'licence',
      label: 'Licence / Bac+3',
      certificationsAccepted: true,
      diplomaStrict: false
    };
  }
  if (/(?:^|[^a-z])(?:bac\s*\+\s*2|bts|dut|baccalaureat|niveau\s+bac|bac)(?:[^a-z]|$)/.test(norm)) {
    return {
      level: 'bac',
      label: 'Bac / Bac+2',
      certificationsAccepted: true,
      diplomaStrict: false
    };
  }
  if (explicitOpen || portfolioOrCertifs) {
    return {
      level: 'sans-diplome',
      label: 'Compétences & Portfolio prioritaires',
      certificationsAccepted: true,
      diplomaStrict: false
    };
  }
  return {
    level: 'non-precise',
    label: 'Diplôme non précisé',
    certificationsAccepted: true,
    diplomaStrict: false
  };
}

/**
 * Parse une date limite en français (ou ISO / JJ/MM/AAAA) vers le format ISO YYYY-MM-DD.
 * Exemples supportés : "15 décembre 2026", "10 janv. 2027", "31/12/2026", "2026-12-20", "1er mars 2027".
 */
export function parseFrenchDeadlineToIso(text, refDate = new Date()) {
  if (!text || typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (!trimmed) return null;

  const ref = refDate instanceof Date && !Number.isNaN(refDate.getTime()) ? refDate : new Date();

  // 1. Format ISO YYYY-MM-DD (éventuellement suivi d'une heure)
  const isoMatch = trimmed.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    return buildValidatedIsoDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }

  // 2. Format numérique JJ/MM/AAAA ou JJ-MM-AAAA ou JJ.MM.AAAA (ou année sur 2 chiffres)
  const slashMatch = trimmed.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/);
  if (slashMatch) {
    let year = Number(slashMatch[3]);
    if (year < 100) year += 2000;
    return buildValidatedIsoDate(year, Number(slashMatch[2]), Number(slashMatch[1]));
  }

  // 3. Format textuel français/anglais : "15 décembre 2026", "1er janv. 2027", "15 decembre"
  const norm = normalizeText(trimmed).replace(/\./g, ' ');
  const textDateMatch = norm.match(/\b(\d{1,2})(?:er|eme|e)?\s+([a-z]{3,12})(?:\s+(\d{4}))?\b/);
  if (textDateMatch) {
    const day = Number(textDateMatch[1]);
    const monthToken = textDateMatch[2];
    const month = MONTH_MAP[monthToken];
    if (month) {
      let year = textDateMatch[3] ? Number(textDateMatch[3]) : ref.getUTCFullYear();
      const candidate = buildValidatedIsoDate(year, month, day);
      if (!candidate) return null;
      if (!textDateMatch[3]) {
        const candMs = Date.UTC(year, month - 1, day);
        const refMs = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate());
        // Si la date sans année est passée depuis plus de 60 jours, projeter sur l'année suivante
        if ((refMs - candMs) > 60 * 86400000) {
          year += 1;
          return buildValidatedIsoDate(year, month, day);
        }
      }
      return candidate;
    }
  }

  // 4. Format anglais "December 15, 2026"
  const enMatch = norm.match(/\b([a-z]{3,12})\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/);
  if (enMatch) {
    const month = MONTH_MAP[enMatch[1]];
    if (month) {
      return buildValidatedIsoDate(Number(enMatch[3]), month, Number(enMatch[2]));
    }
  }

  return null;
}

/**
 * Calcule le nombre de jours restants avant une date limite (< 0 si expirée, null si inconnue).
 */
export function computeDaysUntilDeadline(deadlineOrIso, now = new Date()) {
  if (!deadlineOrIso) return null;
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(String(deadlineOrIso).trim())
    ? String(deadlineOrIso).trim()
    : parseFrenchDeadlineToIso(String(deadlineOrIso), now);
  if (!iso) return null;

  const [y, m, d] = iso.split('-').map(Number);
  const ref = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const targetUtc = Date.UTC(y, m - 1, d);
  const todayUtc = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate());
  return Math.round((targetUtc - todayUtc) / 86400000);
}

/**
 * Extrait les informations de salaire / indemnité (FCFA, XOF, EUR, USD ou rémunéré/indemnité).
 */
export function extractSalaryInfo(text = '') {
  const source = String(text || '');
  if (!source.trim()) return { raw: null, display: null, hasSalary: false };

  // 1. Montants FCFA / XOF / CFA (fourchette ou montant unique)
  const fcfaRange = source.match(
    /(\d{1,3}(?:[\s.,]\d{3})+|\d{2,4}\s*k)\s*(?:[-–àa]|au)\s*(\d{1,3}(?:[\s.,]\d{3})+|\d{2,4}\s*k)\s*(?:f\.?\s*cfa|fcfa|xof|cfa)\b/i
  );
  if (fcfaRange) {
    const raw = fcfaRange[0].trim();
    return {
      raw,
      display: `${cleanMoneyNumber(fcfaRange[1])} – ${cleanMoneyNumber(fcfaRange[2])} FCFA`,
      hasSalary: true
    };
  }

  const fcfaSingle = source.match(
    /(\d{1,3}(?:[\s.,]\d{3})+|\d{5,7}|\d{2,4}\s*k)\s*(?:f\.?\s*cfa|fcfa|xof|cfa)\b/i
  );
  if (fcfaSingle) {
    const raw = fcfaSingle[0].trim();
    return {
      raw,
      display: `${cleanMoneyNumber(fcfaSingle[1])} FCFA`,
      hasSalary: true
    };
  }

  // 2. Montants EUR / €
  const eurRange = source.match(
    /(?:€\s*)?(\d{1,3}(?:[\s.,]\d{3})+|\d{2,5}\s*k?)\s*€?\s*(?:[-–àa]|to)\s*€?\s*(\d{1,3}(?:[\s.,]\d{3})+|\d{2,5}\s*k?)\s*(?:€|eur(?:os?)?)\b/i
  );
  if (eurRange) {
    const raw = eurRange[0].trim();
    return {
      raw,
      display: `${cleanMoneyNumber(eurRange[1])} – ${cleanMoneyNumber(eurRange[2])} €`,
      hasSalary: true
    };
  }

  const eurSingle = source.match(
    /(?:€\s*(\d{1,3}(?:[\s.,]\d{3})+|\d{3,6}|\d{2,3}\s*k)|(\d{1,3}(?:[\s.,]\d{3})+|\d{3,6}|\d{2,3}\s*k)\s*(?:€|eur(?:os?)?\b))/i
  );
  if (eurSingle) {
    const raw = eurSingle[0].trim();
    const num = eurSingle[1] || eurSingle[2];
    return {
      raw,
      display: `${cleanMoneyNumber(num)} €`,
      hasSalary: true
    };
  }

  // 3. Montants USD / $
  const usdRange = source.match(
    /(?:\$\s*)?(\d{1,3}(?:[,\s.]\d{3})+|\d{2,5}\s*k?)\s*(?:[-–àa]|to)\s*\$?\s*(\d{1,3}(?:[,\s.]\d{3})+|\d{2,5}\s*k?)\s*(?:usd|\$)/i
  ) || source.match(
    /\$\s*(\d{1,3}(?:[,\s.]\d{3})+|\d{2,5}\s*k?)\s*(?:[-–]|to)\s*\$?\s*(\d{1,3}(?:[,\s.]\d{3})+|\d{2,5}\s*k?)/i
  );
  if (usdRange) {
    const raw = usdRange[0].trim();
    return {
      raw,
      display: `$${cleanMoneyNumber(usdRange[1])} – $${cleanMoneyNumber(usdRange[2])}`,
      hasSalary: true
    };
  }

  const usdSingle = source.match(
    /(?:\$\s*(\d{1,3}(?:[,\s.]\d{3})+|\d{3,6}|\d{2,3}\s*k)|(\d{1,3}(?:[,\s.]\d{3})+|\d{3,6}|\d{2,3}\s*k)\s*usd\b)/i
  );
  if (usdSingle) {
    const raw = usdSingle[0].trim();
    const num = usdSingle[1] || usdSingle[2];
    return {
      raw,
      display: `$${cleanMoneyNumber(num)}`,
      hasSalary: true
    };
  }

  // 4. Mentions qualitatives (rémunéré / indemnité) — exclure "non rémunéré"
  const norm = normalizeText(source);
  if (/\bnon\s+remuner/.test(norm) || /\bbenevole\b/.test(norm)) {
    return { raw: null, display: null, hasSalary: false };
  }

  const indemMatch = norm.match(/\bindemnites?(?:\s+(?:de\s+stage|mensuelle|de\s+transport|attractive))?\b/);
  if (indemMatch) {
    return {
      raw: indemMatch[0].trim(),
      display: 'Indemnité prévue',
      hasSalary: true
    };
  }

  const remunMatch = norm.match(/\bremuneree?s?\b/);
  if (remunMatch) {
    return {
      raw: remunMatch[0].trim(),
      display: 'Rémunéré',
      hasSalary: true
    };
  }

  return { raw: null, display: null, hasSalary: false };
}

/**
 * Détecte le niveau d'expérience attendu.
 * Retourne { id: 'stage' | 'junior' | 'confirme' | 'senior' | 'non-precise', label }.
 */
export function detectExperienceLevel(text = '') {
  const norm = normalizeText(text);
  if (!norm) return { id: 'non-precise', label: 'Expérience non précisée' };

  // 1. Stage / Alternance (en évitant les formulations négatives "pas de stage")
  if (!/(?:pas de|hors|sans)\s+stage/.test(norm) && /\b(?:stage|stagiaire|alternance|apprenti|pre-?embauche|internship|intern)\b/.test(norm)) {
    return { id: 'stage', label: 'Stage / Alternance' };
  }

  // 2. Nombre d'années d'expérience explicite (ex: "3 à 5 ans", "minimum 5 ans", "2 ans d'expérience")
  const yearsPatterns = [
    /(?:au moins|minimum|min\.?|plus de|\+)\s*(\d{1,2})\s*ans?\s*(?:d['’ ]?experience|d['’ ]?exp)/,
    /(\d{1,2})\s*(?:a|-|–)\s*(\d{1,2})\s*ans?\s*(?:d['’ ]?experience|d['’ ]?exp)/,
    /(\d{1,2})\s*\+?\s*ans?\s*(?:d['’ ]?experience|d['’ ]?exp)/,
    /experience\s*(?:professionnelle\s*)?(?:de|d['’ ]|minimale\s*de|d['’ ]au moins)?\s*(\d{1,2})\s*(?:\+|a|-|–)?\s*(?:\d{1,2}\s*)?ans?/
  ];

  for (const rx of yearsPatterns) {
    const m = norm.match(rx);
    if (m) {
      const yrs = Number(m[1]);
      if (Number.isFinite(yrs)) {
        if (yrs >= 5) return { id: 'senior', label: 'Senior (5+ ans)' };
        if (yrs >= 3) return { id: 'confirme', label: 'Confirmé (3–5 ans)' };
        return { id: 'junior', label: 'Junior / Débutant (0–2 ans)' };
      }
    }
  }

  // 3. Mots-clés d'ancienneté
  if (/\b(?:senior|lead|directeur|directrice|head of|principal|chef de departement)\b/.test(norm)) {
    return { id: 'senior', label: 'Senior (5+ ans)' };
  }
  if (/\b(?:confirme|confirmee|intermediaire|mid-?level|experimente|experimentee)\b/.test(norm)) {
    return { id: 'confirme', label: 'Confirmé (3–5 ans)' };
  }
  if (/\b(?:junior|debutant|debutante|premiere experience|jeune diplome|sans experience|entry[\s-]level)\b/.test(norm)) {
    return { id: 'junior', label: 'Junior / Débutant (0–2 ans)' };
  }

  return { id: 'non-precise', label: 'Expérience non précisée' };
}

/**
 * Radar Anti-Arnaques / Vigilance : détecte des signaux factuels fréquents sur les annonces douteuses
 * (frais de dossier, transfert Wave/Orange Money, promesses de gains rapides, annonce trop vague).
 * Ton neutre et factuel, jamais accusatoire.
 */
export function detectRiskSignals(job = {}) {
  const title = String(job.title || '');
  const desc = String(job.description || '');
  const company = String(job.company || '');
  const fullText = `${title} ${desc}`;
  const norm = normalizeText(fullText);
  const flags = [];

  // 1. Frais d'inscription / dossier / paiement préalable
  if (/(?:frais de dossier|frais d'inscription|frais d inscription|frais d'adhesion|frais d adhesion|frais de candidature|frais de depot|frais d'enregistrement|paiement avant|payer avant|verser une somme|depot de garantie|caution a verser)/.test(norm)) {
    flags.push("Mention de frais de dossier ou de paiement préalable — un recrutement légitime ne demande pas de frais pour postuler.");
  }

  // 2. Paiement via Wave / Orange Money / Free Money pour postuler ou valider un dossier
  if (/(?:wave|orange money|free money|mobile money|western union|ria)[^.!?\n]{0,55}(?:postuler|inscri|dossier|frais|envoyer|verser|valider|confirmer|depot)|(?:postuler|inscri|dossier|frais|verser|valider)[^.!?\n]{0,55}(?:wave|orange money|free money|mobile money)/.test(norm)) {
    flags.push("Référence à un transfert Wave / Orange Money dans le processus de candidature — vérifiez l'employeur avant tout envoi.");
  }

  // 3. Promesses irréalistes de gains rapides sans expérience
  const hasQuickGainPhrase = /(?:gain|gagner|revenu)s?\s+(?:rapide|facile|garanti|immediat)/.test(norm)
    || /(?:\d[\d\s.,]{4,}\s*(?:fcfa|cfa|xof|f)\s*(?:par jour|\/jour|par semaine|\/semaine))/.test(norm) && /(?:sans experience|sans diplome|depuis votre telephone|a domicile|travail facile)/.test(norm)
    || /(?:gagnez|gagner)\s+(?:jusqu'a\s*)?\d[\d\s.,]{4,}\s*(?:fcfa|cfa|xof|f)?\s*(?:par semaine|par jour)/.test(norm);
  if (hasQuickGainPhrase) {
    flags.push("Promesse de gains rapides ou élevés sans prérequis précis — prenez le temps de vérifier l'activité réelle.");
  }

  // 4. Demande prématurée de pièce d'identité / RIB par messagerie
  if (/(?:photo|copie|scan)\s+(?:de\s+)?(?:votre\s+|la\s+)?(?:cni|carte d'identite|carte d identite|passeport|rib|carte bancaire)[^.!?\n]{0,40}(?:whatsapp|avant entretien|pour valider|par mail)/.test(norm)) {
    flags.push("Demande de pièce d'identité ou coordonnées bancaires dès le premier contact — privilégiez d'abord un entretien vérifié.");
  }

  // 5. Description très courte (< 80 car.) + aucune entreprise identifiable + contact personnel (Gmail/WhatsApp)
  const cleanDescLen = desc.trim().length;
  const normCompany = normalizeText(company);
  const vagueCompany = !normCompany || /^(?:recruteur|confidentiel|inconnu|non precise|particulier|entreprise locale|societe de la place|recruteur \(post reseau social\)|recruteur local)$/.test(normCompany);
  const personalEmail = /@(?:gmail|yahoo|hotmail|outlook|live)\.[a-z]{2,}/i.test(`${job.applyEmail || ''} ${desc}`);
  const whatsappOnly = Boolean(job.applyPhone) || /(?:whatsapp|wa\.me|\+?221\s*7[05678]|\b7[05678]\s*\d{3}\s*\d{2}\s*\d{2})/i.test(desc);
  const hasVerifiedUrl = isDirectOfferUrl(job.url);

  if (cleanDescLen < 80 && vagueCompany && (personalEmail || whatsappOnly) && !hasVerifiedUrl) {
    flags.push("Annonce très courte (< 80 car.), sans entreprise identifiable et avec contact personnel uniquement (Gmail/WhatsApp) — vérifiez l'identité du recruteur.");
  }

  return {
    level: flags.length > 0 ? 'caution' : 'safe',
    flags
  };
}

/**
 * Calcule l'âge d'une offre en jours par rapport à une date de référence.
 */
export function getJobAgeDays(publishedAt, now = new Date()) {
  if (!publishedAt) return 15;
  const pub = new Date(publishedAt);
  if (Number.isNaN(pub.getTime())) return 15;
  const diffMs = now.getTime() - pub.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

/**
 * Calcule le score de priorité V2 (0 à 100), la ventilation, le salaire,
 * l'expérience, la date limite ISO et les signaux de vigilance.
 */
export function scoreJobForProfile(job, profile = DEFAULT_USER_PROFILE, now = new Date()) {
  const domains = detectDomains(job.title, job.description);
  const skills = job.skills && job.skills.length > 0
    ? job.skills
    : extractSkills(`${job.title} ${job.description}`);

  const detectedEdu = detectEducationRequirements(`${job.title || ''} ${job.description || ''}`);
  const edu = job.educationLevel && !(job.educationLevel === 'sans-diplome' && detectedEdu.level === 'non-precise')
    ? {
        level: job.educationLevel,
        label: job.educationLabel || mapEduLabel(job.educationLevel),
        certificationsAccepted: job.certificationsAccepted ?? (job.educationLevel !== 'master'),
        diplomaStrict: job.diplomaStrict ?? (job.educationLevel === 'master' && !job.certificationsAccepted)
      }
    : detectedEdu;

  const salary = extractSalaryInfo(`${job.salary || ''} ${job.title || ''} ${job.description || ''}`);
  const experience = detectExperienceLevel(`${job.contractType || ''} ${job.title || ''} ${job.description || ''}`);
  const deadlineIso = job.deadlineIso || parseFrenchDeadlineToIso(job.deadline, now);
  const daysUntilDeadline = computeDaysUntilDeadline(deadlineIso, now);
  const risk = detectRiskSignals(job);

  // 1. Adéquation Domaines & Compétences (max 48 pts)
  const selectedDomains = new Set(profile.selectedDomains || []);
  const matchingDomains = domains.filter((d) => selectedDomains.has(d));
  let domainScore = 0;
  if (selectedDomains.size === 0) {
    domainScore = 22;
  } else if (matchingDomains.length >= 3) {
    domainScore = 36;
  } else if (matchingDomains.length === 2) {
    domainScore = 34;
  } else if (matchingDomains.length === 1) {
    domainScore = 28;
  } else {
    domainScore = 2;
  }

  // Bonus mots-clés custom du profil (max 12 pts)
  const customSkills = profile.customSkills || [];
  const fullNorm = normalizeText(`${job.title} ${job.description} ${skills.join(' ')}`);
  let customHits = 0;
  for (const cs of customSkills) {
    const ncs = normalizeText(cs);
    if (!ncs) continue;
    const matched = ncs.length <= 3
      ? new RegExp(`(^|[^a-z0-9])${escapeRegExp(ncs)}([^a-z0-9]|$)`).test(fullNorm)
      : fullNorm.includes(ncs);
    if (matched) customHits += 1;
  }
  const skillBonus = Math.min(12, customHits * 4);
  const domainAndSkills = Math.min(48, domainScore + skillBonus);

  // 2. Accessibilité Diplôme / Certifications (max 22 pts)
  let eduScore = 15;
  const mode = profile.educationMode || 'bac-licence-certifs';
  if (mode === 'bac-licence-certifs' || mode === 'sans-diplome') {
    if (edu.level === 'sans-diplome' || edu.level === 'bac') {
      eduScore = 20;
    } else if (edu.level === 'licence') {
      eduScore = edu.certificationsAccepted ? 19 : 14;
    } else if (edu.level === 'non-precise') {
      // Accessible mais non confirmé : score neutre (ne prend pas le bonus max sans-diplôme)
      eduScore = 15;
    } else if (edu.level === 'master') {
      eduScore = edu.certificationsAccepted ? 10 : 3;
    }
  } else if (mode === 'master' || mode === 'all') {
    eduScore = edu.level === 'non-precise' ? 16 : 20;
  }

  if (profile.prioritizeCertifications && edu.certificationsAccepted && edu.level !== 'non-precise') {
    eduScore = Math.min(22, eduScore + 2);
  }

  // 3. Fraîcheur de l'offre (max 16 pts)
  const ageDays = getJobAgeDays(job.publishedAt, now);
  let freshnessScore = 2;
  if (ageDays <= 1) freshnessScore = 16;
  else if (ageDays <= 3) freshnessScore = 14;
  else if (ageDays <= 7) freshnessScore = 11;
  else if (ageDays <= 14) freshnessScore = 8;
  else if (ageDays <= 30) freshnessScore = 5;

  if (daysUntilDeadline !== null && daysUntilDeadline < 0) {
    freshnessScore = 0;
  }

  // 4. Bonus Polyvalence, Mode & Transparence (max 10 pts)
  let contextScore = 2;
  if (profile.prioritizePolyvalence && (matchingDomains.length >= 2 || /polyvalent|crea|multi|couteau suisse|pme|agence/.test(fullNorm))) {
    contextScore += 4;
  }
  if (job.workMode === 'remote' || job.workMode === 'hybrid') {
    contextScore += 3;
  } else if (/dakar|senegal/.test(normalizeText(job.location))) {
    contextScore += 2;
  }
  if (salary.hasSalary) {
    contextScore += 1;
  }
  contextScore = Math.min(10, contextScore);

  // 5. Enrichissement sémantique IA Hugging Face (0-100) si présent
  const hasHfSemantic = typeof job.hfSemanticMatch === 'number' && Number.isFinite(job.hfSemanticMatch);
  const hfClamped = hasHfSemantic ? Math.max(0, Math.min(100, Math.round(job.hfSemanticMatch))) : null;

  const baseScore = domainAndSkills + eduScore + freshnessScore + contextScore;
  const blendedScore = hasHfSemantic
    ? Math.round(baseScore * 0.8 + hfClamped * 0.2)
    : baseScore;

  // Score total borné 10-99
  const totalScore = Math.max(10, Math.min(99, Math.round(blendedScore)));

  let tier = { id: 'explore', label: 'À explorer', badgeClass: 'tier-explore', icon: 'bookmark-simple' };
  if (totalScore >= 85) {
    tier = { id: 'top', label: 'Priorité haute', badgeClass: 'tier-top', icon: 'lightning' };
  } else if (totalScore >= 72) {
    tier = { id: 'high', label: 'Très recommandé', badgeClass: 'tier-high', icon: 'star' };
  } else if (totalScore >= 58) {
    tier = { id: 'good', label: 'Bon match', badgeClass: 'tier-good', icon: 'check-circle' };
  }

  // Raisons explicites affichées à l'utilisateur
  const reasons = [];
  if (matchingDomains.length >= 2) {
    reasons.push(`Valorise ta polyvalence (${matchingDomains.length} domaines combinés)`);
  } else if (matchingDomains.length === 1) {
    const dObj = DOMAIN_CATALOG.find((d) => d.id === matchingDomains[0]);
    if (dObj) reasons.push(`Cœur de cible : ${dObj.label}`);
  }
  if (hasHfSemantic && hfClamped >= 75) {
    reasons.push(`Forte proximité sémantique IA (${hfClamped}%)`);
  }
  if (edu.level === 'sans-diplome' || edu.level === 'bac' || edu.level === 'licence') {
    reasons.push(`Accessible avec Bac/Licence & certifications (${edu.label})`);
  } else if (edu.level === 'non-precise') {
    reasons.push('Diplôme non précisé — mise sur ton portfolio et tes résultats concrets');
  } else if (edu.certificationsAccepted) {
    reasons.push('Demande Bac+5 mais ouvert aux profils pratiques & portfolio solide');
  } else {
    reasons.push('Diplôme Bac+5 exigé — à tenter avec un portfolio percutant');
  }
  if (daysUntilDeadline !== null && daysUntilDeadline < 0) {
    reasons.push('Date limite dépassée — vérifie si le poste reste ouvert');
  } else if (daysUntilDeadline !== null && daysUntilDeadline <= 4) {
    reasons.push(`Clôture imminente (J-${daysUntilDeadline}) — candidate sans attendre`);
  } else if (ageDays <= 3) {
    reasons.push('Offre très récente — postule vite pour passer dans les premiers CV');
  } else if (ageDays <= 7) {
    reasons.push('Publiée cette semaine — toujours chaude');
  }
  if (job.workMode === 'remote') {
    reasons.push('100% Télétravail accessible depuis le Sénégal');
  } else if (job.workMode === 'hybrid') {
    reasons.push('Format hybride flexible');
  }

  return {
    score: totalScore,
    tier,
    domains,
    skills,
    education: edu,
    salary,
    experience,
    deadlineIso,
    daysUntilDeadline,
    risk,
    ageDays,
    reasons: reasons.slice(0, 3),
    breakdown: {
      domainAndSkills,
      diplomaFit: eduScore,
      freshness: freshnessScore,
      versatilityAndMode: contextScore,
      semanticMatch: hfClamped
    }
  };
}

/**
 * Génère un résumé intelligent, aéré et informatif en français.
 */
export function buildSmartSummary(job, analysis) {
  const cleanDesc = String(job.description || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (job.aiSummary && job.aiSummary.length > 55 && !/Consultez (la fiche|l'annonce) officielle/i.test(job.aiSummary)) {
    return job.aiSummary.trim();
  }

  const flat = cleanDesc.replace(/\n+/g, ' ').replace(/•\s*/g, '').replace(/\s+/g, ' ').trim();
  const sentences = flat
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 28 && !/^détails du produit/i.test(s));

  const picked = [];
  let len = 0;
  for (const s of sentences) {
    if (picked.length >= 3 || len + s.length > 320) break;
    picked.push(s);
    len += s.length;
  }

  if (picked.length > 0 && len >= 75) {
    return picked.join(' ');
  }

  const topSkills = (analysis.skills || []).slice(0, 5).join(', ');
  const modeLabel = job.workMode === 'remote'
    ? 'en 100% télétravail'
    : job.workMode === 'hybrid'
      ? 'en format hybride'
      : `basé à ${job.location || 'Dakar, Sénégal'}`;
  const eduHint = analysis.education?.certificationsAccepted
    ? 'Profil orienté compétences pratiques et certifications bienvenu.'
    : `Niveau annoncé : ${analysis.education?.label || 'à vérifier sur la fiche'}.`;

  return `${job.company || 'Cette structure'} recrute un(e) ${job.title} (${modeLabel}, ${job.contractType || 'CDI / CDD'}). Compétences clés repérées : ${topSkills || 'polyvalence digitale et outils numériques'}. ${eduHint}`;
}

/**
 * Découpe une description brute en paragraphes aérés et points clés lisibles
 * pour éviter les blocs de texte compressés dans la modale détail.
 */
export function formatStructuredDescription(rawText = '') {
  let text = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\u00A0/g, ' ')
    .trim();

  if (!text) return { paragraphs: [], bullets: [] };

  text = text.replace(
    /\s+(?=(?:Missions principales|Missions|Vos missions|Responsabilités|Profil recherché|Profil|Compétences requises|Compétences|Qualifications|Conditions|Avantages|Pour postuler|Candidature|Lieu|Contrat)\s*:)/gi,
    '\n\n'
  );

  text = text.replace(/\s+[•▪●]\s+/g, '\n• ');
  text = text.replace(/\s+-\s+(?=[A-ZÉÈÊÀÂÎÔÙ])/g, '\n• ');

  const lines = text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 2);

  const paragraphs = [];
  const bullets = [];

  for (const line of lines) {
    if (/^[•\-–*]/.test(line)) {
      const cleaned = line.replace(/^[•\-–*]\s*/, '').trim();
      if (cleaned.length > 4) bullets.push(cleaned);
    } else if (line.length > 290) {
      const sents = line.split(/(?<=[.!?])\s+/).filter(Boolean);
      for (let i = 0; i < sents.length; i += 2) {
        const chunk = sents.slice(i, i + 2).join(' ').trim();
        if (chunk) paragraphs.push(chunk);
      }
    } else {
      paragraphs.push(line);
    }
  }

  return {
    paragraphs: paragraphs.slice(0, 8),
    bullets: bullets.slice(0, 10)
  };
}

/**
 * Calcule l'écart de compétences (skill gap) entre une offre et le profil candidat.
 */
export function computeSkillGap(jobSkills = [], userSkills = []) {
  const uniqueJobSkills = [];
  const seen = new Set();
  for (const s of (jobSkills || [])) {
    const clean = String(s || '').trim();
    const key = normalizeText(clean);
    if (clean && !seen.has(key)) {
      seen.add(key);
      uniqueJobSkills.push(clean);
    }
  }

  if (uniqueJobSkills.length === 0) {
    return { matched: [], missing: [], matchRatio: 0 };
  }

  const normUserSkills = (userSkills || []).map((s) => normalizeText(s)).filter(Boolean);
  const matched = [];
  const missing = [];

  for (const jobSkill of uniqueJobSkills) {
    if (isSkillMatchedByUser(jobSkill, normUserSkills)) {
      matched.push(jobSkill);
    } else {
      missing.push(jobSkill);
    }
  }

  const matchRatio = Math.round((matched.length / uniqueJobSkills.length) * 100) / 100;
  return { matched, missing, matchRatio };
}

/**
 * Génère un message de candidature personnalisé multi-format ('email' | 'whatsapp' | 'linkedin').
 * Rétro-compatible : format par défaut = 'email'.
 */
export function generateApplicationPitch(job, analysis = {}, candidateContext = {}, format = 'email') {
  const fmt = ['email', 'whatsapp', 'linkedin'].includes(format) ? format : 'email';
  const fullName = String(candidateContext.fullName || '').trim() || '[Votre Prénom & Nom]';
  const phone = String(candidateContext.phone || '').trim() || '[Votre Téléphone / WhatsApp]';
  const portfolioUrl = String(candidateContext.portfolioUrl || '').trim() || '[Lien Portfolio / LinkedIn]';

  const jobSkills = analysis.skills || [];
  const gap = computeSkillGap(jobSkills, candidateContext.customSkills || []);
  const highlightedSkills = (gap.matched.length > 0 ? gap.matched : jobSkills).slice(0, 4);
  const matchedSkillsText = highlightedSkills.join(', ') || 'polyvalence digitale';
  const candidateSkills = (candidateContext.customSkills || []).slice(0, 5).join(', ')
    || 'IA & Automatisation, WordPress, Montage Vidéo / Motion Design, Social Media et Power BI / Excel';

  const hasNamedCompany = Boolean(job.company) && !/confidentiel|entreprise locale|société de la place|recruteur\s*\(/i.test(job.company);
  const greeting = hasNamedCompany
    ? `Bonjour l'équipe ${job.company},`
    : 'Bonjour Madame, Monsieur,';

  if (fmt === 'whatsapp') {
    const portfolioLine = candidateContext.portfolioUrl
      ? `Portfolio / réalisations : ${portfolioUrl}`
      : 'Je peux vous transmettre mon CV et des exemples concrets de mes réalisations dès maintenant.';
    const signOff = candidateContext.fullName
      ? `${fullName}${candidateContext.phone ? ` (${phone})` : ''}`
      : `${fullName} — ${phone}`;

    return `${greeting}
Je vous contacte suite à votre offre de "${job.title}". Profil polyvalent et opérationnel sur ${matchedSkillsText}, j'ai déjà livré des projets concrets dans ces domaines.
${portfolioLine}
Seriez-vous disponible pour un bref échange ? Merci, ${signOff}.`;
  }

  if (fmt === 'linkedin') {
    const titleShort = String(job.title || 'ce poste').length > 48
      ? `${String(job.title).slice(0, 45).trim()}...`
      : String(job.title || 'ce poste');
    const companyPart = hasNamedCompany ? ` chez ${job.company}` : '';
    const topTwoSkills = highlightedSkills.slice(0, 2).join(' & ') || 'digital polyvalent';
    const signer = candidateContext.fullName ? ` — ${fullName}` : '';

    let note = `Bonjour, votre offre "${titleShort}"${companyPart} m'intéresse vivement. Profil opérationnel (${topTwoSkills}) avec réalisations concrètes, je serais ravi d'échanger avec vous.${signer}`;
    if (note.length > 289) {
      note = `Bonjour, intéressé par le poste "${titleShort}"${companyPart}. Profil pratique (${topTwoSkills}), disponible pour échanger.${signer}`;
    }
    if (note.length > 289) {
      note = `${note.slice(0, 286).trim()}...`;
    }
    return note;
  }

  // Format par défaut : Email professionnel structuré
  return `Objet : Candidature — ${job.title}

${greeting}

Votre offre pour le poste de "${job.title}" a retenu toute mon attention. Profil résolument polyvalent et orienté résultats, je maîtrise directement les leviers recherchés : ${matchedSkillsText}.

Au-delà de mes certifications, j'ai déjà conçu des solutions concrètes (applications dopées à l'IA, sites WordPress complets, campagnes digitales, montages vidéo et automatisations) qui me permettent d'être opérationnel immédiatement et d'apporter une vraie valeur ajoutée à votre équipe.

Vous trouverez ci-joint mon CV ainsi que des exemples concrets de mes réalisations (${candidateSkills}). Je suis disponible dès maintenant pour un échange rapide ou un test pratique.

Bien cordialement,
${fullName}
${phone} — ${portfolioUrl}`;
}

/**
 * Génère 3 questions d'entretien probables + conseil rapide selon les domaines & compétences du poste.
 */
export function generateInterviewQuestions(job = {}, analysis = {}) {
  const domains = analysis.domains || detectDomains(job.title, job.description);
  const skills = analysis.skills || extractSkills(`${job.title || ''} ${job.description || ''}`);
  const title = job.title || 'ce poste';

  const domainQuestionBank = {
    'community-social': {
      focus: 'Social Media & Acquisition',
      question: `Comment structureriez-vous le calendrier éditorial et les campagnes social media des 30 premiers jours pour ${job.company || 'notre structure'} ?`,
      tip: 'Préparez un mini-plan concret : 3 piliers de contenu, rythme de publication (TikTok/Instagram/LinkedIn) et 2 KPI suivis (portée, conversions).'
    },
    'wordpress-web': {
      focus: 'WordPress & Performance',
      question: 'Comment sécurisez-vous, optimisez-vous la vitesse et gérez-vous le SEO technique d’un site WordPress en production ?',
      tip: 'Citez une méthode claire : sauvegardes, cache/compression d’images, extensions minimales, balises Hn/métadonnées et suivi Search Console.'
    },
    'ia-automatisation': {
      focus: 'IA & Automatisation',
      question: 'Pouvez-vous présenter une automatisation ou un outil IA que vous avez construit et le temps concret qu’il a fait gagner ?',
      tip: 'Utilisez le format Problème → Workflow (n8n/Make/API/LLM) → Résultat chiffré (heures gagnées, erreurs évitées).'
    },
    'video-motion': {
      focus: 'Vidéo & Motion Design',
      question: 'Quel est votre processus de montage pour livrer rapidement des vidéos courtes (Reels/TikTok) tout en gardant un rendu professionnel ?',
      tip: 'Montrez 2 liens courts de votre portfolio et expliquez votre rythme (hook dans les 3 premières secondes, sous-titres dynamiques, exports adaptés).'
    },
    'dev-apps': {
      focus: 'Développement & Architecture',
      question: 'Parlez-nous d’un bug complexe ou d’une fonctionnalité critique que vous avez développée récemment : comment l’avez-vous testée et livrée ?',
      tip: 'Expliquez votre démarche de débogage, la propreté du code, la gestion des erreurs et les tests réalisés avant la mise en ligne.'
    },
    'data-bi': {
      focus: 'Data, Excel & Power BI',
      question: 'Comment transformez-vous un fichier brut et incohérent en un tableau de bord Power BI / Excel exploitable par la direction ?',
      tip: 'Insistez sur le nettoyage de données (Power Query), le choix de 4 à 6 KPI décisionnels et la simplicité de lecture pour les non-techniciens.'
    },
    'polyvalent-digital': {
      focus: 'Organisation & Polyvalence',
      question: 'Dans un poste polyvalent avec plusieurs urgences en parallèle, comment priorisez-vous vos tâches au quotidien ?',
      tip: 'Décrivez un système simple (matrice urgence/impact, points rapides quotidiens, suivi écrit) illustré par une expérience concrète.'
    }
  };

  const questions = [];
  for (const domId of domains) {
    if (questions.length >= 2) break;
    if (domainQuestionBank[domId]) {
      questions.push({ ...domainQuestionBank[domId] });
    }
  }

  // Question ciblée compétences / démonstration pratique
  if (skills.length > 0 && questions.length < 3) {
    const keySkills = skills.slice(0, 3).join(', ');
    questions.push({
      focus: 'Cas pratique & Outils',
      question: `Si nous vous confions un test pratique sur ${keySkills}, quelle réalisation de votre portfolio reflète le mieux votre niveau actuel ?`,
      tip: `Gardez 2 ou 3 démonstrations prêtes à partager sur téléphone ou écran (captures, liens live ou vidéo de 60s) prouvant votre maîtrise de ${keySkills}.`
    });
  }

  // Compléter à exactement 3 questions avec des questions d'impact & adéquation au poste
  const fallbacks = [
    {
      focus: 'Prise de poste (30 jours)',
      question: `Quelles seraient vos priorités lors de votre premier mois en tant que ${title} ?`,
      tip: 'Montrez une approche structurée : 1) audit rapide des besoins, 2) quick win visible dès la 2e semaine, 3) reporting clair à la hiérarchie.'
    },
    {
      focus: 'Parcours & Autonomie',
      question: 'Comment maintenez-vous vos compétences techniques à jour face à l’évolution rapide des outils digitaux et de l’IA ?',
      tip: 'Mentionnez vos certifications, votre veille hebdomadaire et surtout comment vous appliquez immédiatement ce que vous apprenez sur de vrais projets.'
    },
    {
      focus: 'Valeur ajoutée',
      question: 'Pourquoi devrions-nous choisir votre profil plutôt qu’un candidat au parcours plus académique ?',
      tip: 'Valorisez votre polyvalence immédiate, votre vitesse d’exécution et vos preuves concrètes de résultats.'
    }
  ];

  for (const fb of fallbacks) {
    if (questions.length >= 3) break;
    questions.push(fb);
  }

  return questions.slice(0, 3);
}

/**
 * Analyse 100% locale d'un texte de CV collé par le candidat.
 * Extrait compétences, domaines, niveau de diplôme et coordonnées (nom, tél, portfolio).
 */
export function analyzeCandidateCvText(cvText = '') {
  const raw = String(cvText || '').trim();
  if (!raw) {
    return {
      skills: [],
      domains: [],
      educationLevel: 'non-precise',
      educationLabel: 'Diplôme non précisé',
      educationMode: 'bac-licence-certifs',
      contact: { fullName: '', email: '', phone: '', portfolioUrl: '' },
      summary: 'Collez le texte de votre CV pour détecter automatiquement vos compétences et domaines.'
    };
  }

  const skills = extractSkills(raw, { maxSkills: 16, includeExtra: true });
  const norm = normalizeText(raw);

  // Détection de domaines adaptée à un CV (1 mot-clé titre ou >= 2 bodyKeywords)
  const domainScores = [];
  for (const domain of DOMAIN_CATALOG) {
    let hits = 0;
    for (const kw of (domain.titleKeywords || [])) {
      if (matchesKeyword(norm, kw)) hits += 2;
    }
    for (const kw of (domain.bodyKeywords || [])) {
      if (matchesKeyword(norm, kw)) hits += 1;
    }
    if (hits >= 2) {
      domainScores.push({ id: domain.id, hits });
    }
  }
  domainScores.sort((a, b) => b.hits - a.hits);
  const domains = domainScores.slice(0, 5).map((d) => d.id);

  // Niveau d'études
  const edu = detectEducationRequirements(raw);
  let educationMode = 'bac-licence-certifs';
  if (edu.level === 'master') educationMode = 'master';
  else if (edu.level === 'sans-diplome') educationMode = 'sans-diplome';

  // Extraction des coordonnées
  const emailMatch = raw.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = raw.match(/(?:\+221|00221)[\s.-]*(?:7[05678][\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2})|\b7[05678][\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}\b|\+\d{1,3}[\s.-]*\d{2,4}[\s.-]*\d{2,4}[\s.-]*\d{2,4}/);

  const urlMatches = raw.match(/(?:https?:\/\/[^\s),;]+|(?:www\.)?(?:linkedin\.com\/in\/|github\.com\/|behance\.net\/)[^\s),;]+)/gi) || [];
  let portfolioUrl = '';
  if (urlMatches.length > 0) {
    const preferred = urlMatches.find((u) => /linkedin|github|behance|portfolio|vercel|netlify|github\.io/i.test(u)) || urlMatches[0];
    const normalizedUrl = /^https?:\/\//i.test(preferred) ? preferred : `https://${preferred}`;
    portfolioUrl = sanitizeUrl(normalizedUrl.replace(/[.,;]+$/, ''));
  }

  const fullName = extractCandidateNameFromCv(raw);

  const summary = `CV analysé : ${skills.length} compétence${skills.length > 1 ? 's' : ''} et ${domains.length} domaine${domains.length > 1 ? 's' : ''} détecté${domains.length > 1 ? 's' : ''} (${edu.label}).`;

  return {
    skills,
    domains,
    educationLevel: edu.level,
    educationLabel: edu.label,
    educationMode,
    contact: {
      fullName,
      email: emailMatch ? emailMatch[0].trim() : '',
      phone: phoneMatch ? phoneMatch[0].trim() : '',
      portfolioUrl
    },
    summary
  };
}

/**
 * Analyse instantanément une offre copiée-collée depuis Facebook, Instagram, WhatsApp ou LinkedIn.
 */
export function analyzeRawJobPost(rawText, options = {}) {
  const text = String(rawText || '').trim();
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const urlMatch = text.match(/https?:\/\/[^\s)]+/);
  const phoneMatch = text.match(/(?:\+221|00221)?\s*(?:7[05678]\s*\d{3}\s*\d{2}\s*\d{2})/);
  const deadlineMatch = text.match(/(?:date limite|avant le|jusqu'au|deadline)\s*:?\s*([^\n.,;@]+?)(?:\s+(?:à|au|sur|par|via|pour)\b|[.,;\n]|$)/i);

  const title = options.title?.trim()
    || (lines[0] && lines[0].length <= 95 ? lines[0].replace(/^[\p{Emoji}\s•\-–]+/u, '') : 'Offre détectée sur réseau social');

  const isRemote = /télétravail|teletravail|remote|à distance|a distance|full remote/i.test(text);
  const isHybrid = /hybride|hybrid/i.test(text);
  const rawDeadline = deadlineMatch ? deadlineMatch[1].trim() : null;
  const deadlineIso = parseFrenchDeadlineToIso(rawDeadline);

  const job = {
    id: `custom-${Date.now()}`,
    title,
    company: options.company?.trim() || 'Recruteur (Post Réseau Social)',
    location: options.location?.trim() || (isRemote ? 'Télétravail / Sénégal' : 'Dakar, Sénégal'),
    workMode: isRemote ? 'remote' : isHybrid ? 'hybrid' : 'onsite',
    contractType: detectContractType(text),
    source: options.source || 'Facebook / Réseau Social',
    sourceCategory: 'social',
    publishedAt: new Date().toISOString().slice(0, 10),
    deadline: rawDeadline,
    deadlineIso,
    url: sanitizeUrl(options.url || (urlMatch ? urlMatch[0] : '')),
    applyEmail: emailMatch ? emailMatch[0] : null,
    applyPhone: phoneMatch ? phoneMatch[0].trim() : null,
    description: text,
    isUserImported: true
  };

  const analysis = scoreJobForProfile(job, options.profile || DEFAULT_USER_PROFILE);
  return {
    ...job,
    domains: analysis.domains,
    skills: analysis.skills,
    educationLevel: analysis.education.level,
    educationLabel: analysis.education.label,
    certificationsAccepted: analysis.education.certificationsAccepted,
    salary: analysis.salary.display,
    experienceLevel: analysis.experience.id,
    riskLevel: analysis.risk.level,
    aiSummary: buildSmartSummary(job, analysis)
  };
}

/**
 * Filtre et trie une liste d'offres selon les critères utilisateur.
 */
export function filterAndRankJobs(jobs, filters = {}, profile = DEFAULT_USER_PROFILE, now = new Date()) {
  const {
    search = '',
    timeframe = 'all',      // 'today' | 'week' | 'month' | 'all'
    domain = 'all',
    workMode = 'all',       // 'all' | 'onsite' | 'hybrid' | 'remote' | 'international' | 'senegal'
    source = 'all',
    educationFilter = 'all', // 'all' | 'accessible' | 'no-master' | 'certifs-ok' | 'master'
    experienceFilter = 'all', // 'all' | 'stage' | 'junior' | 'confirme' | 'senior'
    onlyWithSalary = false,
    sortBy = 'priority'     // 'priority' | 'recent' | 'deadline'
  } = filters;

  const normSearch = normalizeText(search);

  const enriched = jobs.map((job) => {
    const analysis = scoreJobForProfile(job, profile, now);
    const summary = buildSmartSummary(job, analysis);
    return {
      ...job,
      _analysis: analysis,
      _summary: summary
    };
  });

  const filtered = enriched.filter((job) => {
    const { ageDays, domains, education, experience, salary } = job._analysis;

    // 1. Période (jour / semaine / mois)
    if (timeframe === 'today' && ageDays > 1) return false;
    if (timeframe === 'week' && ageDays > 7) return false;
    if (timeframe === 'month' && ageDays > 31) return false;

    // 2. Domaine
    if (domain !== 'all' && !domains.includes(domain)) return false;

    // 3. Modalité / Zone
    if (workMode === 'remote' && job.workMode !== 'remote') return false;
    if (workMode === 'hybrid' && job.workMode !== 'hybrid') return false;
    if (workMode === 'onsite' && job.workMode !== 'onsite') return false;
    if (workMode === 'international' && job.region !== 'international') return false;
    if (workMode === 'senegal' && job.region === 'international') return false;

    // 4. Source
    if (source !== 'all' && normalizeText(job.source) !== normalizeText(source)) return false;

    // 5. Diplôme / Certifications
    if (educationFilter === 'accessible' && education.level === 'master' && !education.certificationsAccepted) {
      return false;
    }
    if (educationFilter === 'no-master' && education.level === 'master') {
      return false;
    }
    if (educationFilter === 'certifs-ok' && !education.certificationsAccepted) {
      return false;
    }

    // 6. Expérience & Salaire (filtres V2 optionnels)
    if (experienceFilter !== 'all' && experience.id !== experienceFilter) {
      return false;
    }
    if (onlyWithSalary && !salary.hasSalary) {
      return false;
    }

    // 7. Recherche texte libre
    if (normSearch) {
      const haystack = normalizeText(
        `${job.title} ${job.company} ${job.location} ${job.source} ${job.description} ${(job._analysis.skills || []).join(' ')}`
      );
      const terms = normSearch.split(' ').filter(Boolean);
      if (!terms.every((t) => haystack.includes(t))) return false;
    }

    return true;
  });

  filtered.sort((a, b) => {
    if (sortBy === 'recent') {
      return new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0) || b._analysis.score - a._analysis.score;
    }
    if (sortBy === 'deadline') {
      const rankA = getDeadlineSortKey(a, now);
      const rankB = getDeadlineSortKey(b, now);
      if (rankA.bucket !== rankB.bucket) return rankA.bucket - rankB.bucket;
      if (rankA.time !== rankB.time) return rankA.time - rankB.time;
      return b._analysis.score - a._analysis.score;
    }
    // Par défaut : Score de priorité décroissant, puis fraîcheur
    return b._analysis.score - a._analysis.score || a._analysis.ageDays - b._analysis.ageDays;
  });

  return filtered;
}

/* =========================== Helpers internes =========================== */

function getDeadlineSortKey(job, now) {
  const iso = job.deadlineIso || job._analysis?.deadlineIso || parseFrenchDeadlineToIso(job.deadline, now);
  if (!iso) return { bucket: 1, time: Number.MAX_SAFE_INTEGER };
  const days = computeDaysUntilDeadline(iso, now);
  const ts = new Date(`${iso}T00:00:00Z`).getTime();
  if (days !== null && days < 0) {
    // Expirées après les offres en cours et sans date limite
    return { bucket: 2, time: -ts };
  }
  return { bucket: 0, time: ts };
}

function buildValidatedIsoDate(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  if (year < 2020 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year
    || dt.getUTCMonth() !== month - 1
    || dt.getUTCDate() !== day
  ) {
    return null;
  }
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function cleanMoneyNumber(rawNum) {
  return String(rawNum || '').trim().replace(/\s+/g, ' ');
}

function isSkillMatchedByUser(jobSkill, normUserSkills) {
  const normJob = normalizeText(jobSkill);
  const jobAliases = (SKILL_ALIAS_MAP[jobSkill] || [normJob]).map((a) => normalizeText(a));

  return normUserSkills.some((us) => {
    if (!us) return false;
    if (us === normJob) return true;
    if (jobAliases.includes(us)) return true;
    if (us.length >= 4 && (normJob.includes(us) || us.includes(normJob))) return true;
    return jobAliases.some((al) => al.length >= 4 && (al.includes(us) || us.includes(al)));
  });
}

function extractCandidateNameFromCv(raw) {
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 6);
  const forbidden = /^(?:curriculum\s*vitae|cv|resume|profil|contact|coordonnees|experience|formation|competences|objectifs?|a\s*propos)$/i;

  for (const line of lines) {
    const cleaned = line.replace(/^[•\-–|*#\s]+|[•\-–|*#\s]+$/g, '').trim();
    if (!cleaned || cleaned.length < 4 || cleaned.length > 48) continue;
    if (/@|https?:\/\/|www\.|\d/.test(cleaned)) continue;
    if (forbidden.test(normalizeText(cleaned))) continue;
    const words = cleaned.split(/\s+/);
    if (words.length >= 2 && words.length <= 4 && words.every((w) => /^[a-zA-ZÀ-ÿ'-]{2,}$/.test(w))) {
      return cleaned;
    }
  }
  return '';
}

function detectContractType(text) {
  const norm = normalizeText(text);
  if (/\bcdi\b/.test(norm)) return 'CDI';
  if (/\bcdd\b/.test(norm)) return 'CDD';
  if (/pre-embauche|preembauche/.test(norm)) return 'Stage pré-embauche';
  if (/stage|stagiaire/.test(norm)) return 'Stage';
  if (/freelance|prestation|mission|consultant/.test(norm)) return 'Freelance / Prestation';
  if (/temps partiel|part-time/.test(norm)) return 'Temps partiel';
  return 'CDI / CDD / Mission';
}

function mapEduLabel(level) {
  const map = {
    'sans-diplome': 'Compétences & Portfolio prioritaires',
    'non-precise': 'Diplôme non précisé',
    bac: 'Bac / Bac+2',
    licence: 'Licence / Bac+3',
    master: 'Master / Bac+5'
  };
  return map[level] || 'Diplôme non précisé';
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
