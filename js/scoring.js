/**
 * Door Waar — Moteur Universel V3 (15 secteurs Sénégal & Remote),
 * matching métier libre (free-text), scoring neutre / personnalisé,
 * radar anti-arnaques, analyseur CV local et génération dynamique de candidatures.
 * Partagé entre l'application Web (frontend) et le bot d'agrégation (Node.js).
 * Zéro dépendance externe, 100% déterministe avec enrichissement IA optionnel (Hugging Face).
 */

export const DOMAIN_CATALOG = [
  {
    id: 'restauration-alimentation',
    label: 'Restauration, Boucherie & Alimentation',
    shortLabel: 'Restauration & Boucherie',
    icon: 'storefront',
    color: '#D97706',
    titleKeywords: [
      'boucher', 'boucherie', 'charcutier', 'charcuterie', 'decoupe viande', 'viande',
      'poissonnier', 'boulanger', 'boulangerie', 'patissier', 'patisserie',
      'cuisinier', 'cuisiniere', 'chef cuisinier', 'commis de cuisine',
      'serveur', 'serveuse', 'barman', 'traiteur', 'restauration', 'restaurant',
      'plongeur', 'agroalimentaire', 'haccp', 'fast food'
    ],
    bodyKeywords: [
      'boucher', 'boucherie', 'charcutier', 'charcuterie', 'decoupe viande', 'decoupe de viande',
      'viande', 'poissonnier', 'boulanger', 'boulangerie', 'patissier', 'patisserie',
      'cuisinier', 'cuisiniere', 'chef cuisinier', 'commis de cuisine',
      'serveur', 'serveuse', 'barman', 'traiteur', 'restauration', 'restaurant',
      'plongeur', 'agroalimentaire', 'haccp', 'hygiene alimentaire', 'fast food'
    ]
  },
  {
    id: 'commerce-vente',
    label: 'Commerce, Vente & Client',
    shortLabel: 'Commerce & Vente',
    icon: 'briefcase',
    color: '#2563EB',
    titleKeywords: [
      'commercial', 'commerciale', 'vendeur', 'vendeuse', 'caissier', 'caissiere',
      'teleconseiller', 'teleoperateur', 'conseiller client', 'service client',
      'relation client', 'boutique', 'supermarche', 'rayon', 'distribution',
      'prospection', 'business developer', 'agent commercial', 'responsable des ventes',
      'merchandising', 'charge de clientele'
    ],
    bodyKeywords: [
      'commercial', 'commerciale', 'vendeur', 'vendeuse', 'caissier', 'caissiere',
      'teleconseiller', 'teleoperateur', 'conseiller client', 'service client',
      'relation client', 'boutique', 'supermarche', 'mise en rayon', 'distribution',
      'prospection commerciale', 'business developer', 'agent commercial',
      'responsable des ventes', 'merchandising', 'charge de clientele', 'portefeuille client'
    ]
  },
  {
    id: 'btp-artisanat',
    label: 'BTP, Artisanat & Maintenance',
    shortLabel: 'BTP & Artisanat',
    icon: 'cube',
    color: '#B45309',
    titleKeywords: [
      'macon', 'maconnerie', 'plombier', 'plomberie', 'electricien', 'electricite',
      'menuisier', 'menuiserie', 'soudeur', 'soudure', 'peintre', 'carreleur',
      'mecanicien', 'mecanique', 'frigoriste', 'climatisation', 'froid',
      'maintenance', 'technicien de maintenance', 'conducteur de travaux',
      'genie civil', 'btp', 'chantier', 'architecte', 'topographe',
      'couturier', 'tailleur', 'coiffeur', 'coiffeuse', 'estheticienne'
    ],
    bodyKeywords: [
      'macon', 'maconnerie', 'plombier', 'plomberie', 'sanitaire', 'electricien', 'electricite',
      'menuisier', 'menuiserie', 'soudeur', 'soudure', 'peintre batiment', 'carreleur',
      'mecanicien', 'mecanique', 'frigoriste', 'climatisation', 'froid industriel',
      'technicien de maintenance', 'maintenance preventive', 'conducteur de travaux',
      'genie civil', 'btp', 'chantier', 'architecte', 'topographe',
      'couturier', 'tailleur', 'coiffeur', 'coiffeuse', 'estheticienne'
    ]
  },
  {
    id: 'transport-logistique',
    label: 'Transport, Chauffeurs & Logistique',
    shortLabel: 'Transport & Logistique',
    icon: 'map-pin',
    color: '#0E7490',
    titleKeywords: [
      'chauffeur', 'conducteur', 'poids lourd', 'livreur', 'coursier',
      'logistique', 'logisticien', 'magasinier', 'cariste', 'gestionnaire de stock',
      'transitaire', 'transit', 'declarant en douane', 'douane', 'supply chain',
      'approvisionnement', 'flotte', 'transport', 'permis b', 'permis c', 'permis d'
    ],
    bodyKeywords: [
      'chauffeur', 'conducteur', 'poids lourd', 'livreur', 'coursier',
      'logistique', 'logisticien', 'magasinier', 'cariste', 'gestionnaire de stock',
      'gestion des stocks', 'transitaire', 'transit', 'declarant en douane', 'douane',
      'supply chain', 'approvisionnement', 'gestion de flotte', 'transport de marchandises',
      'permis b', 'permis c', 'permis d', 'livraison'
    ]
  },
  {
    id: 'sante-social',
    label: 'Santé, Pharmacie & Social',
    shortLabel: 'Santé & Social',
    icon: 'seal-check',
    color: '#059669',
    titleKeywords: [
      'infirmier', 'infirmiere', 'aide soignant', 'aide-soignant', 'medecin', 'docteur',
      'pharmacien', 'pharmacienne', 'preparateur en pharmacie', 'delegue medical',
      'sage femme', 'sage-femme', 'laborantin', 'biologiste', 'dentiste',
      'kinesitherapeute', 'nutritionniste', 'sante', 'clinique', 'hopital',
      'travailleur social', 'assistant social'
    ],
    bodyKeywords: [
      'infirmier', 'infirmiere', 'soins infirmiers', 'aide soignant', 'aide-soignant',
      'medecin', 'docteur', 'pharmacien', 'pharmacienne', 'preparateur en pharmacie',
      'delegue medical', 'sage femme', 'sage-femme', 'laborantin', 'biologiste',
      'dentiste', 'kinesitherapeute', 'nutritionniste', 'sante publique', 'clinique',
      'hopital', 'officine', 'travailleur social', 'assistant social', 'patients'
    ]
  },
  {
    id: 'data-finance',
    label: 'Finance, Compta & Data',
    shortLabel: 'Finance & Data',
    icon: 'chart-bar',
    color: '#0F766E',
    titleKeywords: [
      'comptable', 'comptabilite', 'aide comptable', 'auditeur', 'audit',
      'controleur de gestion', 'controle de gestion', 'finance', 'financier',
      'tresorier', 'banque', 'microfinance', 'assurance', 'caissier principal',
      'fiscaliste', 'syscohada', 'sage', 'power bi', 'powerbi', 'data analyst',
      'data scientist', 'data engineer', 'excel', 'sql', 'reporting',
      'business intelligence', 'analyste'
    ],
    bodyKeywords: [
      'comptable', 'comptabilite', 'aide comptable', 'auditeur', 'audit financier',
      'controleur de gestion', 'controle de gestion', 'finance', 'financier',
      'tresorier', 'tresorerie', 'banque', 'microfinance', 'assurance',
      'caissier principal', 'fiscaliste', 'declarations fiscales', 'rapprochements bancaires',
      'syscohada', 'sage', 'power bi', 'powerbi', 'power platform', 'data analyst',
      'data scientist', 'data engineer', 'excel avance', 'sql', 'reporting financier',
      'business intelligence', 'tableaux de bord', 'tableau de bord', 'base de donnees'
    ]
  },
  {
    id: 'admin-rh-juridique',
    label: 'Administration, RH & Juridique',
    shortLabel: 'Admin, RH & Droit',
    icon: 'file-text',
    color: '#4338CA',
    titleKeywords: [
      'assistant administratif', 'assistante administrative', 'assistant de direction',
      'assistante de direction', 'secretaire', 'secretariat', 'ressources humaines',
      'charge rh', 'responsable rh', 'recruteur', 'gestionnaire de paie',
      'juriste', 'juridique', 'avocat', 'notaire', 'accueil', 'receptionniste',
      'standardiste', 'archiviste', 'operateur de saisie', 'office manager'
    ],
    bodyKeywords: [
      'assistant administratif', 'assistante administrative', 'assistant de direction',
      'assistante de direction', 'secretaire', 'secretariat', 'ressources humaines',
      'charge rh', 'responsable rh', 'recruteur', 'gestionnaire de paie', 'gestion de la paie',
      'juriste', 'juridique', 'droit bancaire', 'droit des affaires', 'avocat', 'notaire',
      'accueil physique', 'receptionniste', 'standardiste', 'archiviste',
      'operateur de saisie', 'office manager', 'gestion administrative'
    ]
  },
  {
    id: 'tech-dev-ia',
    label: 'Tech, Dev, Web & IA',
    shortLabel: 'Tech, Web & IA',
    icon: 'code',
    color: '#3C65F5',
    titleKeywords: [
      'developpeur', 'developer', 'full stack', 'fullstack', 'frontend', 'front-end',
      'backend', 'back-end', 'software engineer', 'ingenieur logiciel', 'wordpress',
      'woocommerce', 'webmaster', 'web designer', 'webdesigner', 'integrateur web',
      'informatique', 'technicien it', 'administrateur systeme', 'reseau', 'cloud',
      'cybersecurite', 'intelligence artificielle', 'ia', 'ai', 'automatisation',
      'n8n', 'zapier', 'python', 'javascript', 'react', 'flutter', 'php', 'laravel',
      'java', 'devops', 'erp', 'elementor', 'shopify', 'prestashop'
    ],
    bodyKeywords: [
      'developpeur', 'developpement web', 'developpement d applications', 'application mobile',
      'full stack', 'fullstack', 'frontend', 'backend', 'software engineer',
      'wordpress', 'woocommerce', 'elementor', 'webmaster', 'web designer', 'integrateur web',
      'informatique', 'technicien it', 'administrateur systeme', 'administrateur reseau',
      'cloud', 'cybersecurite', 'intelligence artificielle', 'ia generative', 'generative ai',
      'agent ia', 'solutions ia', 'machine learning', 'deep learning', 'llm', 'rag',
      'automatisation', 'n8n', 'zapier', 'make.com', 'power automate', 'chatbot',
      'python', 'javascript', 'typescript', 'react', 'flutter', 'php', 'laravel',
      'java', 'devops', 'erp', 'integration api', 'creation de site', 'refonte de site'
    ]
  },
  {
    id: 'marketing-media',
    label: 'Marketing, Social & Créa',
    shortLabel: 'Marketing & Créa',
    icon: 'megaphone',
    color: '#7C3AED',
    titleKeywords: [
      'community manager', 'community management', 'social media', 'reseaux sociaux',
      'marketing', 'marketing digital', 'communication', 'charge de communication',
      'createur de contenu', 'creatrice de contenu', 'content creator', 'tiktok',
      'instagram', 'meta ads', 'publicite', 'seo', 'graphiste', 'infographiste',
      'designer', 'montage video', 'monteur video', 'motion design', 'motion designer',
      'after effects', 'premiere pro', 'audiovisuel', 'photographe', 'videaste',
      'journaliste', 'redacteur'
    ],
    bodyKeywords: [
      'community manager', 'community management', 'social media', 'reseaux sociaux',
      'calendrier editorial', 'marketing', 'marketing digital', 'charge de communication',
      'createur de contenu', 'creatrice de contenu', 'content creator', 'tiktok',
      'instagram', 'meta ads', 'facebook ads', 'publicite digitale', 'campagnes publicitaires',
      'referencement naturel', 'optimisation seo', 'graphiste', 'infographiste', 'infographie',
      'montage video', 'monteur video', 'motion design', 'after effects', 'premiere pro',
      'capcut', 'canva', 'audiovisuel', 'photographe', 'videaste', 'journaliste', 'redacteur web'
    ]
  },
  {
    id: 'education-formation',
    label: 'Éducation, Écoles & Formation',
    shortLabel: 'Éducation & Écoles',
    icon: 'graduation-cap',
    color: '#1D4ED8',
    titleKeywords: [
      'enseignant', 'enseignante', 'professeur', 'formateur', 'formatrice',
      'instituteur', 'institutrice', 'educateur', 'ecole', 'institut', 'universite',
      'pedagogique', 'surveillant', 'directeur d ecole', 'tuteur',
      'cours particuliers', 'responsable de formation', 'charge de formation'
    ],
    bodyKeywords: [
      'enseignant', 'enseignante', 'professeur', 'formateur', 'formatrice',
      'instituteur', 'institutrice', 'educateur', 'ecole superieure', 'institut prive',
      'universite', 'ingenierie pedagogique', 'suivi pedagogique', 'surveillant general',
      'directeur d ecole', 'tuteur', 'cours particuliers', 'centre de formation',
      'animation de formation', 'eleves', 'etudiants'
    ]
  },
  {
    id: 'hotellerie-tourisme',
    label: 'Hôtellerie, Tourisme & Événements',
    shortLabel: 'Hôtellerie & Tourisme',
    icon: 'buildings',
    color: '#BE185D',
    titleKeywords: [
      'hotel', 'hotellerie', 'receptionniste hotel', 'gouvernante', 'femme de chambre',
      'valet de chambre', 'agent de voyage', 'billetterie', 'tourisme',
      'guide touristique', 'evenementiel', 'hotesse', 'animation', 'hebergement'
    ],
    bodyKeywords: [
      'hotel', 'hotellerie', 'receptionniste hotel', 'gouvernante', 'femme de chambre',
      'valet de chambre', 'agent de voyage', 'billetterie', 'tourisme',
      'guide touristique', 'evenementiel', 'hotesse d accueil', 'animation touristique',
      'hebergement', 'reservation hoteliere'
    ]
  },
  {
    id: 'industrie-energie',
    label: 'Industrie, Mines & Énergie',
    shortLabel: 'Industrie & Énergie',
    icon: 'cpu',
    color: '#475569',
    titleKeywords: [
      'operateur de production', 'responsable production', 'ingenieur production',
      'usine', 'industrie', 'industriel', 'qhse', 'hse', 'responsable qualite',
      'controle qualite', 'securite industrielle', 'energie', 'solaire',
      'photovoltaique', 'petrole', 'gaz', 'mine', 'minier', 'electro-mecanicien',
      'electromecanicien', 'automaticien', 'ingenieur industriel', 'laboratoire industriel'
    ],
    bodyKeywords: [
      'operateur de production', 'ligne de production', 'site de production',
      'production industrielle', 'usine', 'industrie', 'industriel', 'qhse', 'hse',
      'controle qualite', 'securite industrielle', 'energie renouvelable', 'solaire',
      'photovoltaique', 'petrole', 'gaz', 'site minier', 'mine', 'minier',
      'electro-mecanicien', 'electromecanicien', 'automaticien', 'ingenieur industriel',
      'laboratoire industriel'
    ]
  },
  {
    id: 'agriculture-elevage',
    label: 'Agriculture, Élevage & Pêche',
    shortLabel: 'Agri, Élevage & Pêche',
    icon: 'globe',
    color: '#15803D',
    titleKeywords: [
      'agriculture', 'agricole', 'agronome', 'agronomie', 'ferme', 'elevage',
      'aviculture', 'veterinaire', 'peche', 'halieutique', 'maraichage',
      'horticulture', 'environnement', 'foresterie', 'agro-industrie'
    ],
    bodyKeywords: [
      'agriculture', 'agricole', 'agronome', 'agronomie', 'ferme agricole', 'elevage',
      'aviculture', 'veterinaire', 'peche', 'halieutique', 'maraichage',
      'horticulture', 'gestion environnementale', 'protection de l environnement',
      'foresterie', 'agro-industrie', 'cultures maraicheres'
    ]
  },
  {
    id: 'ong-projets',
    label: 'ONG, Projets & Développement',
    shortLabel: 'ONG & Projets',
    icon: 'globe-hemisphere-west',
    color: '#0369A1',
    titleKeywords: [
      'ong', 'humanitaire', 'chef de projet', 'coordinateur de projet',
      'coordinateur programme', 'suivi evaluation', 'suivi-evaluation', 'bailleur',
      'developpement communautaire', 'appui aux programmes', 'mobilisation',
      'plaidoyer', 'association', 'fondation'
    ],
    bodyKeywords: [
      'ong', 'humanitaire', 'chef de projet', 'coordinateur de projet',
      'coordinateur programme', 'suivi evaluation', 'suivi-evaluation', 'bailleurs de fonds',
      'bailleur', 'developpement communautaire', 'appui aux programmes',
      'mobilisation communautaire', 'plaidoyer', 'association', 'fondation'
    ]
  },
  {
    id: 'services-polyvalent',
    label: 'Services, Sécurité & Polyvalent',
    shortLabel: 'Services & Polyvalent',
    icon: 'sparkle',
    color: '#6366F1',
    titleKeywords: [
      'polyvalent', 'polyvalente', 'multitache', 'agent de securite', 'vigile',
      'gardien', 'agent d entretien', 'menage', 'femme de menage', 'nettoyage',
      'nounou', 'garde d enfant', 'jardinier', 'concierge'
    ],
    bodyKeywords: [
      'polyvalent', 'polyvalente', 'multitache', 'couteau suisse', 'agent de securite',
      'vigile', 'gardien', 'gardiennage', 'agent d entretien', 'entretien des locaux',
      'menage', 'femme de menage', 'nettoyage', 'nounou', 'garde d enfant',
      'jardinier', 'concierge', 'appui administratif', 'appui operationnel', 'pme'
    ]
  }
];

export const DEFAULT_USER_PROFILE = {
  id: 'default',
  name: 'Explorer tous les métiers',
  isConfigured: false,
  targetRole: '',           // Free-text job title/metier e.g. "Boucher", "Chauffeur", "Comptable"
  preferredCity: '',        // e.g. "Dakar", "Thiès", "Saint-Louis", "Remote"
  selectedDomains: [],      // Empty = neutral "all sectors" until user configures!
  customSkills: [],
  fullName: '',
  phone: '',
  portfolioUrl: '',
  educationMode: 'all',     // 'all' | 'sans-diplome' | 'bac-licence-certifs' | 'master'
  prioritizeCertifications: true,
  prioritizePolyvalence: false,
  preferredLocations: ['senegal', 'remote']
};

const ROLE_SYNONYMS = {
  boucher: ['boucher', 'boucherie', 'charcutier', 'charcuterie', 'decoupe', 'decoupe viande', 'viande', 'abattoir', 'traiteur'],
  charcutier: ['charcutier', 'charcuterie', 'boucher', 'boucherie', 'viande', 'traiteur'],
  boulanger: ['boulanger', 'boulangerie', 'patissier', 'patisserie', 'viennoiserie'],
  patissier: ['patissier', 'patisserie', 'boulanger', 'boulangerie', 'viennoiserie', 'traiteur'],
  cuisinier: ['cuisinier', 'cuisiniere', 'cuisine', 'chef', 'chef cuisinier', 'commis', 'commis de cuisine', 'restauration', 'traiteur'],
  serveur: ['serveur', 'serveuse', 'barman', 'restaurant', 'restauration', 'service en salle'],
  poissonnier: ['poissonnier', 'poissonnerie', 'marayeur', 'halieutique', 'peche', 'agroalimentaire'],
  chauffeur: ['chauffeur', 'conducteur', 'livreur', 'coursier', 'permis', 'poids lourd', 'transport', 'flotte'],
  conducteur: ['conducteur', 'chauffeur', 'livreur', 'poids lourd', 'permis', 'transport'],
  livreur: ['livreur', 'coursier', 'chauffeur', 'livraison', 'transport', 'distribution'],
  coursier: ['coursier', 'livreur', 'chauffeur', 'livraison'],
  logisticien: ['logisticien', 'logistique', 'magasinier', 'cariste', 'gestionnaire de stock', 'supply chain', 'transitaire', 'transit'],
  magasinier: ['magasinier', 'gestionnaire de stock', 'cariste', 'logistique', 'approvisionnement', 'entrepot'],
  transitaire: ['transitaire', 'transit', 'declarant en douane', 'douane', 'logistique'],
  plombier: ['plombier', 'plomberie', 'sanitaire', 'tuyauterie', 'maintenance'],
  electricien: ['electricien', 'electricite', 'cablage', 'electromecanicien', 'electro-mecanicien', 'maintenance'],
  macon: ['macon', 'maconnerie', 'carreleur', 'btp', 'chantier', 'genie civil'],
  menuisier: ['menuisier', 'menuiserie', 'ebeniste', 'charpentier', 'btp'],
  soudeur: ['soudeur', 'soudure', 'chaudronnier', 'metallier', 'maintenance'],
  frigoriste: ['frigoriste', 'froid', 'climatisation', 'maintenance'],
  mecanicien: ['mecanicien', 'mecanique', 'garage', 'maintenance', 'automobile', 'electromecanicien'],
  coiffeur: ['coiffeur', 'coiffeuse', 'salon', 'esthetique', 'estheticienne'],
  estheticienne: ['estheticienne', 'esthetique', 'coiffeur', 'coiffeuse', 'salon'],
  couturier: ['couturier', 'couture', 'tailleur', 'confection', 'brodeur'],
  tailleur: ['tailleur', 'couturier', 'couture', 'confection'],
  infirmier: ['infirmier', 'infirmiere', 'soins', 'aide soignant', 'aide-soignant', 'clinique', 'hopital', 'sante'],
  medecin: ['medecin', 'docteur', 'clinique', 'hopital', 'sante'],
  pharmacien: ['pharmacien', 'pharmacienne', 'pharmacie', 'preparateur en pharmacie', 'delegue medical', 'sante'],
  'sage femme': ['sage femme', 'sage-femme', 'clinique', 'hopital', 'sante', 'maternite'],
  comptable: ['comptable', 'comptabilite', 'aide comptable', 'syscohada', 'sage', 'audit', 'finance', 'tresorier', 'fiscaliste'],
  auditeur: ['auditeur', 'audit', 'comptable', 'controleur de gestion', 'finance'],
  financier: ['financier', 'finance', 'comptable', 'tresorier', 'banque', 'controleur de gestion'],
  vendeur: ['vendeur', 'vendeuse', 'commercial', 'commerciale', 'vente', 'boutique', 'caissier', 'caissiere', 'rayon'],
  commercial: ['commercial', 'commerciale', 'vendeur', 'vendeuse', 'prospection', 'business developer', 'agent commercial', 'clientele'],
  caissier: ['caissier', 'caissiere', 'caisse', 'encaissement', 'vendeur', 'boutique', 'supermarche'],
  teleconseiller: ['teleconseiller', 'teleoperateur', 'conseiller client', 'service client', 'relation client'],
  secretaire: ['secretaire', 'secretariat', 'assistant administratif', 'assistante administrative', 'assistant de direction', 'accueil', 'office manager'],
  assistant: ['assistant', 'assistante', 'assistant administratif', 'assistant de direction', 'secretaire', 'office manager'],
  rh: ['rh', 'ressources humaines', 'charge rh', 'responsable rh', 'recruteur', 'gestionnaire de paie'],
  juriste: ['juriste', 'juridique', 'avocat', 'notaire', 'droit'],
  gardien: ['gardien', 'vigile', 'securite', 'agent de securite', 'surveillance'],
  vigile: ['vigile', 'gardien', 'agent de securite', 'securite', 'surveillance'],
  menage: ['menage', 'femme de menage', 'agent d entretien', 'nettoyage', 'femme de chambre'],
  nounou: ['nounou', 'garde d enfant', 'menage'],
  enseignant: ['enseignant', 'enseignante', 'professeur', 'formateur', 'formatrice', 'instituteur', 'institutrice', 'educateur', 'ecole'],
  professeur: ['professeur', 'enseignant', 'enseignante', 'formateur', 'ecole', 'universite'],
  formateur: ['formateur', 'formatrice', 'enseignant', 'professeur', 'pedagogique', 'formation'],
  instituteur: ['instituteur', 'institutrice', 'enseignant', 'ecole', 'educateur'],
  developpeur: ['developpeur', 'developer', 'full stack', 'fullstack', 'frontend', 'backend', 'software engineer', 'web', 'wordpress', 'informatique'],
  webmaster: ['webmaster', 'wordpress', 'woocommerce', 'web designer', 'integrateur web', 'seo'],
  'community manager': ['community manager', 'community management', 'social media', 'reseaux sociaux', 'content creator', 'marketing digital'],
  graphiste: ['graphiste', 'infographiste', 'designer', 'motion design', 'monteur video', 'audiovisuel'],
  monteur: ['monteur', 'monteur video', 'montage video', 'videaste', 'motion design', 'after effects', 'premiere pro'],
  data: ['data', 'data analyst', 'data scientist', 'data engineer', 'power bi', 'excel', 'sql', 'business intelligence'],
  receptionniste: ['receptionniste', 'accueil', 'standardiste', 'hotel', 'hotellerie', 'hotesse'],
  gouvernante: ['gouvernante', 'femme de chambre', 'hotel', 'hotellerie', 'hebergement'],
  qhse: ['qhse', 'hse', 'qualite', 'securite industrielle', 'industrie', 'usine'],
  agronome: ['agronome', 'agronomie', 'agriculture', 'agricole', 'ferme', 'elevage', 'maraichage'],
  'chef de projet': ['chef de projet', 'coordinateur de projet', 'coordinateur programme', 'suivi evaluation', 'ong']
};

const ROLE_STOP_WORDS = new Set([
  'de', 'du', 'des', 'la', 'le', 'les', 'en', 'et', 'ou', 'pour', 'sur', 'a', 'au', 'aux',
  'd', 'l', 'un', 'une', 'par', 'avec', 'dans', 'chez',
  'qualifie', 'qualifiee', 'senior', 'junior', 'confirme', 'confirmee',
  'experimente', 'experimentee', 'debutant', 'debutante', 'polyvalent', 'polyvalente',
  'hf', 'fh', 'h/f', 'f/h', 'stagiaire', 'stage', 'cdi', 'cdd'
]);

const ROLE_SHORT_ACRONYMS = new Set(['ia', 'ai', 'rh', 'it', 'bi']);

const FEMININE_TO_MASCULINE_SUFFIXES = [
  [/iere$/, 'ier'],       // infirmiere -> infirmier, cuisiniere -> cuisinier, caissiere -> caissier, couturiere -> couturier
  [/euse$/, 'eur'],       // vendeuse -> vendeur, coiffeuse -> coiffeur, serveuse -> serveur
  [/trice$/, 'teur'],     // formatrice -> formateur, institutrice -> instituteur, directrice -> directeur
  [/ienne$/, 'ien'],      // pharmacienne -> pharmacien, electricienne -> electricien, mecanicienne -> mecanicien
  [/ere$/, 'er'],         // boulangere -> boulanger, bouchere -> boucher
  [/ante$/, 'ant'],       // enseignante -> enseignant, assistante -> assistant
  [/ale$/, 'al']          // commerciale -> commercial
];

const SKILL_ALIAS_MAP = {
  // Tech, Dev, Web, Data & Marketing
  'ChatGPT / LLM': ['chatgpt', 'llm', 'claude', 'openai', 'rag', 'prompt'],
  'IA Générative': ['ia generative', 'intelligence artificielle', 'generative ai', 'outils ia', 'contenu ia', 'agent ia'],
  'Community Management': ['community manager', 'community management', 'animation des reseaux', 'moderation'],
  'Social Media': ['social media', 'reseaux sociaux', 'calendrier editorial'],
  'Montage Vidéo': ['montage video', 'monteur video', 'reels', 'shorts'],
  'Publicité digitale': ['publicite', 'publicite digitale', 'meta ads', 'facebook ads', 'google ads', 'campagnes sponsorisees'],
  'Excel avancé': ['excel', 'excel avance', 'tableur'],
  'Développement Web': ['developpeur web', 'webmaster', 'creation de site', 'refonte de site', 'html', 'css'],
  'Applications Mobiles': ['application mobile', 'app mobile', 'flutter', 'react native'],
  'PHP / Laravel': ['php', 'laravel'],
  'Polyvalence': ['polyvalent', 'polyvalente', 'multitache', 'appui aux programmes'],
  'Reporting KPI': ['kpi', 'reporting', 'tableau de bord', 'tableaux de bord'],
  'Power BI': ['power bi', 'powerbi', 'dax'],
  'Automatisation': ['automatisation', 'automation', 'workflow', 'workflows', 'no-code', 'nocode'],

  // Restauration, Boucherie & Alimentation
  'Boucherie & Découpe': ['boucher', 'boucherie', 'charcutier', 'charcuterie', 'decoupe viande', 'decoupe de viande', 'viande', 'abattoir'],
  'Hygiène HACCP': ['haccp', 'hygiene alimentaire', 'normes d hygiene', 'chaine du froid', 'securite alimentaire'],
  'Cuisine / Restauration': ['cuisinier', 'cuisiniere', 'chef cuisinier', 'commis de cuisine', 'restauration', 'traiteur'],
  'Boulangerie / Pâtisserie': ['boulanger', 'boulangerie', 'patissier', 'patisserie', 'viennoiserie'],

  // Commerce & Vente
  'Vente & Conseil': ['vendeur', 'vendeuse', 'commercial', 'commerciale', 'prospection', 'conseiller client', 'service client', 'relation client', 'merchandising'],
  'Caisse / Encaissement': ['caissier', 'caissiere', 'tenue de caisse', 'encaissement'],

  // Transport & Logistique
  'Permis B/C/D': ['permis b', 'permis c', 'permis d', 'permis poids lourd', 'permis de conduire', 'poids lourd'],
  'Livraison / Logistique': ['livreur', 'coursier', 'livraison', 'logistique', 'logisticien', 'supply chain', 'flotte', 'chauffeur'],
  'Gestion de stock': ['gestionnaire de stock', 'gestion de stock', 'gestion des stocks', 'magasinier', 'cariste', 'inventaire', 'approvisionnement'],
  'Transit & Douane': ['transitaire', 'transit', 'declarant en douane', 'douane', 'dedouanement'],

  // BTP, Artisanat & Maintenance
  'Plomberie': ['plombier', 'plomberie', 'sanitaire', 'tuyauterie'],
  'Électricité': ['electricien', 'electricite', 'cablage', 'electromecanicien', 'electro-mecanicien'],
  'Soudure': ['soudeur', 'soudure', 'chaudronnier', 'metallier'],
  'Menuiserie': ['menuisier', 'menuiserie', 'ebeniste', 'charpentier'],
  'Mécanique': ['mecanicien', 'mecanique', 'garage', 'maintenance automobile', 'maintenance industrielle'],
  'Froid & Climatisation': ['frigoriste', 'climatisation', 'froid industriel', 'froid commercial'],
  'Maçonnerie / BTP': ['macon', 'maconnerie', 'btp', 'genie civil', 'conducteur de travaux', 'chantier', 'carreleur', 'topographe'],

  // Finance, Compta, Admin & RH
  'Comptabilité SYSCOHADA': ['syscohada', 'comptable', 'comptabilite', 'aide comptable', 'tenue comptable', 'fiscaliste', 'declarations fiscales', 'rapprochements bancaires'],
  'Sage / Saari': ['sage', 'saari', 'sage 100', 'sage compta', 'sage paie'],
  'Audit & Contrôle': ['auditeur', 'audit', 'controleur de gestion', 'controle de gestion', 'tresorier', 'tresorerie'],
  'Ressources Humaines & Paie': ['ressources humaines', 'charge rh', 'responsable rh', 'gestionnaire de paie', 'recruteur', 'paie'],
  'Secrétariat / Bureautique': ['secretaire', 'secretariat', 'assistant administratif', 'assistante administrative', 'assistant de direction', 'bureautique', 'pack office', 'operateur de saisie'],

  // Santé, Industrie, Éducation, Hôtellerie, Sécurité, Agri, ONG
  'Soins infirmiers': ['infirmier', 'infirmiere', 'aide soignant', 'aide-soignant', 'soins infirmiers', 'sage femme', 'sage-femme'],
  'Pharmacie': ['pharmacien', 'pharmacienne', 'preparateur en pharmacie', 'delegue medical', 'officine', 'pharmacie'],
  'QHSE': ['qhse', 'hse', 'securite industrielle', 'controle qualite'],
  'Pédagogie / Formation': ['enseignant', 'enseignante', 'professeur', 'formateur', 'formatrice', 'instituteur', 'institutrice', 'pedagogique', 'educateur'],
  'Hôtellerie / Accueil': ['hotellerie', 'hotel', 'receptionniste', 'gouvernante', 'femme de chambre', 'hotesse', 'billetterie', 'tourisme'],
  'Sécurité / Gardiennage': ['agent de securite', 'vigile', 'gardien', 'gardiennage', 'surveillance'],
  'Agronomie / Élevage': ['agronome', 'agronomie', 'agriculture', 'elevage', 'aviculture', 'maraichage', 'veterinaire', 'halieutique', 'peche'],
  'Gestion de projet / ONG': ['chef de projet', 'coordinateur de projet', 'suivi evaluation', 'suivi-evaluation', 'humanitaire', 'bailleur', 'ong']
};

const SKILL_BANK = [
  // Tous secteurs terrain & métiers essentiels
  'Boucherie & Découpe', 'Hygiène HACCP', 'Cuisine / Restauration', 'Boulangerie / Pâtisserie',
  'Vente & Conseil', 'Caisse / Encaissement',
  'Permis B/C/D', 'Livraison / Logistique', 'Gestion de stock', 'Transit & Douane',
  'Plomberie', 'Électricité', 'Soudure', 'Menuiserie', 'Mécanique', 'Froid & Climatisation', 'Maçonnerie / BTP',
  'Comptabilité SYSCOHADA', 'Sage / Saari', 'Audit & Contrôle',
  'Ressources Humaines & Paie', 'Secrétariat / Bureautique',
  'Soins infirmiers', 'Pharmacie', 'QHSE',
  'Pédagogie / Formation', 'Hôtellerie / Accueil', 'Sécurité / Gardiennage',
  'Agronomie / Élevage', 'Gestion de projet / ONG',
  // Tech, Digital, Data & Créa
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
  'Node.js', 'Flutter', 'Git', 'Notion', 'Shopify', 'PrestaShop', 'CRM',
  'AutoCAD', 'SAP', 'Coiffure', 'Couture', 'Conduite poids lourd'
];

const DIGITAL_DOMAINS = new Set(['tech-dev-ia', 'marketing-media', 'data-finance']);

const SECTOR_PITCH_ANGLES = {
  'restauration-alimentation': 'le respect strict des règles d’hygiène, la maîtrise des découpes et préparations, la rigueur au poste et le sens de l’accueil client',
  'commerce-vente': 'l’accueil chaleureux, le conseil client, la tenue rigoureuse de caisse ou de rayon et l’atteinte des objectifs de vente',
  'btp-artisanat': 'la maîtrise technique sur chantier ou en atelier, le respect des consignes de sécurité, les finitions soignées et la tenue des délais',
  'transport-logistique': 'une conduite prudente et ponctuelle, la connaissance des itinéraires, le suivi rigoureux des livraisons et la bonne gestion des stocks',
  'sante-social': 'la rigueur professionnelle, l’écoute bienveillante, le respect strict des protocoles d’hygiène et la confidentialité',
  'data-finance': 'la fiabilité des chiffres, la rigueur analytique, le respect des échéances comptables ou financières et la clarté des reportings',
  'admin-rh-juridique': 'le sens de l’organisation, la discrétion professionnelle, la gestion fluide des dossiers et une communication écrite soignée',
  'tech-dev-ia': 'la conception de solutions fiables, la résolution méthodique des problèmes techniques et une livraison orientée résultats',
  'marketing-media': 'la créativité orientée résultats, la maîtrise des formats éditoriaux ou visuels et le suivi précis de l’engagement',
  'education-formation': 'le sens pédagogique, la capacité d’écoute, la clarté des explications et l’accompagnement bienveillant des apprenants',
  'hotellerie-tourisme': 'le sens du service, une présentation soignée, la gestion fluide de l’accueil et la satisfaction client',
  'industrie-energie': 'la rigueur opérationnelle, le respect absolu des normes QHSE, la fiabilité sur les équipements et l’esprit d’équipe',
  'agriculture-elevage': 'la connaissance concrète du terrain, le suivi rigoureux des cultures ou élevages, l’endurance et le sens des responsabilités',
  'ong-projets': 'la coordination rigoureuse sur le terrain, le suivi-évaluation structuré, le dialogue communautaire et le respect des livrables',
  'services-polyvalent': 'la ponctualité, la polyvalence au quotidien, la discrétion et une grande fiabilité sur le terrain'
};

const SENEGAL_CITIES = [
  'Dakar', 'Thiès', 'Thies', 'Saint-Louis', 'Mbour', 'Saly', 'Touba', 'Kaolack',
  'Ziguinchor', 'Rufisque', 'Diamniadio', 'Pikine', 'Guédiawaye', 'Diourbel',
  'Louga', 'Kolda', 'Tambacounda', 'Richard-Toll', 'Fatick', 'Matam', 'Kédougou', 'Sédhiou', 'Kaffrine'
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

/**
 * Indique si le profil utilisateur a été personnalisé (métier, secteurs ou compétences).
 * Retourne false pour le profil neutre par défaut (exploration universelle de tous les métiers).
 */
export function isProfilePersonalized(profile) {
  if (!profile || typeof profile !== 'object') return false;
  return Boolean(
    profile.isConfigured
    || (typeof profile.targetRole === 'string' && profile.targetRole.trim().length > 0)
    || (Array.isArray(profile.selectedDomains) && profile.selectedDomains.length > 0)
    || (Array.isArray(profile.customSkills) && profile.customSkills.length > 0)
  );
}

/**
 * Étend un intitulé de métier libre (ex. "Boucher", "Chauffeur", "Infirmière", "Opticien")
 * vers ses racines françaises et synonymes métier pour maximiser le rappel sans faux positifs.
 */
export function expandRoleTerms(roleText = '') {
  const { direct, synonyms } = getRoleTermGroups(roleText);
  return [...new Set([...direct, ...synonyms])];
}

function getRoleTermGroups(roleText = '') {
  const norm = normalizeText(roleText);
  if (!norm) return { direct: [], synonyms: [] };

  const direct = [];
  const synonyms = [];
  const directSet = new Set();
  const synSet = new Set();

  const addDirect = (term) => {
    const t = normalizeText(term);
    if (!t || directSet.has(t)) return;
    directSet.add(t);
    direct.push(t);
  };
  const addSynonym = (term) => {
    const t = normalizeText(term);
    if (!t || directSet.has(t) || synSet.has(t)) return;
    synSet.add(t);
    synonyms.push(t);
  };

  // Segments séparés par / , & ou -
  const segments = norm.split(/\s*(?:\/|,|&|\||;|\+)\s*/).map((s) => s.trim()).filter(Boolean);
  for (const seg of segments) {
    if (seg.length >= 2 && !ROLE_STOP_WORDS.has(seg)) {
      addDirect(seg);
    }
  }
  if (norm.length >= 2 && !ROLE_STOP_WORDS.has(norm)) {
    addDirect(norm);
  }

  // Tokens significatifs + formes masculines/singulières
  const rawTokens = norm.split(/[^a-z0-9-]+/).filter(Boolean);
  const candidateKeys = new Set([norm, ...segments]);

  for (const tok of rawTokens) {
    if (ROLE_STOP_WORDS.has(tok)) continue;
    if (tok.length >= 3 || ROLE_SHORT_ACRONYMS.has(tok)) {
      addDirect(tok);
      candidateKeys.add(tok);

      // Singulier simple
      if (tok.length > 4 && tok.endsWith('s') && !tok.endsWith('is') && !tok.endsWith('us')) {
        const singular = tok.slice(0, -1);
        addDirect(singular);
        candidateKeys.add(singular);
      }

      // Formes féminines -> racine masculine
      const stem = stemFrenchRoleToken(tok);
      if (stem && stem !== tok) {
        addDirect(stem);
        candidateKeys.add(stem);
      }
    }
  }

  // Correspondance avec le dictionnaire de synonymes métiers
  for (const key of candidateKeys) {
    if (ROLE_SYNONYMS[key]) {
      for (const s of ROLE_SYNONYMS[key]) addSynonym(s);
    }
  }
  // Vérifier aussi les clés composées présentes dans la phrase (ex: "community manager", "chef de projet", "sage femme")
  for (const [dictKey, dictSyns] of Object.entries(ROLE_SYNONYMS)) {
    if (dictKey.includes(' ') && matchesKeyword(norm, dictKey)) {
      addDirect(dictKey);
      for (const s of dictSyns) addSynonym(s);
    }
  }

  return { direct, synonyms };
}

function stemFrenchRoleToken(token) {
  let base = token;
  if (base.length > 4 && base.endsWith('s')) {
    base = base.slice(0, -1);
  }
  for (const [rx, replacement] of FEMININE_TO_MASCULINE_SUFFIXES) {
    if (base.length >= 5 && rx.test(base)) {
      return base.replace(rx, replacement);
    }
  }
  return base;
}

function matchesKeyword(normText, rawKw, domainId = '') {
  const nkw = normalizeText(rawKw);
  if (!nkw) return false;

  // Gardes anti faux-positifs sur 2 mots ambigus en français
  if (domainId === 'transport-logistique' && nkw === 'conducteur') {
    return /(?:^|[^a-z0-9])conducteur(?!\s+de\s+travaux)(?:[^a-z0-9]|$)/i.test(normText);
  }
  if (domainId === 'restauration-alimentation' && nkw === 'serveur') {
    if (/(?:administrateur|administration|maintenance|gestion|hebergement)\s+(?:de\s+|des\s+)?serveurs?/.test(normText)) {
      return false;
    }
    return /(?:^|[^a-z0-9])serveur(?!\s+(?:linux|windows|web|sql|informatique|dedie|cloud|applicatif|d\s+application))(?:[^a-z0-9]|$)/i.test(normText);
  }

  const boundaryPattern = `(^|[^a-z0-9])${escapeRegExp(nkw)}([^a-z0-9]|$)`;
  return new RegExp(boundaryPattern, 'i').test(normText);
}

/**
 * Détecte avec haute précision les domaines spécifiques d'une offre parmi les 15 secteurs.
 */
export function detectDomains(title = '', description = '') {
  const normTitle = normalizeText(title);
  const normDesc = normalizeText(description);
  const scored = [];

  for (const domain of DOMAIN_CATALOG) {
    let titleHits = 0;
    for (const kw of (domain.titleKeywords || [])) {
      if (matchesKeyword(normTitle, kw, domain.id)) {
        titleHits += 1;
        if (titleHits >= 3) break;
      }
    }

    let bodyHits = 0;
    for (const kw of (domain.bodyKeywords || [])) {
      if (matchesKeyword(normDesc, kw, domain.id)) {
        bodyHits += 1;
        if (bodyHits >= 3) break;
      }
    }

    const score = (titleHits > 0 ? 4 + (titleHits - 1) * 2 : 0) + bodyHits * 2;

    if (score >= 4) {
      scored.push({ id: domain.id, score, titleHit: titleHits > 0, titleHits });
    }
  }

  scored.sort(
    (a, b) => (Number(b.titleHit) - Number(a.titleHit))
      || (b.titleHits - a.titleHits)
      || (b.score - a.score)
  );
  return scored.slice(0, 3).map((s) => s.id);
}

/**
 * Détecte les compétences clés mentionnées dans l'offre (couvre les 15 secteurs).
 */
export function extractSkills(text = '', options = {}) {
  const maxSkills = Number.isInteger(options.maxSkills) ? options.maxSkills : 8;
  const includeExtra = Boolean(options.includeExtra);
  const bank = includeExtra ? [...SKILL_BANK, ...EXTRA_CV_SKILLS] : SKILL_BANK;

  const norm = normalizeText(text);
  const found = [];

  for (const skill of bank) {
    const rawAliases = SKILL_ALIAS_MAP[skill] || [normalizeText(skill)];
    const aliases = rawAliases.filter((a) => {
      const na = normalizeText(a);
      if (skill === 'ChatGPT / LLM' && na === 'ia') return false;
      if (skill === 'IA Générative' && (na === 'ia' || na === 'ai')) return false;
      if (skill === 'Applications Mobiles' && na === 'applications') return false;
      return true;
    });
    const matched = aliases.some((a) => {
      const na = normalizeText(a);
      if (!na) return false;
      if (na.length <= 5) {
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
    /sans diplome|aucun diplome|diplome non exige|diplome non requis|pas de diplome|ouvert a tous|tous niveaux|autodidacte|competences prime|seules les competences|formation pratique|cap|bep|btp pratique/.test(norm);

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
      label: 'Compétences & Pratique prioritaires',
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

  const isoMatch = trimmed.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    return buildValidatedIsoDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }

  const slashMatch = trimmed.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/);
  if (slashMatch) {
    let year = Number(slashMatch[3]);
    if (year < 100) year += 2000;
    return buildValidatedIsoDate(year, Number(slashMatch[2]), Number(slashMatch[1]));
  }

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
        if ((refMs - candMs) > 60 * 86400000) {
          year += 1;
          return buildValidatedIsoDate(year, month, day);
        }
      }
      return candidate;
    }
  }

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

  if (!/(?:pas de|hors|sans)\s+stage/.test(norm) && /\b(?:stage|stagiaire|alternance|apprenti|pre-?embauche|internship|intern)\b/.test(norm)) {
    return { id: 'stage', label: 'Stage / Alternance' };
  }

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
 * Radar Anti-Arnaques / Vigilance : détecte des signaux factuels fréquents sur les annonces douteuses.
 * Ton neutre et factuel, jamais accusatoire.
 */
export function detectRiskSignals(job = {}) {
  const title = String(job.title || '');
  const desc = String(job.description || '');
  const company = String(job.company || '');
  const fullText = `${title} ${desc}`;
  const norm = normalizeText(fullText);
  const flags = [];

  if (/(?:frais de dossier|frais d'inscription|frais d inscription|frais d'adhesion|frais d adhesion|frais de candidature|frais de depot|frais d'enregistrement|paiement avant|payer avant|verser une somme|depot de garantie|caution a verser)/.test(norm)) {
    flags.push("Mention de frais de dossier ou de paiement préalable — un recrutement légitime ne demande pas de frais pour postuler.");
  }

  if (/(?:wave|orange money|free money|mobile money|western union|ria)[^.!?\n]{0,55}(?:postuler|inscri|dossier|frais|envoyer|verser|valider|confirmer|depot)|(?:postuler|inscri|dossier|frais|verser|valider)[^.!?\n]{0,55}(?:wave|orange money|free money|mobile money)/.test(norm)) {
    flags.push("Référence à un transfert Wave / Orange Money dans le processus de candidature — vérifiez l'employeur avant tout envoi.");
  }

  const hasQuickGainPhrase = /(?:gain|gagner|revenu)s?\s+(?:rapide|facile|garanti|immediat)/.test(norm)
    || (/(?:\d[\d\s.,]{4,}\s*(?:fcfa|cfa|xof|f)\s*(?:par jour|\/jour|par semaine|\/semaine))/.test(norm) && /(?:sans experience|sans diplome|depuis votre telephone|a domicile|travail facile)/.test(norm))
    || /(?:gagnez|gagner)\s+(?:jusqu'a\s*)?\d[\d\s.,]{4,}\s*(?:fcfa|cfa|xof|f)?\s*(?:par semaine|par jour)/.test(norm);
  if (hasQuickGainPhrase) {
    flags.push("Promesse de gains rapides ou élevés sans prérequis précis — prenez le temps de vérifier l'activité réelle.");
  }

  if (/(?:photo|copie|scan)\s+(?:de\s+)?(?:votre\s+|la\s+)?(?:cni|carte d'identite|carte d identite|passeport|rib|carte bancaire)[^.!?\n]{0,40}(?:whatsapp|avant entretien|pour valider|par mail)/.test(norm)) {
    flags.push("Demande de pièce d'identité ou coordonnées bancaires dès le premier contact — privilégiez d'abord un entretien vérifié.");
  }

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
 * Calcule le score V3 (0 à 99), la ventilation, matchesProfile, le salaire,
 * l'expérience, la date limite ISO et les signaux de vigilance.
 * - Si le profil est personnalisé (targetRole, selectedDomains, customSkills ou isConfigured) :
 *   score fortement personnalisé autour du métier recherché, secteurs, compétences et ville.
 * - Sinon (visiteur neutre explorant tous les métiers) :
 *   score qualité / opportunité universel et équitable (zéro biais Tech).
 */
export function scoreJobForProfile(job, profile = DEFAULT_USER_PROFILE, now = new Date()) {
  const safeProfile = profile && typeof profile === 'object' ? profile : DEFAULT_USER_PROFILE;
  const personalized = isProfilePersonalized(safeProfile);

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
  const ageDays = getJobAgeDays(job.publishedAt, now);

  const hasHfSemantic = typeof job.hfSemanticMatch === 'number' && Number.isFinite(job.hfSemanticMatch);
  const hfClamped = hasHfSemantic ? Math.max(0, Math.min(100, Math.round(job.hfSemanticMatch))) : null;

  let domainAndSkills = 0;
  let eduScore = 15;
  let freshnessScore = 2;
  let contextScore = 2;
  let matchesProfile = true;
  let riskPenalty = 0;
  const reasons = [];

  if (personalized) {
    const normTitle = normalizeText(job.title || '');
    const normDesc = normalizeText(job.description || '');
    const fullNorm = normalizeText(`${job.title || ''} ${job.description || ''} ${skills.join(' ')}`);

    // 1A. Matching métier libre (targetRole)
    const rawTargetRole = String(safeProfile.targetRole || '').trim();
    const { direct: directRoleTerms, synonyms: synonymRoleTerms } = getRoleTermGroups(rawTargetRole);
    let roleScore = 0;
    let roleMatchKind = null;

    if (rawTargetRole) {
      const hasDirectTitle = directRoleTerms.some((t) => matchesKeyword(normTitle, t));
      const hasSynonymTitle = !hasDirectTitle && synonymRoleTerms.some((t) => matchesKeyword(normTitle, t));
      const hasDescRole = !hasDirectTitle && !hasSynonymTitle && (
        directRoleTerms.some((t) => matchesKeyword(normDesc, t))
        || synonymRoleTerms.some((t) => matchesKeyword(normDesc, t))
      );

      if (hasDirectTitle) {
        roleScore = 22;
        roleMatchKind = 'direct-title';
      } else if (hasSynonymTitle) {
        roleScore = 14;
        roleMatchKind = 'synonym-title';
      } else if (hasDescRole) {
        roleScore = 10;
        roleMatchKind = 'description';
      }
    }

    // 1B. Matching secteurs ciblés
    const selectedDomains = new Set(safeProfile.selectedDomains || []);
    const selectedDomainMatches = domains.filter((d) => selectedDomains.has(d));

    // Si seul targetRole est saisi, déduire le secteur implicite pour calibrer le score
    const inferredDomains = (rawTargetRole && selectedDomains.size === 0)
      ? new Set(detectDomains(rawTargetRole, expandRoleTerms(rawTargetRole).join(' ')))
      : new Set();
    const inferredMatches = domains.filter((d) => inferredDomains.has(d));

    // 1C. Matching compétences custom
    const customSkills = safeProfile.customSkills || [];
    let customHits = 0;
    for (const cs of customSkills) {
      const ncs = normalizeText(cs);
      if (!ncs) continue;
      const matched = ncs.length <= 4
        ? new RegExp(`(^|[^a-z0-9])${escapeRegExp(ncs)}([^a-z0-9]|$)`).test(fullNorm)
        : fullNorm.includes(ncs);
      if (matched) customHits += 1;
    }
    const skillBonus = Math.min(12, customHits * 4);

    let domainScore = 0;
    if (rawTargetRole) {
      if (roleScore > 0) {
        const anyDomainHit = selectedDomainMatches.length > 0 || inferredMatches.length > 0;
        domainScore = anyDomainHit ? 20 : 12;
      } else if (selectedDomainMatches.length >= 2) {
        domainScore = 28;
      } else if (selectedDomainMatches.length === 1) {
        domainScore = 22;
      } else if (inferredMatches.length >= 1) {
        domainScore = 10;
      } else {
        domainScore = 2;
      }
      domainAndSkills = Math.min(48, roleScore + domainScore + skillBonus);
    } else {
      if (selectedDomains.size === 0) {
        domainScore = customHits > 0 ? 24 : 20;
      } else if (selectedDomainMatches.length >= 3) {
        domainScore = 36;
      } else if (selectedDomainMatches.length === 2) {
        domainScore = 34;
      } else if (selectedDomainMatches.length === 1) {
        domainScore = 28;
      } else {
        domainScore = 2;
      }
      domainAndSkills = Math.min(48, domainScore + skillBonus);
    }

    // matchesProfile strict : true si targetRole matche OU un secteur sélectionné matche OU >=1 customSkill matche
    const hasCriteria = Boolean(rawTargetRole || selectedDomains.size > 0 || customSkills.length > 0);
    matchesProfile = !hasCriteria || roleScore > 0 || selectedDomainMatches.length > 0 || customHits >= 1;

    // 2. Accessibilité Diplôme / Certifications (max 22 pts)
    const mode = safeProfile.educationMode || 'all';
    if (mode === 'bac-licence-certifs' || mode === 'sans-diplome') {
      if (edu.level === 'sans-diplome' || edu.level === 'bac') {
        eduScore = 20;
      } else if (edu.level === 'licence') {
        eduScore = edu.certificationsAccepted ? 19 : 14;
      } else if (edu.level === 'non-precise') {
        eduScore = 15;
      } else if (edu.level === 'master') {
        eduScore = edu.certificationsAccepted ? 10 : 3;
      }
    } else {
      eduScore = edu.level === 'non-precise' ? 16 : 20;
    }

    if (safeProfile.prioritizeCertifications && edu.certificationsAccepted && edu.level !== 'non-precise') {
      eduScore = Math.min(22, eduScore + 2);
    }

    // 3. Fraîcheur de l'offre (max 16 pts)
    if (ageDays <= 1) freshnessScore = 16;
    else if (ageDays <= 3) freshnessScore = 14;
    else if (ageDays <= 7) freshnessScore = 11;
    else if (ageDays <= 14) freshnessScore = 8;
    else if (ageDays <= 30) freshnessScore = 5;
    else freshnessScore = 2;

    if (daysUntilDeadline !== null && daysUntilDeadline < 0) {
      freshnessScore = 0;
    }

    // 4. Contexte : ville préférée, polyvalence, mode de travail, salaire (max 10 pts)
    contextScore = 2;
    const rawCity = String(safeProfile.preferredCity || safeProfile.city || '').trim();
    const normCity = normalizeText(rawCity);
    const normLoc = normalizeText(job.location || '');
    let cityMatched = false;

    if (normCity) {
      const cityParts = normCity.split(/[/,-]+/).map((s) => s.trim()).filter(Boolean);
      if ((normCity.includes('remote') || normCity.includes('teletravail')) && job.workMode === 'remote') {
        contextScore += 4;
        cityMatched = true;
      } else if (cityParts.some((c) => normLoc.includes(c))) {
        contextScore += 3;
        cityMatched = true;
      } else if (job.workMode === 'remote' || job.workMode === 'hybrid') {
        contextScore += 2;
      }
    } else if (job.workMode === 'remote' || job.workMode === 'hybrid') {
      contextScore += 3;
    } else if (/dakar|senegal/.test(normLoc)) {
      contextScore += 2;
    }

    if (safeProfile.prioritizePolyvalence && (selectedDomainMatches.length >= 2 || /polyvalent|crea|multi|couteau suisse|pme|agence/.test(fullNorm))) {
      contextScore += 4;
    }
    if (salary.hasSalary) {
      contextScore += 1;
    }
    contextScore = Math.min(10, contextScore);

    // Raisons personnalisées
    if (roleMatchKind) {
      reasons.push(`Correspond à votre métier recherché (« ${rawTargetRole} »)`);
    } else if (selectedDomainMatches.length >= 2 && safeProfile.prioritizePolyvalence) {
      reasons.push(`Valorise votre polyvalence (${selectedDomainMatches.length} secteurs combinés)`);
    } else if (selectedDomainMatches.length >= 1) {
      const dObj = DOMAIN_CATALOG.find((d) => d.id === selectedDomainMatches[0]);
      if (dObj) reasons.push(`Secteur ciblé : ${dObj.label}`);
    }

    if (cityMatched && rawCity) {
      reasons.push(`Localisation alignée : ${rawCity}`);
    }
    if (hasHfSemantic && hfClamped >= 75) {
      reasons.push(`Forte proximité sémantique IA (${hfClamped}%)`);
    }
    if (mode === 'bac-licence-certifs' || mode === 'sans-diplome') {
      if (edu.level === 'sans-diplome' || edu.level === 'bac' || edu.level === 'licence') {
        reasons.push(`Accessible sans Bac+5 (${edu.label})`);
      } else if (edu.level === 'master' && edu.certificationsAccepted) {
        reasons.push('Demande Bac+5 mais ouvert aux profils pratiques & certifiés');
      }
    }
    if (daysUntilDeadline !== null && daysUntilDeadline < 0) {
      reasons.push('Date limite dépassée — vérifiez si le poste reste ouvert');
    } else if (daysUntilDeadline !== null && daysUntilDeadline <= 4) {
      reasons.push(`Clôture imminente (J-${daysUntilDeadline}) — candidatez rapidement`);
    } else if (ageDays <= 3) {
      reasons.push('Offre très récente — postulez vite pour être parmi les premiers');
    } else if (ageDays <= 7) {
      reasons.push('Publiée cette semaine — toujours active');
    }
    if (job.workMode === 'remote') {
      reasons.push('100% Télétravail accessible depuis le Sénégal');
    } else if (job.workMode === 'hybrid') {
      reasons.push('Format hybride flexible');
    }
  } else {
    // MODE NEUTRE UNIVERSEL (visiteur public explorant tous les métiers sans biais Tech)
    matchesProfile = true;

    // 1. Complétude & qualité de l'offre (max 42 pts)
    const descLen = String(job.description || '').trim().length;
    const normComp = normalizeText(job.company || '');
    const hasRealCompany = Boolean(normComp) && !/^(?:recruteur|confidentiel|inconnu|non precise|entreprise locale|societe de la place|recruteur \(post reseau social\))$/.test(normComp);
    const hasDirectContactOrUrl = Boolean(job.applyEmail || job.applyPhone || isDirectOfferUrl(job.url));

    domainAndSkills = 22;
    if (descLen >= 110) domainAndSkills += 8;
    else if (descLen >= 45) domainAndSkills += 4;
    if (hasRealCompany) domainAndSkills += 4;
    if (hasDirectContactOrUrl) domainAndSkills += 4;
    if (domains.length >= 1) domainAndSkills += 4;
    domainAndSkills = Math.min(42, domainAndSkills);

    // 2. Accessibilité (max 22 pts)
    if (edu.level === 'sans-diplome' || edu.level === 'bac') eduScore = 20;
    else if (edu.level === 'licence') eduScore = 18;
    else if (edu.level === 'non-precise') eduScore = 16;
    else if (edu.level === 'master') eduScore = edu.certificationsAccepted ? 14 : 11;

    if (edu.certificationsAccepted && edu.level !== 'non-precise') {
      eduScore = Math.min(22, eduScore + 2);
    }

    // 3. Fraîcheur (max 22 pts)
    if (ageDays <= 1) freshnessScore = 22;
    else if (ageDays <= 3) freshnessScore = 19;
    else if (ageDays <= 7) freshnessScore = 15;
    else if (ageDays <= 14) freshnessScore = 10;
    else if (ageDays <= 30) freshnessScore = 6;
    else freshnessScore = 3;

    if (daysUntilDeadline !== null && daysUntilDeadline < 0) {
      freshnessScore = 0;
    }

    // 4. Transparence, contact direct & localisation (max 12 pts)
    contextScore = 3;
    if (salary.hasSalary) contextScore += 4;
    if (job.applyEmail || job.applyPhone) contextScore += 2;
    if (job.workMode === 'remote' || job.workMode === 'hybrid') {
      contextScore += 2;
    } else if (/senegal|dakar|thies|saint-louis|kaolack|ziguinchor|mbour|touba|diourbel|louga|kolda|tambacounda/.test(normalizeText(job.location || ''))) {
      contextScore += 2;
    }
    contextScore = Math.min(12, contextScore);

    if (risk.level === 'caution') {
      riskPenalty = 10;
    }

    // Raisons neutres universelles
    if (domains.length >= 1) {
      const dObj = DOMAIN_CATALOG.find((d) => d.id === domains[0]);
      if (dObj) reasons.push(`Secteur : ${dObj.label}`);
    }
    if (daysUntilDeadline !== null && daysUntilDeadline < 0) {
      reasons.push('Date limite dépassée — vérifiez si le poste reste ouvert');
    } else if (daysUntilDeadline !== null && daysUntilDeadline <= 4) {
      reasons.push(`Clôture imminente (J-${daysUntilDeadline}) — candidatez rapidement`);
    } else if (ageDays <= 3) {
      reasons.push('Offre très récente — postulez rapidement');
    } else if (ageDays <= 7) {
      reasons.push('Publiée cette semaine');
    }
    if (salary.hasSalary) {
      reasons.push(`Rémunération annoncée : ${salary.display}`);
    } else if (job.workMode === 'remote') {
      reasons.push('100% Télétravail accessible depuis le Sénégal');
    } else if (edu.level === 'sans-diplome' || edu.level === 'bac') {
      reasons.push(`Poste accessible (${edu.label})`);
    } else if (job.applyEmail || job.applyPhone) {
      reasons.push('Contact direct disponible pour postuler');
    }
  }

  const baseScore = domainAndSkills + eduScore + freshnessScore + contextScore - riskPenalty;
  const blendedScore = hasHfSemantic
    ? Math.round(baseScore * 0.8 + hfClamped * 0.2)
    : baseScore;

  const totalScore = Math.max(10, Math.min(99, Math.round(blendedScore)));

  let tier = { id: 'explore', label: 'À explorer', badgeClass: 'tier-explore', icon: 'bookmark-simple' };
  if (totalScore >= 85) {
    tier = { id: 'top', label: 'Priorité haute', badgeClass: 'tier-top', icon: 'lightning' };
  } else if (totalScore >= 72) {
    tier = { id: 'high', label: 'Très recommandé', badgeClass: 'tier-high', icon: 'star' };
  } else if (totalScore >= 58) {
    tier = { id: 'good', label: 'Bon match', badgeClass: 'tier-good', icon: 'check-circle' };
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
    matchesProfile,
    isPersonalized: personalized,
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
  const primaryDomain = DOMAIN_CATALOG.find((d) => d.id === analysis.domains?.[0]);
  const modeLabel = job.workMode === 'remote'
    ? 'en 100% télétravail'
    : job.workMode === 'hybrid'
      ? 'en format hybride'
      : `basé à ${job.location || 'Dakar, Sénégal'}`;
  const eduHint = analysis.education?.certificationsAccepted
    ? 'Profil orienté compétences pratiques et expérience terrain bienvenu.'
    : `Niveau annoncé : ${analysis.education?.label || 'à vérifier sur la fiche'}.`;

  const fallbackFocus = primaryDomain ? primaryDomain.label : 'compétences terrain et polyvalence';
  return `${job.company || 'Cette structure'} recrute un(e) ${job.title} (${modeLabel}, ${job.contractType || 'CDI / CDD'}). Compétences clés repérées : ${topSkills || fallbackFocus}. ${eduHint}`;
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
 * Génère un message de candidature 100% dynamique selon le métier du candidat,
 * ses compétences, les compétences de l'offre et le secteur du poste.
 * Formats supportés : 'email' | 'whatsapp' | 'linkedin'.
 */
export function generateApplicationPitch(job, analysis = {}, candidateContext = {}, format = 'email') {
  const fmt = ['email', 'whatsapp', 'linkedin'].includes(format) ? format : 'email';
  const fullName = String(candidateContext.fullName || '').trim() || '[Votre Prénom & Nom]';
  const phone = String(candidateContext.phone || '').trim() || '[Votre Téléphone / WhatsApp]';
  const hasPortfolio = Boolean(String(candidateContext.portfolioUrl || '').trim());
  const portfolioUrl = String(candidateContext.portfolioUrl || '').trim();

  const domains = (analysis.domains && analysis.domains.length > 0)
    ? analysis.domains
    : detectDomains(job.title || '', job.description || '');
  const primaryDomainId = domains[0] || '';
  const primaryDomainObj = DOMAIN_CATALOG.find((d) => d.id === primaryDomainId) || null;
  const isDigitalSector = DIGITAL_DOMAINS.has(primaryDomainId);

  const jobSkills = (analysis.skills && analysis.skills.length > 0)
    ? analysis.skills
    : extractSkills(`${job.title || ''} ${job.description || ''}`);
  const userSkills = Array.isArray(candidateContext.customSkills)
    ? candidateContext.customSkills.map((s) => String(s || '').trim()).filter(Boolean)
    : [];

  const gap = computeSkillGap(jobSkills, userSkills);
  const highlightedSkills = (
    gap.matched.length > 0
      ? gap.matched
      : (jobSkills.length > 0 ? jobSkills : userSkills)
  ).slice(0, 4);

  const matchedSkillsText = highlightedSkills.join(', ')
    || (primaryDomainObj ? primaryDomainObj.shortLabel : 'les missions clés du poste');

  const candidateRole = String(candidateContext.targetRole || '').trim();
  const roleIntro = candidateRole
    ? `En tant que ${candidateRole} opérationnel(le) et rigoureux(se)`
    : (primaryDomainObj
      ? `Professionnel(le) motivé(e) dans le domaine ${primaryDomainObj.label}`
      : 'Candidat(e) rigoureux(se) et immédiatement opérationnel(le)');

  const sectorAngle = SECTOR_PITCH_ANGLES[primaryDomainId]
    || 'le sérieux, la rigueur au quotidien, le sens du service et l’engagement sur le terrain';

  const strengthsList = (userSkills.length > 0 ? userSkills : highlightedSkills).slice(0, 5).join(', ');

  const hasNamedCompany = Boolean(job.company) && !/confidentiel|entreprise locale|société de la place|recruteur\s*\(/i.test(job.company);
  const greeting = hasNamedCompany
    ? `Bonjour l'équipe ${job.company},`
    : 'Bonjour Madame, Monsieur,';

  if (fmt === 'whatsapp') {
    const proofLine = hasPortfolio
      ? `Portfolio / références : ${portfolioUrl}`
      : (isDigitalSector
        ? 'Je peux vous transmettre mon CV et des exemples concrets de mes réalisations dès maintenant.'
        : 'Je peux vous transmettre mon CV et mes références professionnelles dès maintenant.');
    const signOff = candidateContext.fullName
      ? `${fullName}${candidateContext.phone ? ` (${phone})` : ''}`
      : `${fullName} — ${phone}`;
    const waPersona = candidateRole
      ? `En tant que ${candidateRole} opérationnel(le) (${matchedSkillsText}), je suis disponible immédiatement.`
      : `Profil opérationnel sur ${matchedSkillsText}, je suis disponible immédiatement pour ce poste.`;

    return `${greeting}
Je vous contacte suite à votre offre de "${job.title}". ${waPersona}
${proofLine}
Seriez-vous disponible pour un bref échange ? Merci, ${signOff}.`;
  }

  if (fmt === 'linkedin') {
    const titleShort = String(job.title || 'ce poste').length > 48
      ? `${String(job.title).slice(0, 45).trim()}...`
      : String(job.title || 'ce poste');
    const companyPart = hasNamedCompany ? ` chez ${job.company}` : '';
    const topTwoSkills = highlightedSkills.slice(0, 2).join(' & ')
      || (primaryDomainObj ? primaryDomainObj.shortLabel : 'expérimenté');
    const liPersona = candidateRole
      ? `${candidateRole} (${topTwoSkills})`
      : `Profil opérationnel (${topTwoSkills})`;
    const signer = candidateContext.fullName ? ` — ${fullName}` : '';

    let note = `Bonjour, votre offre "${titleShort}"${companyPart} m'intéresse vivement. ${liPersona}, disponible immédiatement, je serais ravi d'échanger avec vous.${signer}`;
    if (note.length > 289) {
      note = `Bonjour, intéressé par "${titleShort}"${companyPart}. ${liPersona}, disponible pour échanger.${signer}`;
    }
    if (note.length > 289) {
      note = `${note.slice(0, 286).trim()}...`;
    }
    return note;
  }

  // Format Email professionnel structuré (100% adapté au métier et au secteur)
  const sectorNameClause = primaryDomainObj ? ` dans le secteur ${primaryDomainObj.label}` : '';
  const closingProof = strengthsList
    ? `Vous trouverez ci-joint mon CV mettant en avant mes atouts clés (${strengthsList}). `
    : 'Vous trouverez ci-joint mon CV détaillant mon parcours. ';
  const trialText = isDigitalSector
    ? 'Je suis disponible dès maintenant pour un échange rapide ou un test pratique.'
    : 'Je suis disponible dès maintenant pour un entretien ou un essai pratique.';
  const contactLine = hasPortfolio
    ? `${phone} — ${portfolioUrl}`
    : (isDigitalSector ? `${phone} — [Lien Portfolio / LinkedIn]` : phone);

  return `Objet : Candidature — ${job.title}

${greeting}

Votre offre pour le poste de "${job.title}" a retenu toute mon attention. ${roleIntro}, je maîtrise directement les compétences attendues : ${matchedSkillsText}.

Mon expérience pratique${sectorNameClause} repose sur des bases concrètes : ${sectorAngle}. Cela me permet d'être opérationnel(le) rapidement et d'apporter une vraie valeur ajoutée à votre équipe.

${closingProof}${trialText}

Bien cordialement,
${fullName}
${contactLine}`;
}

/**
 * Génère 3 questions d'entretien probables + conseil rapide adaptés aux 15 secteurs & compétences du poste.
 */
export function generateInterviewQuestions(job = {}, analysis = {}) {
  const domains = (analysis.domains && analysis.domains.length > 0)
    ? analysis.domains
    : detectDomains(job.title, job.description);
  const skills = (analysis.skills && analysis.skills.length > 0)
    ? analysis.skills
    : extractSkills(`${job.title || ''} ${job.description || ''}`);
  const title = job.title || 'ce poste';
  const primaryDomainId = domains[0] || '';
  const isDigitalSector = DIGITAL_DOMAINS.has(primaryDomainId);

  const domainQuestionBank = {
    'restauration-alimentation': {
      focus: 'Hygiène HACCP & Maîtrise Métier',
      question: 'Comment assurez-vous le respect strict de la chaîne du froid, de l’hygiène (HACCP) et de la qualité des préparations ou découpes lors des pics d’affluence ?',
      tip: 'Citez des réflexes concrets : contrôle des températures, nettoyage du plan de travail, gestion FIFO des stocks, réduction des pertes et accueil client.'
    },
    'commerce-vente': {
      focus: 'Vente, Conseil & Fidélisation',
      question: `Un client hésite sur le prix ou la qualité d’un produit chez ${job.company || 'notre enseigne'} : comment menez-vous l’échange pour conclure la vente ?`,
      tip: 'Montrez votre méthode : écoute des besoins, reformulation, mise en avant de la valeur du produit et suivi après-vente pour fidéliser.'
    },
    'btp-artisanat': {
      focus: 'Technique, Sécurité & Délais',
      question: 'Décrivez une intervention ou un chantier complexe que vous avez réalisé : comment avez-vous garanti la qualité des finitions et la sécurité ?',
      tip: 'Détaillez le diagnostic initial, le choix des matériaux/outils, le respect des consignes de sécurité et la livraison dans les délais.'
    },
    'transport-logistique': {
      focus: 'Ponctualité, Sécurité & Stocks',
      question: 'Comment organisez-vous vos tournées, livraisons ou mouvements de stock pour éviter les retards, erreurs ou avaries ?',
      tip: 'Parlez de vérification avant départ (véhicule/documents/bons), d’anticipation du trafic à Dakar/régions et de suivi rigoureux des inventaires.'
    },
    'sante-social': {
      focus: 'Protocoles & Prise en charge',
      question: 'Comment gérez-vous une situation d’urgence ou un patient/bénéficiaire inquiet tout en respectant rigoureusement les protocoles médicaux et de confidentialité ?',
      tip: 'Valorisez votre calme, le respect des procédures d’hygiène et de traçabilité, la communication claire et le travail en coordination avec l’équipe.'
    },
    'data-finance': {
      focus: 'Fiabilité Chiffrée & Reporting',
      question: 'Comment garantissez-vous la fiabilité de vos écritures comptables, rapprochements ou tableaux de bord avant leur présentation à la direction ?',
      tip: 'Expliquez vos contrôles croisés (SYSCOHADA, lettrage, nettoyage Power Query/Excel) et votre capacité à résumer 4 à 5 indicateurs clés.'
    },
    'admin-rh-juridique': {
      focus: 'Organisation & Confidentialité',
      question: 'Comment organisez-vous le suivi de plusieurs dossiers administratifs, RH ou juridiques prioritaires avec des échéances serrées ?',
      tip: 'Présentez votre méthode de classement, vos tableaux de suivi des échéances, votre rigueur rédactionnelle et votre sens de la confidentialité.'
    },
    'tech-dev-ia': {
      focus: 'Technique, Fiabilité & Livraison',
      question: 'Parlez-nous d’un projet technique, site web, outil ou automatisation que vous avez livré : comment avez-vous géré les bugs, la sécurité et les tests ?',
      tip: 'Utilisez le format Problème → Solution technique → Résultat mesurable (temps gagné, performance, fiabilité en production).'
    },
    'marketing-media': {
      focus: 'Création & Impact Mesurable',
      question: `Comment structureriez-vous la stratégie éditoriale, visuelle ou vidéo des 30 premiers jours pour ${job.company || 'notre marque'} ?`,
      tip: 'Proposez 3 piliers de contenu concrets, un rythme de publication réaliste et 2 indicateurs suivis (portée, demandes clients, conversions).'
    },
    'education-formation': {
      focus: 'Pédagogie & Gestion de Groupe',
      question: 'Comment adaptez-vous votre pédagogie face à des élèves ou apprenants ayant des niveaux et des rythmes d’apprentissage différents ?',
      tip: 'Donnez un exemple concret d’exercice différencié, de suivi individuel et d’évaluation permettant de mesurer la progression.'
    },
    'hotellerie-tourisme': {
      focus: 'Standards d’Accueil & Service',
      question: 'Un client est mécontent de sa chambre, de sa réservation ou de son accueil : quelle est votre attitude étape par étape ?',
      tip: 'Insistez sur le sourire, l’écoute sans interrompre, la proposition immédiate d’une solution concrète et le suivi pour vérifier sa satisfaction.'
    },
    'industrie-energie': {
      focus: 'Production & Normes QHSE',
      question: 'Que faites-vous si vous constatez une anomalie sur une machine, un équipement ou une consigne de sécurité pendant la production ?',
      tip: 'Mettez en avant la sécurité prioritaire, l’arrêt/signalement selon la procédure QHSE, la traçabilité de l’incident et la proposition d’action corrective.'
    },
    'agriculture-elevage': {
      focus: 'Suivi Terrain & Rendement',
      question: 'Comment suivez-vous la santé des cultures ou du cheptel et comment anticipez-vous les aléas climatiques ou sanitaires ?',
      tip: 'Appuyez-vous sur des exemples terrain : calendrier cultural/sanitaire, contrôle quotidien, gestion de l’eau/intrants et suivi des rendements.'
    },
    'ong-projets': {
      focus: 'Coordination & Suivi-Évaluation',
      question: 'Comment assurez-vous la coordination entre le terrain, les partenaires locaux et les exigences de reporting des bailleurs ?',
      tip: 'Illustrez avec un projet concret : indicateurs de suivi-évaluation, écoute des bénéficiaires, gestion des imprévus et respect des délais.'
    },
    'services-polyvalent': {
      focus: 'Fiabilité, Discrétion & Polyvalence',
      question: 'Dans un poste de terrain avec plusieurs demandes simultanées, comment organisez-vous votre journée pour que rien ne soit oublié ?',
      tip: 'Montrez votre sens des priorités, votre ponctualité, votre vigilance et votre capacité à rendre compte clairement à votre responsable.'
    }
  };

  const questions = [];
  for (const domId of domains) {
    if (questions.length >= 2) break;
    if (domainQuestionBank[domId]) {
      questions.push({ ...domainQuestionBank[domId] });
    }
  }

  if (skills.length > 0 && questions.length < 3) {
    const keySkills = skills.slice(0, 3).join(', ');
    questions.push({
      focus: 'Mise en situation pratique',
      question: `Si nous vous proposons un essai pratique sur ${keySkills}, quelle réalisation ou expérience passée illustre le mieux votre savoir-faire ?`,
      tip: isDigitalSector
        ? `Gardez 2 ou 3 démonstrations prêtes à partager sur téléphone ou écran (captures, liens live ou fichiers) prouvant votre maîtrise de ${keySkills}.`
        : `Préparez 2 exemples concrets tirés de vos expériences précédentes démontrant votre maîtrise pratique de ${keySkills}.`
    });
  }

  const fallbacks = [
    {
      focus: 'Prise de poste (30 jours)',
      question: `Quelles seraient vos priorités lors de vos premières semaines en tant que ${title} ?`,
      tip: 'Montrez une approche structurée : 1) bien comprendre les habitudes et attentes de l’équipe, 2) être fiable dès les premiers jours, 3) proposer des améliorations simples.'
    },
    {
      focus: 'Méthode & Fiabilité',
      question: 'Comment réagissez-vous lorsque la charge de travail augmente soudainement ou qu’un imprévu survient ?',
      tip: 'Donnez un exemple réel où vous êtes resté(e) calme, organisé(e) et efficace sous pression tout en prévenant votre équipe.'
    },
    {
      focus: 'Motivation & Valeur ajoutée',
      question: `Qu’est-ce qui vous motive à rejoindre ${job.company || 'notre équipe'} et qu’allez-vous nous apporter dès le premier mois ?`,
      tip: 'Valorisez votre sérieux, votre disponibilité immédiate, votre savoir-faire terrain et votre envie de vous investir durablement.'
    }
  ];

  for (const fb of fallbacks) {
    if (questions.length >= 3) break;
    questions.push(fb);
  }

  return questions.slice(0, 3);
}

/**
 * Analyse 100% locale d'un texte de CV collé par le candidat (tous les 15 secteurs).
 * Extrait compétences, domaines, suggestion de métier (targetRole), ville, diplôme et coordonnées.
 */
export function analyzeCandidateCvText(cvText = '') {
  const raw = String(cvText || '').trim();
  if (!raw) {
    return {
      skills: [],
      domains: [],
      targetRole: '',
      preferredCity: '',
      educationLevel: 'non-precise',
      educationLabel: 'Diplôme non précisé',
      educationMode: 'all',
      contact: { fullName: '', email: '', phone: '', portfolioUrl: '' },
      summary: 'Collez le texte de votre CV pour détecter automatiquement votre métier, vos compétences et vos secteurs.'
    };
  }

  const skills = extractSkills(raw, { maxSkills: 16, includeExtra: true });
  const norm = normalizeText(raw);

  const domainScores = [];
  for (const domain of DOMAIN_CATALOG) {
    let hits = 0;
    for (const kw of (domain.titleKeywords || [])) {
      if (matchesKeyword(norm, kw, domain.id)) hits += 2;
    }
    for (const kw of (domain.bodyKeywords || [])) {
      if (matchesKeyword(norm, kw, domain.id)) hits += 1;
    }
    if (hits >= 2) {
      domainScores.push({ id: domain.id, hits });
    }
  }
  domainScores.sort((a, b) => b.hits - a.hits);
  const domains = domainScores.slice(0, 5).map((d) => d.id);

  const edu = detectEducationRequirements(raw);
  let educationMode = 'bac-licence-certifs';
  if (edu.level === 'master') educationMode = 'master';
  else if (edu.level === 'sans-diplome') educationMode = 'sans-diplome';
  else if (edu.level === 'non-precise') educationMode = 'all';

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
  const targetRole = extractCandidateRoleFromCv(raw, fullName, domains, skills);
  const preferredCity = extractCityFromText(raw.split(/\r?\n/).slice(0, 8).join(' '));

  const rolePart = targetRole ? `métier « ${targetRole} », ` : '';
  const summary = `CV analysé : ${rolePart}${skills.length} compétence${skills.length > 1 ? 's' : ''} et ${domains.length} secteur${domains.length > 1 ? 's' : ''} détecté${domains.length > 1 ? 's' : ''} (${edu.label}).`;

  return {
    skills,
    domains,
    targetRole,
    preferredCity,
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
  const detectedCity = extractCityFromText(text);

  const job = {
    id: `custom-${Date.now()}`,
    title,
    company: options.company?.trim() || 'Recruteur (Post Réseau Social)',
    location: options.location?.trim() || (isRemote ? 'Télétravail / Sénégal' : `${detectedCity || 'Dakar'}, Sénégal`),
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
    onlyForProfile = false,
    sortBy = 'priority'     // 'priority' | 'recent' | 'deadline'
  } = filters;

  const normSearch = normalizeText(search);
  const personalized = isProfilePersonalized(profile);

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
    const { ageDays, domains, education, experience, salary, matchesProfile } = job._analysis;

    // 0. Filtre "Pour mon profil" (actif quand le profil est personnalisé)
    if (onlyForProfile && personalized && !matchesProfile) {
      return false;
    }

    // 1. Période (jour / semaine / mois)
    if (timeframe === 'today' && ageDays > 1) return false;
    if (timeframe === 'week' && ageDays > 7) return false;
    if (timeframe === 'month' && ageDays > 31) return false;

    // 2. Domaine / Secteur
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
    if (educationFilter === 'master' && education.level !== 'master') {
      return false;
    }

    // 6. Expérience & Salaire
    if (experienceFilter !== 'all' && experience.id !== experienceFilter) {
      return false;
    }
    if (onlyWithSalary && !salary.hasSalary) {
      return false;
    }

    // 7. Recherche texte libre
    if (normSearch) {
      const domainLabels = domains
        .map((id) => DOMAIN_CATALOG.find((d) => d.id === id)?.label || '')
        .join(' ');
      const haystack = normalizeText(
        `${job.title} ${job.company} ${job.location} ${job.source} ${job.description} ${(job._analysis.skills || []).join(' ')} ${domainLabels}`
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
  // Garder 'ia' / 'ai' pour la comparaison userSkill <-> jobSkill (ex: userSkill "IA" matche "IA Générative")
  if (jobSkill === 'IA Générative' && !jobAliases.includes('ia')) {
    jobAliases.push('ia', 'ai');
  }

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

function extractCandidateRoleFromCv(raw, fullName, domains, skills) {
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 6);
  const normName = normalizeText(fullName || '');

  for (const line of lines) {
    const normLine = normalizeText(line);
    if (!normLine || normLine === normName) continue;
    if (/@|https?:\/\/|www\.|\+?\d{5,}|^(?:email|tel|telephone|portfolio|adresse|profil|competences|experience|formation)\s*:/i.test(line)) {
      continue;
    }
    // Enlever la localisation éventuelle en fin de ligne ("— Dakar, Sénégal", "| Dakar")
    const stripped = line
      .split(/\s*[—–|]\s*/)[0]
      .replace(/^[•\-–*#\s]+|[•\-–*#\s.,;]+$/g, '')
      .trim();
    if (stripped.length >= 3 && stripped.length <= 72) {
      const matchedDoms = detectDomains(stripped, '');
      if (matchedDoms.length > 0 || extractSkills(stripped, { includeExtra: true }).length > 0) {
        return stripped;
      }
    }
  }

  if (skills.length > 0) return skills[0];
  const domObj = DOMAIN_CATALOG.find((d) => d.id === domains[0]);
  return domObj ? domObj.shortLabel : '';
}

function extractCityFromText(text = '') {
  const norm = normalizeText(text);
  if (!norm) return '';
  for (const city of SENEGAL_CITIES) {
    if (matchesKeyword(norm, city)) {
      return city === 'Thies' ? 'Thiès' : city;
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
    'sans-diplome': 'Compétences & Pratique prioritaires',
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
