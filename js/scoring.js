/**
 * Door Waar — Moteur d'analyse NLP, de scoring par priorité et de filtrage
 * Partagé entre l'application Web (frontend) et le bot d'agrégation (Node.js).
 * Zéro dépendance externe, 100% déterministe avec enrichissement IA optionnel.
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
    // Rejeter la racine du site ("") ou les chemins génériques de listing/catégorie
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
    if (/^\/emploi-[a-z-]+$/.test(p)) return false; // page catégorie Expat-Dakar
    return p.length >= 6;
  } catch {
    return false;
  }
}

function matchesKeyword(normText, rawKw) {
  const nkw = normalizeText(rawKw);
  if (!nkw) return false;
  // Bornes de mots strictes pour éviter les faux positifs par sous-chaîne
  const boundaryPattern = `(^|[^a-z0-9])${escapeRegExp(nkw)}([^a-z0-9]|$)`;
  return new RegExp(boundaryPattern, 'i').test(normText);
}

/**
 * Détecte avec haute précision les domaines spécifiques d'une offre.
 * Recalcule toujours proprement depuis le titre + description (ne reprend jamais
 * d'anciennes catégories bruitées) :
 *  - Un mot-clé de poste dans le TITRE (+4 pts) qualifie immédiatement le domaine.
 *  - Dans la DESCRIPTION seule, il faut au moins 2 signaux distincts (+2 pts chacun => >= 4 pts)
 *    pour éviter les faux positifs isolés (ex: mention "site web" ou "Excel" en bas de page).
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

  // Trier par pertinence décroissante (les correspondances titre en premier)
  scored.sort((a, b) => (Number(b.titleHit) - Number(a.titleHit)) || (b.score - a.score));

  // Conserver au maximum les 3 domaines les plus fidèles au poste
  return scored.slice(0, 3).map((s) => s.id);
}

/**
 * Détecte les compétences clés mentionnées dans l'offre.
 */
export function extractSkills(text = '') {
  const skillBank = [
    'WordPress', 'WooCommerce', 'Elementor', 'SEO',
    'Community Management', 'Social Media', 'TikTok', 'Instagram', 'Meta Ads', 'Publicité digitale',
    'Montage Vidéo', 'After Effects', 'Motion Design', 'Premiere Pro', 'CapCut', 'Canva',
    'IA Générative', 'ChatGPT / LLM', 'Automatisation', 'n8n', 'Make', 'Zapier', 'Python',
    'Excel avancé', 'Power BI', 'Power Platform', 'SQL', 'Data Analytics',
    'Développement Web', 'Applications Mobiles', 'JavaScript', 'React', 'PHP / Laravel',
    'Graphisme', 'Polyvalence', 'Reporting KPI', 'E-commerce'
  ];

  const norm = normalizeText(text);
  const found = [];

  const aliasMap = {
    'ChatGPT / LLM': ['chatgpt', 'llm', 'claude', 'openai', 'rag', 'prompt'],
    'IA Générative': ['ia generative', 'intelligence artificielle', 'generative ai', 'outils ia', 'contenu ia'],
    'Community Management': ['community manager', 'community management', 'animation des reseaux', 'moderation'],
    'Social Media': ['social media', 'reseaux sociaux', 'calendrier editorial'],
    'Montage Vidéo': ['montage video', 'monteur video', 'reels', 'shorts', 'video'],
    'Publicité digitale': ['publicite', 'meta ads', 'facebook ads', 'campagnes sponsorisees', 'ads'],
    'Excel avancé': ['excel', 'tableur', 'bureautique'],
    'Développement Web': ['developpeur web', 'webmaster', 'site web', 'html', 'css'],
    'Applications Mobiles': ['application mobile', 'app mobile', 'flutter', 'react native'],
    'PHP / Laravel': ['php', 'laravel'],
    'Polyvalence': ['polyvalent', 'polyvalente', 'multitache', 'appui aux programmes'],
    'Reporting KPI': ['kpi', 'reporting', 'tableau de bord', 'tableaux de bord']
  };

  for (const skill of skillBank) {
    const aliases = aliasMap[skill] || [normalizeText(skill)];
    const matched = aliases.some((a) => {
      const na = normalizeText(a);
      if (na.length <= 3) {
        return new RegExp(`(^|[^a-z0-9])${escapeRegExp(na)}([^a-z0-9]|$)`).test(norm);
      }
      return norm.includes(na);
    });
    if (matched) found.push(skill);
  }

  return found.slice(0, 8);
}

/**
 * Détecte le niveau de diplôme exigé et si les certifications/portfolio compensent.
 */
export function detectEducationRequirements(text = '') {
  const norm = normalizeText(text);

  const portfolioOrCertifs =
    /portfolio|certif|experience pratique|realisation|projets concrets|autodidacte|competences prime|preuve|behance|github|reel|demo|prestation|freelance|stage/.test(norm);

  if (/bac\s*\+\s*5|master\s*2|ingenieur\s+diplome|doctorat|phd/.test(norm)) {
    return {
      level: 'master',
      label: 'Master / Bac+5',
      certificationsAccepted: portfolioOrCertifs,
      diplomaStrict: !portfolioOrCertifs
    };
  }
  if (/bac\s*\+\s*3|bac\s*\+\s*4|licence|bachelor/.test(norm)) {
    return {
      level: 'licence',
      label: 'Licence / Bac+3',
      certificationsAccepted: true,
      diplomaStrict: false
    };
  }
  if (/bac\s*\+\s*2|bts|dut|baccalaureat|niveau bac/.test(norm)) {
    return {
      level: 'bac',
      label: 'Bac / Bac+2',
      certificationsAccepted: true,
      diplomaStrict: false
    };
  }
  return {
    level: 'sans-diplome',
    label: 'Compétences & Portfolio prioritaires',
    certificationsAccepted: true,
    diplomaStrict: false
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
 * Calcule le score de priorité (0 à 100) et explique les raisons du classement.
 */
export function scoreJobForProfile(job, profile = DEFAULT_USER_PROFILE, now = new Date()) {
  const domains = detectDomains(job.title, job.description);
  const skills = job.skills && job.skills.length > 0
    ? job.skills
    : extractSkills(`${job.title} ${job.description}`);

  const edu = job.educationLevel
    ? {
        level: job.educationLevel,
        label: job.educationLabel || mapEduLabel(job.educationLevel),
        certificationsAccepted: job.certificationsAccepted ?? true,
        diplomaStrict: job.diplomaStrict ?? (job.educationLevel === 'master' && !job.certificationsAccepted)
      }
    : detectEducationRequirements(`${job.title} ${job.description}`);

  // 1. Adéquation Domaines & Compétences (max 42 pts)
  const selectedDomains = new Set(profile.selectedDomains || []);
  const matchingDomains = domains.filter((d) => selectedDomains.has(d));
  let domainScore = 0;
  if (selectedDomains.size === 0) {
    domainScore = 24;
  } else if (matchingDomains.length >= 2) {
    domainScore = 34; // Bonus polyvalence multi-domaines!
  } else if (matchingDomains.length === 1) {
    domainScore = 26;
  } else {
    domainScore = 6;
  }

  // Bonus mots-clés custom du profil (max 10 pts)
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
  const skillBonus = Math.min(12, customHits * 3);

  // 2. Accessibilité Diplôme / Certifications (max 24 pts)
  let eduScore = 18;
  const mode = profile.educationMode || 'bac-licence-certifs';
  if (mode === 'bac-licence-certifs' || mode === 'sans-diplome') {
    if (edu.level === 'sans-diplome' || edu.level === 'bac') {
      eduScore = 24;
    } else if (edu.level === 'licence') {
      eduScore = edu.certificationsAccepted ? 22 : 17;
    } else if (edu.level === 'master') {
      // Pénalise les offres strictement Bac+5, mais garde un bon score si portfolio/certifs valorisés
      eduScore = edu.certificationsAccepted ? 13 : 5;
    }
  } else if (mode === 'master') {
    eduScore = 22;
  }

  if (profile.prioritizeCertifications && edu.certificationsAccepted) {
    eduScore = Math.min(24, eduScore + 2);
  }

  // 3. Fraîcheur de l'offre (max 18 pts)
  const ageDays = getJobAgeDays(job.publishedAt, now);
  let freshnessScore = 6;
  if (ageDays <= 1) freshnessScore = 18;
  else if (ageDays <= 3) freshnessScore = 16;
  else if (ageDays <= 7) freshnessScore = 14;
  else if (ageDays <= 14) freshnessScore = 10;
  else if (ageDays <= 30) freshnessScore = 7;

  // 4. Bonus Polyvalence & Accessibilité géographique (max 12 pts)
  let contextScore = 6;
  if (profile.prioritizePolyvalence && (matchingDomains.length >= 2 || /polyvalent|crea|multi|couteau suisse|pme|agence/.test(fullNorm))) {
    contextScore += 4;
  }
  if (job.workMode === 'remote' || job.workMode === 'hybrid' || /dakar|senegal/.test(normalizeText(job.location))) {
    contextScore += 2;
  }

  // Score total borné 0-100
  const totalScore = Math.max(12, Math.min(99, Math.round(domainScore + skillBonus + eduScore + freshnessScore + contextScore)));

  let tier = { id: 'explore', label: 'À explorer', badgeClass: 'tier-explore', icon: 'bookmark-simple' };
  if (totalScore >= 84) {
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
  if (edu.level === 'sans-diplome' || edu.level === 'bac' || edu.level === 'licence') {
    reasons.push(`Accessible avec Bac/Licence & certifications (${edu.label})`);
  } else if (edu.certificationsAccepted) {
    reasons.push('Demande Bac+5 mais ouvert aux profils pratiques & portfolio solide');
  } else {
    reasons.push('Diplôme Bac+5 exigé — à tenter avec un portfolio percutant');
  }
  if (ageDays <= 3) {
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
    ageDays,
    reasons: reasons.slice(0, 3),
    breakdown: {
      domainAndSkills: Math.min(46, domainScore + skillBonus),
      diplomaFit: eduScore,
      freshness: freshnessScore,
      versatilityAndMode: contextScore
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

  // Extraire les 2 à 3 premières phrases riches de sens (sans couper trop court)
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

  // Insérer des sauts de ligne propres devant les rubriques fréquentes d'annonces francophones
  text = text.replace(
    /\s+(?=(?:Missions principales|Missions|Vos missions|Responsabilités|Profil recherché|Profil|Compétences requises|Compétences|Qualifications|Conditions|Avantages|Pour postuler|Candidature|Lieu|Contrat)\s*:)/gi,
    '\n\n'
  );

  // Transformer les tirets ou puces en sauts de ligne lisibles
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
      // Découper les très longs paragraphes par groupes de 2 phrases pour aérer la lecture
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
 * Génère un message court de candidature personnalisé (Email / WhatsApp / LinkedIn).
 */
export function generateApplicationPitch(job, analysis, candidateContext = {}) {
  const candidateSkills = candidateContext.customSkills?.slice(0, 5).join(', ')
    || 'IA & Automatisation, WordPress, Montage Vidéo / Motion Design, Social Media et Power BI / Excel';

  const matchedSkills = (analysis.skills || []).slice(0, 4).join(', ') || 'polyvalence digitale';
  const greeting = job.company && !/confidentiel|entreprise locale|société de la place/i.test(job.company)
    ? `Bonjour l'équipe ${job.company},`
    : 'Bonjour Madame, Monsieur,';

  return `${greeting}

Votre offre pour le poste de "${job.title}" a retenu toute mon attention. Profil résolument polyvalent et orienté résultats (formé en IA, développement d'applications, WordPress, création de contenu/montage vidéo et analyse de données), je maîtrise directement les leviers recherchés : ${matchedSkills}.

Au-delà de mes certifications, j'ai déjà conçu des solutions concrètes (applications dopées à l'IA, sites WordPress complets, campagnes digitales, montages vidéo et automatisations) qui me permettent d'être opérationnel immédiatement et d'apporter une vraie valeur ajoutée à votre équipe.

Vous trouverez ci-joint mon CV ainsi que des exemples concrets de mes réalisations (${candidateSkills}). Je suis disponible dès maintenant pour un échange rapide ou un test pratique.

Bien cordialement,
[Ton Prénom & Nom]
[Ton Téléphone / WhatsApp] — [Lien Portfolio / LinkedIn]`;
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
    deadline: deadlineMatch ? deadlineMatch[1].trim() : null,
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
    workMode = 'all',       // 'all' | 'onsite' | 'hybrid' | 'remote' | 'international'
    source = 'all',
    educationFilter = 'all', // 'all' | 'accessible' | 'certifs-ok' | 'master'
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
    const { ageDays, domains, education } = job._analysis;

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

    // 6. Recherche texte libre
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
      const da = a.deadlineIso ? new Date(a.deadlineIso).getTime() : Number.MAX_SAFE_INTEGER;
      const db = b.deadlineIso ? new Date(b.deadlineIso).getTime() : Number.MAX_SAFE_INTEGER;
      return da - db || b._analysis.score - a._analysis.score;
    }
    // Par défaut : Score de priorité décroissant, puis fraîcheur
    return b._analysis.score - a._analysis.score || a._analysis.ageDays - b._analysis.ageDays;
  });

  return filtered;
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
    bac: 'Bac / Bac+2',
    licence: 'Licence / Bac+3',
    master: 'Master / Bac+5'
  };
  return map[level] || 'Tous niveaux';
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
