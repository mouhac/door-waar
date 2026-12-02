import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_USER_PROFILE,
  scoreJobForProfile,
  filterAndRankJobs,
  analyzeRawJobPost,
  sanitizeUrl,
  generateApplicationPitch
} from '../js/scoring.js';

const NOW = new Date('2026-12-02T12:00:00Z');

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
