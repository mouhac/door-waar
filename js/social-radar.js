/**
 * Door Waar — Générateur de requêtes intelligentes Multi-Plateformes
 * Met les 4 portails prioritaires du Sénégal en tête, suivis des réseaux sociaux et du Remote.
 */

export function buildSocialRadarChannels({ query = '', timeframe = 'week' } = {}) {
  const cleanQ = (query || '').trim()
    || 'Community Manager OR WordPress OR "Montage vidéo" OR "Power BI" OR IA OR polyvalent';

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
      desc: 'Portail N°1 Sénégal pour Informatique, Marketing, Design, Data et PME.',
      url: 'https://senjob.com/offres-d-emploi.php'
    },
    {
      id: 'expat-dakar',
      name: 'Expat-Dakar (Priorité #2)',
      icon: 'buildings',
      desc: 'Annonces quotidiennes directes à Dakar : Webmaster, Graphisme, Marketing, Vidéo.',
      url: `https://www.expat-dakar.com/emploi?q=${enc(query.trim() || 'informatique')}`
    },
    {
      id: 'emploisenegal',
      name: 'EmploiSénégal (Priorité #3)',
      icon: 'file-text',
      desc: 'Grand portail sénégalais pour CDI, CDD, stages pré-embauche et profils polyvalents.',
      url: 'https://www.emploisenegal.com/recherche-jobs-senegal'
    },
    {
      id: 'coinafrique',
      name: 'CoinAfrique (Priorité #4)',
      icon: 'storefront',
      desc: 'Annonces directes de recrutement par des entreprises et écoles à Dakar.',
      url: 'https://sn.coinafrique.com/categorie/offres-demploi'
    },
    {
      id: 'google-jobs',
      name: 'Google Jobs Sénégal',
      icon: 'magnifying-glass',
      desc: 'Agrège directement les offres indexées par Google à Dakar et au Sénégal.',
      url: `https://www.google.com/search?q=${enc(`offres emploi Dakar Sénégal (${cleanQ})`)}&ibp=htl;jobs${googleTbs}`
    },
    {
      id: 'facebook-posts',
      name: 'Facebook Offres Dakar',
      icon: 'facebook-logo',
      desc: 'Cible les publications publiques Facebook de recruteurs, PME et écoles.',
      url: `https://www.google.com/search?q=${enc(`site:facebook.com ("recrute" OR "offre d'emploi") ("Dakar" OR "Sénégal") (${cleanQ})`)}${googleTbs}`
    },
    {
      id: 'instagram-posts',
      name: 'Instagram Recrutement',
      icon: 'instagram-logo',
      desc: 'Repère les annonces visuelles d’agences créatives, marques et écoles.',
      url: `https://www.google.com/search?q=${enc(`site:instagram.com ("recrute" OR "recrutement") ("Dakar" OR "Sénégal") (${cleanQ})`)}${googleTbs}`
    },
    {
      id: 'linkedin-senegal',
      name: 'LinkedIn Sénégal & Remote',
      icon: 'linkedin-logo',
      desc: 'Offres récentes LinkedIn à Dakar et postes ouverts en télétravail.',
      url: `https://www.linkedin.com/jobs/search/?keywords=${enc(query.trim() || 'Community Manager WordPress IA')}&location=${enc('Sénégal')}${linkedinTime}`
    }
  ];
}
