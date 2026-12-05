import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_USER_PROFILE,
  scoreJobForProfile,
  filterAndRankJobs,
  analyzeRawJobPost,
  sanitizeUrl,
  isDirectOfferUrl,
  formatStructuredDescription,
  detectDomains,
  generateApplicationPitch,
  detectEducationRequirements,
  parseFrenchDeadlineToIso,
  computeDaysUntilDeadline,
  extractSalaryInfo,
  detectExperienceLevel,
  detectRiskSignals,
  generateInterviewQuestions,
  analyzeCandidateCvText,
  computeSkillGap
} from '../js/scoring.js';
import {
  CRM_STATUSES,
  normalizeTrackerEntry,
  updateTrackerEntry,
  needsFollowUp,
  exportTrackerToCsv,
  exportWorkspaceBackup,
  parseWorkspaceBackup
} from '../js/crm.js';

const NOW = new Date('2026-12-02T12:00:00Z');

/* ======================= 8 Tests Existants (Inchangés) ======================= */

test('Priorise une offre polyvalente accessible Bac/Licence devant un poste strict Master', () => {
  const polyJob = {
    id: 'j1',
    title: 'Community Manager, Montage Vidéo & WordPress (Polyvalent)',
    company: 'Agence Dakar',
    location: 'Dakar, Sénégal',
    region: 'senegal',
    workMode: 'hybrid',
    publishedAt: '2026-12-01',
    description: 'Gestion réseaux sociaux, montage vidéo CapCut/After Effects, site WordPress et campagnes Meta Ads. Bac/Licence + portfolio valorisé.'
  };

  const strictMasterJob = {
    id: 'j2',
    title: 'Directeur Juridique Senior',
    company: 'Banque',
    location: 'Dakar',
    region: 'senegal',
    workMode: 'onsite',
    publishedAt: '2026-11-10',
    description: 'Master 2 / Bac+5 exigé en droit bancaire avec 10 ans d expérience.'
  };

  const ranked = filterAndRankJobs([strictMasterJob, polyJob], {}, DEFAULT_USER_PROFILE, NOW);
  assert.equal(ranked[0].id, 'j1');
  assert.ok(ranked[0]._analysis.score > ranked[1]._analysis.score + 20);
  assert.equal(ranked[0]._analysis.education.certificationsAccepted, true);
});

test('Filtre correctement par période (aujourd hui / semaine / mois)', () => {
  const jobs = [
    { id: 'today', title: 'WordPress Dev', publishedAt: '2026-12-02', description: 'WordPress Dakar' },
    { id: 'week', title: 'Community Manager', publishedAt: '2026-11-28', description: 'Social media Dakar' },
    { id: 'month', title: 'Power BI Analyst', publishedAt: '2026-11-12', description: 'Excel Power BI Dakar' },
    { id: 'old', title: 'Old Job', publishedAt: '2026-09-01', description: 'Ancienne offre' }
  ];

  const todayOnly = filterAndRankJobs(jobs, { timeframe: 'today' }, DEFAULT_USER_PROFILE, NOW);
  assert.deepEqual(todayOnly.map((j) => j.id), ['today']);

  const weekOnly = filterAndRankJobs(jobs, { timeframe: 'week' }, DEFAULT_USER_PROFILE, NOW);
  assert.equal(weekOnly.length, 2);

  const monthOnly = filterAndRankJobs(jobs, { timeframe: 'month' }, DEFAULT_USER_PROFILE, NOW);
  assert.equal(monthOnly.length, 3);
});

test('Extrait email, téléphone, compétences et score depuis un post Facebook/WhatsApp brut', () => {
  const rawFacebookPost = `URGENT : École à Dakar recrute un Community Manager & Webmaster WordPress
Nous cherchons un profil polyvalent (Bac+2 / Licence ou certifications) pour gérer Facebook, TikTok, montage vidéo CapCut et le site WordPress.
Envoyez votre CV avant le 15 décembre 2026 à recrutement@ecole-dakar.sn ou WhatsApp +221 77 123 45 67.`;

  const analyzed = analyzeRawJobPost(rawFacebookPost, { source: 'Facebook' });
  assert.equal(analyzed.applyEmail, 'recrutement@ecole-dakar.sn');
  assert.match(analyzed.applyPhone, /77 123 45 67/);
  assert.ok(analyzed.skills.includes('WordPress'));
  assert.ok(analyzed.skills.includes('Community Management'));
  assert.equal(analyzed.certificationsAccepted, true);
  assert.ok(analyzed.aiSummary.length > 30);
});

test('Sanitise les URLs contre les injections XSS (javascript: / data:)', () => {
  assert.equal(sanitizeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeUrl('https://www.expat-dakar.com/emploi'), 'https://www.expat-dakar.com/emploi');
  assert.equal(sanitizeUrl('mailto:recrutement@iliosgroupe.com'), 'mailto:recrutement@iliosgroupe.com');
});

test('Génère un pitch de candidature personnalisé cohérent', () => {
  const job = {
    title: 'Développeur Automatisation IA & WordPress',
    company: 'Agence Digital Dakar',
    description: 'Automatisation n8n, WordPress et Power BI'
  };
  const analysis = scoreJobForProfile(job, DEFAULT_USER_PROFILE, NOW);
  const pitch = generateApplicationPitch(job, analysis, DEFAULT_USER_PROFILE);
  assert.match(pitch, /Agence Digital Dakar/);
  assert.match(pitch, /Développeur Automatisation IA & WordPress/);
});

test('Rejette les pages d accueil génériques et accepte uniquement les vrais liens directs d offre', () => {
  assert.equal(isDirectOfferUrl('https://senjob.com/'), false);
  assert.equal(isDirectOfferUrl('https://www.expat-dakar.com/emploi'), false);
  assert.equal(isDirectOfferUrl('https://www.expat-dakar.com/emploi-informatique'), false);
  assert.equal(isDirectOfferUrl('https://www.emploidakar.com/'), false);
  assert.equal(isDirectOfferUrl('https://sn.coinafrique.com/categorie/offres-demploi'), false);

  assert.equal(isDirectOfferUrl('https://senjob.com/jobseekers/expert-informatique-web-designer_e_165097.html'), true);
  assert.equal(isDirectOfferUrl('https://www.expat-dakar.com/annonce/offre-demploi-webmaster-6874061'), true);
  assert.equal(isDirectOfferUrl('https://sn.coinafrique.com/annonce/offres-demploi/community-manager-5947984'), true);
});

test('Structure une description brute en paragraphes aérés et puces lisibles', () => {
  const raw = 'Entreprise basée à Dakar recrute un profil polyvalent. Missions : - Gérer les réseaux sociaux - Créer des sites WordPress. Profil : Bac+2 ou certifications pratiques.';
  const res = formatStructuredDescription(raw);
  assert.ok(res.paragraphs.length >= 2);
  assert.ok(res.bullets.length >= 2);
});

test('Classe chaque catégorie avec précision sans faux positifs (ex: IA ne capture pas une offre comptable ou commerciale)', () => {
  const comptable = detectDomains(
    'Personnel Comptable (Dakar)',
    'Formation Bac+3 en comptabilité. Déposez votre CV sur notre site web pour make a difference.'
  );
  assert.equal(comptable.includes('ia-automatisation'), false);
  assert.equal(comptable.includes('wordpress-web'), false);
  assert.equal(comptable.includes('dev-apps'), false);

  const iaJob = detectDomains(
    'Senior AI Engineer & Automatisation n8n',
    'Conception d agents IA, LLM, RAG et automatisation des processus.'
  );
  assert.equal(iaJob.includes('ia-automatisation'), true);

  const wpJob = detectDomains(
    'Webmaster WordPress & SEO',
    'Administration WordPress, Elementor, WooCommerce et référencement naturel.'
  );
  assert.equal(wpJob.includes('wordpress-web'), true);
  assert.equal(wpJob.includes('ia-automatisation'), false);
});

/* ======================= Nouveaux Tests Lot 3 (Scoring V2 & NLP) ======================= */

test('Parse les dates limites françaises et trie correctement par deadline', () => {
  assert.equal(parseFrenchDeadlineToIso('15 décembre 2026', NOW), '2026-12-15');
  assert.equal(parseFrenchDeadlineToIso('31/12/2026', NOW), '2026-12-31');
  assert.equal(parseFrenchDeadlineToIso('2026-12-20', NOW), '2026-12-20');
  assert.equal(parseFrenchDeadlineToIso('10 janv. 2027', NOW), '2027-01-10');
  assert.equal(parseFrenchDeadlineToIso('1er mars 2027', NOW), '2027-03-01');
  assert.equal(parseFrenchDeadlineToIso('31 février 2026', NOW), null);
  assert.equal(parseFrenchDeadlineToIso('Dès que possible', NOW), null);

  assert.equal(computeDaysUntilDeadline('2026-12-12', NOW), 10);
  assert.equal(computeDaysUntilDeadline('2026-12-02', NOW), 0);
  assert.equal(computeDaysUntilDeadline('2026-11-28', NOW), -4);
  assert.equal(computeDaysUntilDeadline(null, NOW), null);

  const jobs = [
    { id: 'nodate', title: 'Webmaster WordPress', publishedAt: '2026-12-01', description: 'WordPress Dakar' },
    { id: 'late', title: 'Community Manager', publishedAt: '2026-12-01', deadline: '20 décembre 2026', description: 'Social Media Dakar' },
    { id: 'soon', title: 'Monteur Vidéo', publishedAt: '2026-12-01', deadline: '06/12/2026', description: 'Montage vidéo Dakar' },
    { id: 'expired', title: 'Analyst Power BI', publishedAt: '2026-11-10', deadlineIso: '2026-11-25', description: 'Power BI Dakar' }
  ];

  const sorted = filterAndRankJobs(jobs, { sortBy: 'deadline' }, DEFAULT_USER_PROFILE, NOW);
  assert.deepEqual(sorted.map((j) => j.id), ['soon', 'late', 'nodate', 'expired']);
});

test('Extrait correctement les informations de salaire (FCFA/XOF/EUR/USD/rémunéré/indemnité)', () => {
  const fcfaRange = extractSalaryInfo('Salaire proposé : 250 000 - 400 000 FCFA net mensuel.');
  assert.equal(fcfaRange.hasSalary, true);
  assert.match(fcfaRange.display, /250 000.*400 000.*FCFA/);

  const xofSingle = extractSalaryInfo('Rémunération : 350 000 XOF par mois');
  assert.equal(xofSingle.hasSalary, true);
  assert.match(xofSingle.display, /350 000 FCFA/);

  const eur = extractSalaryInfo('Budget mensuel 1 800 € en remote');
  assert.equal(eur.hasSalary, true);
  assert.match(eur.display, /1 800 €/);

  const usd = extractSalaryInfo('Compensation: $2,000 - $3,000 USD per month');
  assert.equal(usd.hasSalary, true);
  assert.match(usd.display, /\$2,000/);

  const remun = extractSalaryInfo('Stage rémunéré de 6 mois à Dakar.');
  assert.equal(remun.hasSalary, true);
  assert.equal(remun.display, 'Rémunéré');

  const indem = extractSalaryInfo('Une indemnité de stage mensuelle est prévue.');
  assert.equal(indem.hasSalary, true);
  assert.equal(indem.display, 'Indemnité prévue');

  const nonRemun = extractSalaryInfo('Stage non rémunéré de découverte.');
  assert.equal(nonRemun.hasSalary, false);

  const empty = extractSalaryInfo('Poste basé à Dakar, CDI.');
  assert.equal(empty.hasSalary, false);
  assert.equal(empty.display, null);
});

test('Détecte avec précision le niveau d expérience requis', () => {
  assert.equal(detectExperienceLevel('Stage pré-embauche Community Manager Dakar').id, 'stage');
  assert.equal(detectExperienceLevel('Développeur Junior (0 à 2 ans d expérience, débutant accepté)').id, 'junior');
  assert.equal(detectExperienceLevel('Profil confirmé avec 3 à 5 ans d expérience en Power BI').id, 'confirme');
  assert.equal(detectExperienceLevel('Senior Software Engineer, minimum 6 ans d expérience').id, 'senior');
  assert.equal(detectExperienceLevel('Poste polyvalent à Dakar au sein de notre agence').id, 'non-precise');
});

test('Détecte les signaux de vigilance anti-arnaques sans faux positifs sur une offre légitime', () => {
  const feesScam = detectRiskSignals({
    title: 'Recrutement urgent assistants',
    company: 'Cabinet Express',
    description: 'Envoyez votre CV avec 15 000 FCFA de frais de dossier via Wave pour valider votre candidature.'
  });
  assert.equal(feesScam.level, 'caution');
  assert.ok(feesScam.flags.length >= 2);

  const quickGainScam = detectRiskSignals({
    title: 'Travail à domicile',
    company: 'Opportunité',
    description: 'Gain rapide : gagnez 500 000 FCFA par semaine sans expérience depuis votre téléphone !'
  });
  assert.equal(quickGainScam.level, 'caution');
  assert.ok(quickGainScam.flags.length >= 1);

  const vagueWhatsapp = detectRiskSignals({
    title: 'On recrute vite',
    company: 'Recruteur',
    applyEmail: 'recruteur221@gmail.com',
    applyPhone: '+221 77 000 00 00',
    description: 'Poste urgent à Dakar, contactez-nous sur WhatsApp.'
  });
  assert.equal(vagueWhatsapp.level, 'caution');

  const safeOffer = detectRiskSignals({
    title: 'Webmaster WordPress & SEO',
    company: 'Agence Teranga Digital',
    url: 'https://www.expat-dakar.com/annonce/offre-demploi-webmaster-6874061',
    description: 'Nous recherchons un webmaster WordPress autonome pour la refonte de sites vitrines et WooCommerce à Dakar. CDI, environnement collaboratif, portfolio apprécié.'
  });
  assert.equal(safeOffer.level, 'safe');
  assert.deepEqual(safeOffer.flags, []);
});

test('Génère les pitchs multi-formats (Email, WhatsApp, LinkedIn < 290 car.) et 3 questions d entretien', () => {
  const job = {
    title: 'Responsable Automatisation IA, WordPress & Community Management Senior',
    company: 'Teranga Innovation Studio Dakar',
    description: 'Automatisation n8n, WordPress, Elementor, Social Media et reporting KPI.'
  };
  const profileWithIdentity = {
    ...DEFAULT_USER_PROFILE,
    fullName: 'Mouhamadou Diallo',
    phone: '+221 77 555 44 33',
    portfolioUrl: 'https://portfolio.mouhamadou.sn'
  };
  const analysis = scoreJobForProfile(job, profileWithIdentity, NOW);

  const emailPitch = generateApplicationPitch(job, analysis, profileWithIdentity, 'email');
  assert.match(emailPitch, /^Objet : Candidature/);
  assert.match(emailPitch, /Mouhamadou Diallo/);
  assert.match(emailPitch, /\+221 77 555 44 33/);
  assert.match(emailPitch, /https:\/\/portfolio\.mouhamadou\.sn/);

  const whatsappPitch = generateApplicationPitch(job, analysis, profileWithIdentity, 'whatsapp');
  const waLines = whatsappPitch.split('\n').filter(Boolean);
  assert.ok(waLines.length >= 3 && waLines.length <= 5);
  assert.match(whatsappPitch, /Mouhamadou Diallo/);

  const linkedinPitch = generateApplicationPitch(job, analysis, profileWithIdentity, 'linkedin');
  assert.ok(linkedinPitch.length > 50 && linkedinPitch.length < 290, `LinkedIn note trop longue (${linkedinPitch.length})`);

  const fallbackPitch = generateApplicationPitch(job, analysis, DEFAULT_USER_PROFILE, 'email');
  assert.match(fallbackPitch, /\[Votre Prénom & Nom\]/);

  const questions = generateInterviewQuestions(job, analysis);
  assert.equal(questions.length, 3);
  for (const q of questions) {
    assert.ok(q.question.length > 20);
    assert.ok(q.tip.length > 20);
    assert.ok(q.focus.length > 3);
  }
});

test('Analyse un texte de CV en local et calcule le Skill Gap (matched/missing/matchRatio)', () => {
  const sampleCv = `Aminata Ndiaye
Community Manager & Webmaster WordPress — Dakar, Sénégal
Email : aminata.ndiaye@example.sn | Tél : +221 77 888 99 00
Portfolio : https://linkedin.com/in/aminata-ndiaye-digital

Profil : Titulaire d'une Licence en Communication Digitale et certifiée en IA Générative.
Compétences : WordPress, Elementor, SEO, Community Management, TikTok, Montage Vidéo, CapCut, Canva, Excel, Power BI, n8n.`;

  const cv = analyzeCandidateCvText(sampleCv);
  assert.equal(cv.contact.fullName, 'Aminata Ndiaye');
  assert.equal(cv.contact.email, 'aminata.ndiaye@example.sn');
  assert.match(cv.contact.phone, /77 888 99 00/);
  assert.equal(cv.contact.portfolioUrl, 'https://linkedin.com/in/aminata-ndiaye-digital');
  assert.equal(cv.educationLevel, 'licence');
  assert.equal(cv.educationMode, 'bac-licence-certifs');
  assert.ok(cv.skills.includes('WordPress'));
  assert.ok(cv.skills.includes('Power BI'));
  assert.ok(cv.domains.includes('wordpress-web'));
  assert.ok(cv.domains.includes('community-social'));

  const gap = computeSkillGap(
    ['WordPress', 'Community Management', 'IA Générative', 'React', 'SQL'],
    ['WordPress', 'Community Manager', 'IA', 'Excel']
  );
  assert.deepEqual(gap.matched, ['WordPress', 'Community Management', 'IA Générative']);
  assert.deepEqual(gap.missing, ['React', 'SQL']);
  assert.equal(gap.matchRatio, 0.6);
});

test('Calibre correctement non-precise vs sans-diplome, l étalement des scores et hfSemanticMatch', () => {
  const eduNone = detectEducationRequirements('Webmaster WordPress basé à Dakar pour la gestion quotidienne du site.');
  assert.equal(eduNone.level, 'non-precise');
  assert.equal(eduNone.label, 'Diplôme non précisé');
  assert.equal(eduNone.certificationsAccepted, true);

  const eduOpen = detectEducationRequirements('Webmaster WordPress basé à Dakar. Profil autodidacte avec portfolio et certifications valorisées.');
  assert.equal(eduOpen.level, 'sans-diplome');

  const jobUnstated = {
    id: 'u1',
    title: 'Webmaster WordPress',
    location: 'Dakar',
    workMode: 'onsite',
    publishedAt: '2026-12-01',
    description: 'Administration de site WordPress et WooCommerce à Dakar.'
  };
  const jobExplicitOpen = {
    ...jobUnstated,
    id: 'u2',
    description: 'Administration de site WordPress et WooCommerce à Dakar. Portfolio et certifications acceptées, sans diplôme exigé.'
  };
  const aUnstated = scoreJobForProfile(jobUnstated, DEFAULT_USER_PROFILE, NOW);
  const aExplicit = scoreJobForProfile(jobExplicitOpen, DEFAULT_USER_PROFILE, NOW);
  assert.ok(aExplicit.breakdown.diplomaFit > aUnstated.breakdown.diplomaFit);

  // Vérification de l'étalement (Top 85-97%, Good 65-82%, Off-target < 58%)
  const topJob = {
    id: 'top',
    title: 'Community Manager, Montage Vidéo & WordPress (Polyvalent)',
    location: 'Dakar, Sénégal',
    workMode: 'hybrid',
    publishedAt: '2026-12-01',
    description: 'Réseaux sociaux, montage vidéo After Effects, WordPress, automatisation IA et Power BI. Bac+2 / portfolio valorisé. Salaire 350 000 FCFA.'
  };
  const goodJob = {
    id: 'good',
    title: 'Webmaster WordPress & SEO',
    location: 'Dakar, Sénégal',
    workMode: 'onsite',
    publishedAt: '2026-11-27',
    description: 'Gestion du site WordPress, Elementor, SEO et campagnes publicité digitale.'
  };
  const weakJob = {
    id: 'weak',
    title: 'Comptable Trésorerie',
    location: 'Dakar, Sénégal',
    workMode: 'onsite',
    publishedAt: '2026-11-20',
    description: 'Tenue comptable SYSCOHADA, déclarations fiscales et rapprochements bancaires. Licence comptabilité.'
  };

  const sTop = scoreJobForProfile(topJob, DEFAULT_USER_PROFILE, NOW).score;
  const sGood = scoreJobForProfile(goodJob, DEFAULT_USER_PROFILE, NOW).score;
  const sWeak = scoreJobForProfile(weakJob, DEFAULT_USER_PROFILE, NOW).score;
  assert.ok(sTop >= 85 && sTop <= 97, `Top score attendu 85-97, reçu ${sTop}`);
  assert.ok(sGood >= 65 && sGood <= 82, `Good score attendu 65-82, reçu ${sGood}`);
  assert.ok(sWeak < 58, `Weak score attendu <58, reçu ${sWeak}`);

  // Intégration hfSemanticMatch (0-100)
  const hfHigh = scoreJobForProfile({ ...goodJob, hfSemanticMatch: 94 }, DEFAULT_USER_PROFILE, NOW);
  const hfLow = scoreJobForProfile({ ...goodJob, hfSemanticMatch: 18 }, DEFAULT_USER_PROFILE, NOW);
  assert.equal(hfHigh.breakdown.semanticMatch, 94);
  assert.equal(hfLow.breakdown.semanticMatch, 18);
  assert.ok(hfHigh.score > hfLow.score + 10);
});

/* ======================= Tests Mini-CRM & Espace Candidat (js/crm.js) ======================= */

test('CRM : statuts ordonnés, migration legacy v2 et détection relance J+5', () => {
  assert.deepEqual(
    CRM_STATUSES.map((s) => s.id),
    ['none', 'saved', 'applied', 'interview', 'followup', 'offer', 'rejected']
  );

  // Migration transparente des entrées legacy doorwaar_tracker_v2
  const legSaved = normalizeTrackerEntry({ saved: true, applied: false });
  assert.equal(legSaved.status, 'saved');
  assert.equal(legSaved.saved, true);
  assert.equal(legSaved.applied, false);
  assert.equal(legSaved.notes, '');
  assert.equal(legSaved.hidden, false);

  const legApplied = normalizeTrackerEntry({ saved: true, applied: true });
  assert.equal(legApplied.status, 'applied');
  assert.equal(legApplied.saved, true);
  assert.equal(legApplied.applied, true);

  // Transition via updateTrackerEntry
  const applied = updateTrackerEntry(legSaved, { status: 'applied', notes: 'CV envoyé par email' }, NOW);
  assert.equal(applied.status, 'applied');
  assert.equal(applied.appliedAt, '2026-12-02');
  assert.equal(applied.notes, 'CV envoyé par email');

  // Relance J+5
  assert.equal(needsFollowUp({ status: 'applied', appliedAt: '2026-11-28' }, NOW), false); // J+4
  assert.equal(needsFollowUp({ status: 'applied', appliedAt: '2026-11-27' }, NOW), true);  // J+5
  assert.equal(needsFollowUp({ status: 'applied', appliedAt: '2026-11-20' }, NOW), true);  // J+12
  assert.equal(needsFollowUp({ status: 'interview', appliedAt: '2026-11-20' }, NOW), false);
  assert.equal(needsFollowUp({ status: 'saved', appliedAt: '2026-11-20' }, NOW), false);
});

test('CRM : export CSV RFC-4180 avec BOM UTF-8 et sauvegarde/restauration JSON complète', () => {
  const jobs = [
    {
      id: 'job-1',
      title: 'Webmaster "WordPress", SEO',
      company: 'Agence Dakar',
      source: 'Expat-Dakar',
      url: 'https://www.expat-dakar.com/annonce/webmaster-123456',
      _analysis: { score: 89 }
    },
    {
      id: 'job-2',
      title: 'Offre non suivie',
      company: 'Autre',
      source: 'Senjob',
      url: 'https://senjob.com/jobseekers/test_e_12345.html',
      _analysis: { score: 62 }
    }
  ];

  const tracker = {
    'job-1': {
      status: 'interview',
      saved: true,
      applied: true,
      appliedAt: '2026-11-25',
      notes: 'Entretien prévu lundi,\npréparer démo portfolio'
    },
    'job-2': { status: 'none', saved: false, applied: false }
  };

  const csv = exportTrackerToCsv(jobs, tracker, { baseUrl: 'https://doorwaar.sn/' });
  assert.ok(csv.startsWith('\uFEFF'), 'BOM UTF-8 requis pour Excel');
  assert.match(csv, /Titre,Entreprise,Statut,Score,Source,Date candidature,Notes,Permalien,Lien direct/);
  assert.match(csv, /"Webmaster ""WordPress"", SEO"/);
  assert.match(csv, /Entretien/);
  assert.match(csv, /89%/);
  assert.match(csv, /"Entretien prévu lundi,\npréparer démo portfolio"/);
  assert.match(csv, /https:\/\/doorwaar\.sn\/#offre=job-1/);
  assert.equal(csv.includes('Offre non suivie'), false);

  // Round-trip JSON backup
  const backupJson = exportWorkspaceBackup({
    profile: {
      ...DEFAULT_USER_PROFILE,
      fullName: 'Awa Sarr',
      phone: '+221 78 111 22 33',
      portfolioUrl: 'https://awasarr.sn'
    },
    tracker,
    importedJobs: [
      { id: 'custom-1', title: 'CM Freelance', url: 'https://example.com/offre-1' },
      { id: 'custom-xss', title: 'Test XSS', url: 'javascript:alert(1)' }
    ]
  });

  const restored = parseWorkspaceBackup(backupJson);
  assert.equal(restored.profile.fullName, 'Awa Sarr');
  assert.equal(restored.profile.phone, '+221 78 111 22 33');
  assert.equal(restored.profile.portfolioUrl, 'https://awasarr.sn');
  assert.equal(restored.tracker['job-1'].status, 'interview');
  assert.equal(restored.importedJobs.length, 2);
  assert.equal(restored.importedJobs[1].url, '');

  // Rejet des sauvegardes invalides
  assert.throws(() => parseWorkspaceBackup('not json'), /JSON invalide/i);
  assert.throws(() => parseWorkspaceBackup(JSON.stringify({ schema: 'other', version: 2 })), /sauvegarde Door Waar valide/i);
});
