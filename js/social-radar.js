/**
 * Door Waar — Générateur de requêtes intelligentes Multi-Plateformes (V3 Universel)
 * Met les 4 portails prioritaires du Sénégal en tête, suivis des réseaux sociaux et de LinkedIn,
 * adaptés dynamiquement au métier recherché, aux secteurs sélectionnés et à la ville cible.
 */

import { DOMAIN_CATALOG } from './scoring.js';

const UNIVERSAL_QUERY = 'emploi OR recrutement OR poste';

function resolveRadarTerms({ query = '', targetRole = '', selectedDomains = [] }) {
  const cleanQuery = String(query || '').trim();
  if (cleanQuery) {
    return { boolTerm: cleanQuery, simpleTerm: cleanQuery, hasSpecific: true };
  }

  const cleanRole = String(targetRole || '').trim();
  if (cleanRole) {
    return { boolTerm: cleanRole, simpleTerm: cleanRole, hasSpecific: true };
  }

  const validDomains = Array.isArray(selectedDomains)
    ? selectedDomains
      .map((id) => DOMAIN_CATALOG.find((d) => d.id === id))
      .filter(Boolean)
    : [];

  if (validDomains.length >= 1 && validDomains.length <= 2) {
    const labels = validDomains.map((d) => d.shortLabel.replace(/\s*&\s*/g, ' ').trim());
    return {
      boolTerm: labels.map((l) => (l.includes(' ') ? `"${l}"` : l)).join(' OR '),
      simpleTerm: labels.join(' '),
      hasSpecific: true
    };
  }

  return {
    boolTerm: UNIVERSAL_QUERY,
    simpleTerm: '',
    hasSpecific: false
  };
}

export function buildSocialRadarChannels({
  query = '',
  timeframe = 'week',
  targetRole = '',
  preferredCity = '',
  city: cityAlias = '',
  selectedDomains = []
} = {}) {
  const { boolTerm, simpleTerm, hasSpecific } = resolveRadarTerms({
    query,
    targetRole,
    selectedDomains
  });

  const rawCity = String(preferredCity || cityAlias || '').trim();
  const city = rawCity || 'Dakar';
  const normCity = city.toLowerCase();
  const isRemote = /(?:remote|teletravail|télétravail|distance|international)/i.test(normCity);
  const isWholeCountry = /^(?:senegal|sénégal)$/i.test(normCity);

  const geoGoogle = isRemote
    ? 'Sénégal Remote Télétravail'
    : isWholeCountry
      ? 'Sénégal'
      : `${city} Sénégal`;

  const geoSocial = isRemote
    ? '("Sénégal" OR "Dakar") ("remote" OR "télétravail")'
    : isWholeCountry
      ? '("Sénégal" OR "Dakar")'
      : `("${city}" OR "Sénégal")`;

  const linkedinLocation = isRemote || isWholeCountry
    ? 'Sénégal'
    : `${city}, Sénégal`;

  const portalQuery = hasSpecific
    ? (isWholeCountry ? simpleTerm : `${simpleTerm} ${city}`)
    : '';

  const targetContextLabel = hasSpecific
    ? `« ${simpleTerm} » (${isRemote ? 'Remote' : city})`
    : `tous secteurs (${isRemote ? 'Remote' : city})`;

  const googleTbs = timeframe === 'today'
    ? '&tbs=qdr:d'
    : timeframe === 'week'
      ? '&tbs=qdr:w'
      : timeframe === 'month'
        ? '&tbs=qdr:m'
        : '';

  const linkedinTime = timeframe === 'today'
    ? '&f_TPR=r86400'
    : timeframe === 'week'
      ? '&f_TPR=r604800'
      : timeframe === 'month'
        ? '&f_TPR=r2592000'
        : '';

  const enc = encodeURIComponent;

  return [
    {
      id: 'senjob',
      name: 'Senjob (Priorité #1)',
      icon: 'briefcase',
      desc: `Portail N°1 Sénégal — recherche ciblée ${targetContextLabel}.`,
      url: portalQuery
        ? `https://senjob.com/offres-d-emploi.php?q=${enc(portalQuery)}`
        : 'https://senjob.com/offres-d-emploi.php'
    },
    {
      id: 'expat-dakar',
      name: 'Expat-Dakar (Priorité #2)',
      icon: 'buildings',
      desc: `Annonces quotidiennes directes — recherche ${targetContextLabel}.`,
      url: portalQuery
        ? `https://www.expat-dakar.com/emploi?q=${enc(portalQuery)}`
        : `https://www.expat-dakar.com/emploi?q=${enc(isWholeCountry ? 'emploi' : `emploi ${city}`)}`
    },
    {
      id: 'emploisenegal',
      name: 'EmploiSénégal (Priorité #3)',
      icon: 'file-text',
      desc: `Grand portail sénégalais pour CDI, CDD et stages — ${targetContextLabel}.`,
      url: portalQuery
        ? `https://www.emploisenegal.com/recherche-jobs-senegal?search_api_views_fulltext=${enc(portalQuery)}`
        : 'https://www.emploisenegal.com/recherche-jobs-senegal'
    },
    {
      id: 'coinafrique',
      name: 'CoinAfrique (Priorité #4)',
      icon: 'storefront',
      desc: `Annonces directes d’entreprises, commerces et recruteurs locaux — ${targetContextLabel}.`,
      url: portalQuery
        ? `https://sn.coinafrique.com/categorie/offres-demploi?keyword=${enc(portalQuery)}`
        : 'https://sn.coinafrique.com/categorie/offres-demploi'
    },
    {
      id: 'google-jobs',
      name: `Google Jobs ${isRemote ? 'Remote' : city}`,
      icon: 'magnifying-glass',
      desc: `Agrège directement les offres indexées par Google pour ${targetContextLabel}.`,
      url: `https://www.google.com/search?q=${enc(`offres emploi ${geoGoogle} (${boolTerm})`)}&ibp=htl;jobs${googleTbs}`
    },
    {
      id: 'facebook-posts',
      name: `Facebook Offres ${isRemote ? 'Sénégal' : city}`,
      icon: 'facebook-logo',
      desc: `Cible les publications publiques Facebook de recruteurs, commerces et PME pour ${targetContextLabel}.`,
      url: `https://www.google.com/search?q=${enc(`site:facebook.com ("recrute" OR "offre d'emploi") ${geoSocial} (${boolTerm})`)}${googleTbs}`
    },
    {
      id: 'instagram-posts',
      name: 'Instagram Recrutement',
      icon: 'instagram-logo',
      desc: `Repère les annonces visuelles d’entreprises, boutiques, restaurants et marques pour ${targetContextLabel}.`,
      url: `https://www.google.com/search?q=${enc(`site:instagram.com ("recrute" OR "recrutement") ${geoSocial} (${boolTerm})`)}${googleTbs}`
    },
    {
      id: 'linkedin-senegal',
      name: `LinkedIn ${isRemote ? 'Remote' : city}`,
      icon: 'linkedin-logo',
      desc: `Offres récentes LinkedIn adaptées à ${targetContextLabel}.`,
      url: `https://www.linkedin.com/jobs/search/?keywords=${enc(hasSpecific ? simpleTerm : 'emploi recrutement')}&location=${enc(linkedinLocation)}${linkedinTime}`
    }
  ];
}
