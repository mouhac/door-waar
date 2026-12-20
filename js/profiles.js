/**
 * Door Waar — Gestionnaire Multi-Profils Local & Modèles Rapides (V3, Zéro Compte).
 *
 * Permet à tout visiteur au Sénégal (boucher, chauffeur, infirmier, commercial,
 * artisan, comptable, développeur ou famille gérant plusieurs chercheurs d'emploi
 * sur un même téléphone) de créer, basculer et sauvegarder plusieurs profils
 * localement dans `localStorage`, sans création de compte ni serveur.
 *
 * Zéro dépendance externe. 100% compatible navigateur (ES modules) et Node.js.
 */

export const PROFILES_STORAGE_KEY = 'doorwaar_profiles_v3';
export const LEGACY_PROFILE_STORAGE_KEY = 'doorwaar_profile_v2';

/**
 * Catalogue officiel des 15 identifiants de secteurs Door Waar V3.
 */
export const V3_SECTOR_IDS = Object.freeze([
  'restauration-alimentation',
  'commerce-vente',
  'btp-artisanat',
  'transport-logistique',
  'sante-social',
  'data-finance',
  'admin-rh-juridique',
  'tech-dev-ia',
  'marketing-media',
  'education-formation',
  'hotellerie-tourisme',
  'industrie-energie',
  'agriculture-elevage',
  'ong-projets',
  'services-polyvalent'
]);

const V3_SECTOR_SET = new Set(V3_SECTOR_IDS);

/**
 * Table de migration des anciens identifiants de domaines V2 vers les secteurs V3.
 */
export const LEGACY_DOMAIN_MIGRATION_MAP = Object.freeze({
  'community-social': 'marketing-media',
  'wordpress-web': 'tech-dev-ia',
  'ia-automatisation': 'tech-dev-ia',
  'video-motion': 'marketing-media',
  'dev-apps': 'tech-dev-ia',
  'data-bi': 'data-finance',
  'polyvalent-digital': 'services-polyvalent'
});

/**
 * Villes et zones principales du Sénégal + option Télétravail.
 * La chaîne vide '' représente "Toutes les villes".
 */
export const SENEGAL_CITIES = Object.freeze([
  '',
  'Dakar',
  'Thiès',
  'Saint-Louis',
  'Mbour / Saly',
  'Touba',
  'Kaolack',
  'Ziguinchor',
  'Diourbel',
  'Remote / Télétravail'
]);

/**
 * 8 modèles de démarrage rapide couvrant tous les grands métiers au Sénégal.
 */
export const PROFILE_PRESETS = Object.freeze([
  Object.freeze({
    id: 'all',
    label: 'Explorer tous les métiers',
    shortLabel: 'Tous les métiers',
    description: 'Mode neutre sans filtre métier : explore toutes les offres actives au Sénégal et en télétravail.',
    icon: 'briefcase',
    isConfigured: false,
    targetRole: '',
    selectedDomains: Object.freeze([]),
    customSkills: Object.freeze([]),
    educationMode: 'all',
    workModePreference: 'all',
    city: ''
  }),
  Object.freeze({
    id: 'restauration-boucherie',
    label: 'Restauration, Boucherie & Métiers de bouche',
    shortLabel: 'Restauration & Boucherie',
    description: 'Bouchers, cuisiniers, boulangers, pâtissiers, serveurs et métiers agroalimentaires.',
    icon: 'utensils',
    isConfigured: true,
    targetRole: 'Boucher / Cuisinier',
    selectedDomains: Object.freeze(['restauration-alimentation']),
    customSkills: Object.freeze(['Boucherie & Découpe', 'Hygiène HACCP', 'Cuisine / Restauration']),
    educationMode: 'sans-diplome',
    workModePreference: 'onsite',
    city: ''
  }),
  Object.freeze({
    id: 'commerce-vente',
    label: 'Commerce, Vente & Relation Client',
    shortLabel: 'Commerce & Vente',
    description: 'Commerciaux terrain, vendeurs boutique, caissiers, téléconseillers et responsables magasin.',
    icon: 'shopping-bag',
    isConfigured: true,
    targetRole: 'Commercial / Vendeur',
    selectedDomains: Object.freeze(['commerce-vente']),
    customSkills: Object.freeze(['Vente & Conseil', 'Relation client', 'Caisse / Encaissement']),
    educationMode: 'bac-licence-certifs',
    workModePreference: 'all',
    city: ''
  }),
  Object.freeze({
    id: 'btp-artisanat',
    label: 'BTP, Artisanat & Maintenance',
    shortLabel: 'BTP & Artisanat',
    description: 'Électriciens, plombiers, maçons, soudeurs, mécaniciens, techniciens climatisation et maintenance.',
    icon: 'wrench',
    isConfigured: true,
    targetRole: 'Technicien / Artisan',
    selectedDomains: Object.freeze(['btp-artisanat']),
    customSkills: Object.freeze(['Électricité', 'Plomberie', 'Maintenance']),
    educationMode: 'sans-diplome',
    workModePreference: 'onsite',
    city: ''
  }),
  Object.freeze({
    id: 'transport-logistique',
    label: 'Transport, Chauffeurs & Logistique',
    shortLabel: 'Transport & Logistique',
    description: 'Chauffeurs poids lourds / VTC, livreurs, magasiniers, gestionnaires de stock et transitaires.',
    icon: 'truck',
    isConfigured: true,
    targetRole: 'Chauffeur / Logisticien',
    selectedDomains: Object.freeze(['transport-logistique']),
    customSkills: Object.freeze(['Permis B/C/D', 'Livraison / Logistique', 'Gestion de stock']),
    educationMode: 'sans-diplome',
    workModePreference: 'onsite',
    city: ''
  }),
  Object.freeze({
    id: 'sante-social',
    label: 'Santé, Pharmacie & Paramédical',
    shortLabel: 'Santé & Pharmacie',
    description: 'Infirmiers, aides-soignants, préparateurs en pharmacie, sages-femmes, laborantins et médecins.',
    icon: 'heart-pulse',
    isConfigured: true,
    targetRole: 'Infirmier / Santé',
    selectedDomains: Object.freeze(['sante-social']),
    customSkills: Object.freeze(['Soins infirmiers', 'Pharmacie']),
    educationMode: 'bac-licence-certifs',
    workModePreference: 'onsite',
    city: ''
  }),
  Object.freeze({
    id: 'finance-admin',
    label: 'Finance, Comptabilité & Admin',
    shortLabel: 'Finance & Admin',
    description: 'Comptables SYSCOHADA, assistants administratifs, gestionnaires RH, contrôleurs et juristes.',
    icon: 'calculator',
    isConfigured: true,
    targetRole: 'Comptable / Assistant',
    selectedDomains: Object.freeze(['data-finance', 'admin-rh-juridique']),
    customSkills: Object.freeze(['Comptabilité SYSCOHADA', 'Excel avancé', 'Secrétariat / Bureautique']),
    educationMode: 'bac-licence-certifs',
    workModePreference: 'all',
    city: ''
  }),
  Object.freeze({
    id: 'tech-digital',
    label: 'Tech, Digital & Télétravail',
    shortLabel: 'Tech & Digital',
    description: 'Développeurs, WordPress, Community Managers, IA générative, Data / Power BI et postes remote.',
    icon: 'cpu',
    isConfigured: true,
    targetRole: 'Développeur / Digital',
    selectedDomains: Object.freeze(['tech-dev-ia', 'marketing-media', 'data-finance']),
    customSkills: Object.freeze(['WordPress', 'Community Management', 'IA Générative', 'Power BI']),
    educationMode: 'bac-licence-certifs',
    workModePreference: 'all',
    city: ''
  })
]);

const VALID_EDUCATION_MODES = new Set(['all', 'sans-diplome', 'bac-licence-certifs', 'master']);
const VALID_WORK_MODES = new Set(['all', 'onsite', 'hybrid', 'remote']);

/* ============================ Utilitaires internes ============================ */

function cleanText(value, fallback = '') {
  if (typeof value !== 'string') return fallback;
  return value.replace(/\s+/g, ' ').trim();
}

function cleanStringList(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const cleaned = cleanText(String(item ?? ''));
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

/**
 * Normalise et migre une liste d'identifiants de domaines (V2 ou V3) vers les 15 secteurs V3 uniques.
 */
export function normalizeDomainIds(rawDomains) {
  if (!Array.isArray(rawDomains)) return [];
  const out = [];
  const seen = new Set();
  for (const rawId of rawDomains) {
    const id = cleanText(String(rawId ?? '')).toLowerCase();
    if (!id) continue;
    const mapped = LEGACY_DOMAIN_MIGRATION_MAP[id] || id;
    if (!V3_SECTOR_SET.has(mapped) || seen.has(mapped)) continue;
    seen.add(mapped);
    out.push(mapped);
  }
  return out;
}

function derivePreferredLocations(city = '', explicitLocations = null) {
  if (Array.isArray(explicitLocations) && explicitLocations.length > 0) {
    return cleanStringList(explicitLocations.map((loc) => String(loc).toLowerCase()));
  }
  const cleanCity = cleanText(city);
  if (!cleanCity) {
    return ['senegal', 'dakar', 'remote', 'international'];
  }
  const norm = cleanCity
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (norm.includes('remote') || norm.includes('teletravail')) {
    return ['remote', 'teletravail', 'international', 'senegal'];
  }
  const cityTokens = norm
    .split(/[/,\-]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return cleanStringList([...cityTokens, 'senegal']);
}

function generateProfileId(prefix = 'profile', existingIds = new Set()) {
  const baseSlug = cleanText(prefix, 'profile')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'profile';

  const rand = Math.random().toString(36).slice(2, 7);
  let candidate = `${baseSlug}-${Date.now().toString(36)}-${rand}`;
  let counter = 2;
  while (existingIds.has(candidate)) {
    candidate = `${baseSlug}-${Date.now().toString(36)}-${rand}-${counter}`;
    counter += 1;
  }
  return candidate;
}

function computeIsConfigured(profile) {
  return Boolean(
    cleanText(profile.targetRole)
    || (Array.isArray(profile.selectedDomains) && profile.selectedDomains.length > 0)
    || (Array.isArray(profile.customSkills) && profile.customSkills.length > 0)
    || cleanText(profile.city)
    || (profile.educationMode && profile.educationMode !== 'all')
    || (profile.workModePreference && profile.workModePreference !== 'all')
  );
}

function normalizeProfile(raw, fallbackId = null) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const nowIso = new Date().toISOString();

  const selectedDomains = normalizeDomainIds(src.selectedDomains);
  const customSkills = cleanStringList(src.customSkills);
  const targetRole = cleanText(src.targetRole, '');
  const city = cleanText(src.city ?? src.preferredCity, '');
  const educationMode = VALID_EDUCATION_MODES.has(src.educationMode) ? src.educationMode : 'all';
  const workModePreference = VALID_WORK_MODES.has(src.workModePreference) ? src.workModePreference : 'all';

  const base = {
    id: cleanText(src.id) || fallbackId || generateProfileId('profile'),
    presetId: cleanText(src.presetId) || 'custom',
    name: cleanText(src.name) || 'Explorer tous les métiers',
    isConfigured: typeof src.isConfigured === 'boolean'
      ? src.isConfigured
      : computeIsConfigured({ targetRole, selectedDomains, customSkills, city, educationMode, workModePreference }),
    targetRole,
    fullName: cleanText(src.fullName, ''),
    phone: cleanText(src.phone, ''),
    portfolioUrl: cleanText(src.portfolioUrl, ''),
    city,
    workModePreference,
    selectedDomains,
    customSkills,
    educationMode,
    prioritizeCertifications: typeof src.prioritizeCertifications === 'boolean' ? src.prioritizeCertifications : true,
    prioritizePolyvalence: typeof src.prioritizePolyvalence === 'boolean' ? src.prioritizePolyvalence : true,
    preferredLocations: derivePreferredLocations(city, src.preferredLocations),
    createdAt: typeof src.createdAt === 'string' && src.createdAt ? src.createdAt : nowIso,
    updatedAt: typeof src.updatedAt === 'string' && src.updatedAt ? src.updatedAt : nowIso
  };

  return base;
}

function safeLocalStorageGet(key) {
  try {
    if (typeof localStorage === 'undefined' || !localStorage) return null;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function safeLocalStorageSet(key, value) {
  try {
    if (typeof localStorage === 'undefined' || !localStorage) return false;
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/* ============================ API Publique ============================ */

/**
 * Retourne un modèle prédéfini par son identifiant (ou le modèle neutre 'all').
 */
export function getPresetById(presetId) {
  return PROFILE_PRESETS.find((preset) => preset.id === presetId) || PROFILE_PRESETS[0];
}

/**
 * Crée un profil propre et normalisé (neutre par défaut si aucun override métier n'est fourni).
 */
export function createEmptyProfile(name = 'Explorer tous les métiers', overrides = {}) {
  const patch = overrides && typeof overrides === 'object' ? overrides : {};
  const nowIso = new Date().toISOString();

  const merged = {
    id: patch.id || generateProfileId('profile'),
    presetId: patch.presetId || 'all',
    name: cleanText(name) || cleanText(patch.name) || 'Explorer tous les métiers',
    targetRole: '',
    fullName: '',
    phone: '',
    portfolioUrl: '',
    city: '',
    workModePreference: 'all',
    selectedDomains: [],
    customSkills: [],
    educationMode: 'all',
    prioritizeCertifications: true,
    prioritizePolyvalence: true,
    createdAt: nowIso,
    updatedAt: nowIso,
    ...patch
  };

  // Respecter le nom passé en premier argument s'il est explicitement non vide
  if (cleanText(name)) {
    merged.name = cleanText(name);
  }

  return normalizeProfile(merged, merged.id);
}

/**
 * Instancie un profil prêt à l'emploi à partir d'un des 8 modèles rapides.
 */
export function createProfileFromPreset(presetId = 'all', customName = '') {
  const preset = getPresetById(presetId);
  const profileName = cleanText(customName) || preset.label;
  const isNeutral = preset.id === 'all';

  return createEmptyProfile(profileName, {
    id: isNeutral ? 'default' : generateProfileId(preset.id),
    presetId: preset.id,
    isConfigured: preset.isConfigured,
    targetRole: preset.targetRole,
    selectedDomains: [...preset.selectedDomains],
    customSkills: [...preset.customSkills],
    educationMode: preset.educationMode,
    workModePreference: preset.workModePreference || 'all',
    city: preset.city || ''
  });
}

/**
 * Migre un ancien profil Door Waar V2 (`doorwaar_profile_v2`) vers le format V3
 * en convertissant les anciens IDs de domaines sans aucune perte de données.
 */
export function migrateLegacyProfile(legacyProfileV2) {
  if (!legacyProfileV2 || typeof legacyProfileV2 !== 'object') {
    return null;
  }

  const migratedDomains = normalizeDomainIds(legacyProfileV2.selectedDomains);
  const migratedSkills = cleanStringList(legacyProfileV2.customSkills);
  const fullName = cleanText(legacyProfileV2.fullName, '');
  const phone = cleanText(legacyProfileV2.phone, '');
  const portfolioUrl = cleanText(legacyProfileV2.portfolioUrl, '');
  const targetRole = cleanText(legacyProfileV2.targetRole, '');
  const city = cleanText(legacyProfileV2.city, '');
  const rawName = cleanText(legacyProfileV2.name, '');

  const hasCustomData = Boolean(
    fullName
    || phone
    || portfolioUrl
    || targetRole
    || city
    || migratedDomains.length > 0
    || migratedSkills.length > 0
  );

  const educationMode = VALID_EDUCATION_MODES.has(legacyProfileV2.educationMode)
    ? legacyProfileV2.educationMode
    : (hasCustomData ? 'bac-licence-certifs' : 'all');

  return normalizeProfile(
    {
      ...legacyProfileV2,
      id: cleanText(legacyProfileV2.id) || 'migrated-v2',
      presetId: cleanText(legacyProfileV2.presetId) || (migratedDomains.includes('tech-dev-ia') ? 'tech-digital' : 'custom'),
      name: rawName || (fullName ? `Profil de ${fullName}` : 'Mon profil migré'),
      fullName,
      phone,
      portfolioUrl,
      targetRole,
      city,
      selectedDomains: migratedDomains,
      customSkills: migratedSkills,
      educationMode,
      isConfigured: typeof legacyProfileV2.isConfigured === 'boolean' ? legacyProfileV2.isConfigured : hasCustomData
    },
    'migrated-v2'
  );
}

/**
 * Crée un store initial neutre (visiteur découvrant Door Waar pour la première fois).
 */
function createDefaultProfilesStore() {
  const defaultProfile = createEmptyProfile('Explorer tous les métiers', {
    id: 'default',
    presetId: 'all',
    isConfigured: false,
    targetRole: '',
    selectedDomains: [],
    customSkills: [],
    educationMode: 'all',
    workModePreference: 'all',
    city: ''
  });
  return {
    activeProfileId: defaultProfile.id,
    profiles: [defaultProfile]
  };
}

/**
 * Charge le store multi-profils depuis localStorage avec migration automatique V2 -> V3.
 * Si nouveau visiteur : démarre avec 1 profil neutre `'default'` ("Explorer tous les métiers", `isConfigured: false`).
 */
export function loadProfilesStore(
  storageKey = PROFILES_STORAGE_KEY,
  legacyKey = LEGACY_PROFILE_STORAGE_KEY
) {
  const savedStore = safeLocalStorageGet(storageKey);

  if (savedStore && typeof savedStore === 'object' && Array.isArray(savedStore.profiles) && savedStore.profiles.length > 0) {
    const seenIds = new Set();
    const normalizedProfiles = [];

    for (const rawProfile of savedStore.profiles) {
      if (!rawProfile || typeof rawProfile !== 'object') continue;
      let normalized = normalizeProfile(rawProfile);
      if (seenIds.has(normalized.id)) {
        normalized = { ...normalized, id: generateProfileId(normalized.presetId || 'profile', seenIds) };
      }
      seenIds.add(normalized.id);
      normalizedProfiles.push(normalized);
    }

    if (normalizedProfiles.length > 0) {
      const activeId = normalizedProfiles.some((p) => p.id === savedStore.activeProfileId)
        ? savedStore.activeProfileId
        : normalizedProfiles[0].id;
      return {
        activeProfileId: activeId,
        profiles: normalizedProfiles
      };
    }
  }

  // Fallback migration transparente depuis l'ancien profil unique V2 :
  // On démarre toujours sur le profil neutre universel ("Explorer tous les métiers") afin
  // d'éviter toute restriction digitale non voulue, tout en conservant le profil V2 migré
  // dans la liste des profils enregistrés si l'utilisateur avait renseigné des données.
  if (legacyKey) {
    const legacyV2 = safeLocalStorageGet(legacyKey);
    const migrated = migrateLegacyProfile(legacyV2);
    const defaultStore = createDefaultProfilesStore();
    if (migrated && migrated.isConfigured) {
      const migratedStore = {
        activeProfileId: defaultStore.activeProfileId,
        profiles: [defaultStore.profiles[0], migrated]
      };
      saveProfilesStore(storageKey, migratedStore);
      return migratedStore;
    }
    if (migrated) {
      saveProfilesStore(storageKey, defaultStore);
      return defaultStore;
    }
  }

  return createDefaultProfilesStore();
}

/**
 * Sauvegarde le store multi-profils dans localStorage de façon sûre.
 */
export function saveProfilesStore(storageKey = PROFILES_STORAGE_KEY, store = null) {
  if (!store || typeof store !== 'object' || !Array.isArray(store.profiles) || store.profiles.length === 0) {
    return false;
  }
  const normalizedProfiles = store.profiles.map((p) => normalizeProfile(p));
  const activeProfileId = normalizedProfiles.some((p) => p.id === store.activeProfileId)
    ? store.activeProfileId
    : normalizedProfiles[0].id;

  return safeLocalStorageSet(storageKey, {
    activeProfileId,
    profiles: normalizedProfiles
  });
}

/**
 * Retourne le profil actuellement actif dans le store.
 */
export function getActiveProfile(store) {
  if (!store || typeof store !== 'object' || !Array.isArray(store.profiles) || store.profiles.length === 0) {
    return createDefaultProfilesStore().profiles[0];
  }
  const found = store.profiles.find((p) => p.id === store.activeProfileId);
  return found || store.profiles[0];
}

/**
 * Change le profil actif de manière immuable.
 */
export function setActiveProfile(store, profileId) {
  const safeStore = store && Array.isArray(store.profiles) && store.profiles.length > 0
    ? store
    : createDefaultProfilesStore();

  const exists = safeStore.profiles.some((p) => p.id === profileId);
  if (!exists) return safeStore;

  return {
    ...safeStore,
    activeProfileId: profileId
  };
}

/**
 * Met à jour un profil existant (ou l'ajoute s'il n'existe pas encore) sans muter le store original.
 */
export function upsertProfile(store, profilePatch = {}) {
  const safeStore = store && Array.isArray(store.profiles) && store.profiles.length > 0
    ? store
    : createDefaultProfilesStore();

  const patch = profilePatch && typeof profilePatch === 'object' ? profilePatch : {};
  const targetId = cleanText(patch.id) || safeStore.activeProfileId || safeStore.profiles[0].id;
  const idx = safeStore.profiles.findIndex((p) => p.id === targetId);
  const nowIso = new Date().toISOString();

  if (idx >= 0) {
    const existing = safeStore.profiles[idx];
    const hasCityChanged = typeof patch.city === 'string' && cleanText(patch.city) !== cleanText(existing.city);
    const mergedRaw = {
      ...existing,
      ...patch,
      id: existing.id,
      createdAt: existing.createdAt || nowIso,
      updatedAt: nowIso
    };
    if (hasCityChanged && !Array.isArray(patch.preferredLocations)) {
      mergedRaw.preferredLocations = derivePreferredLocations(mergedRaw.city);
    }
    if (typeof patch.isConfigured !== 'boolean') {
      mergedRaw.isConfigured = computeIsConfigured({
        ...mergedRaw,
        selectedDomains: normalizeDomainIds(mergedRaw.selectedDomains),
        customSkills: cleanStringList(mergedRaw.customSkills)
      });
    }

    const updatedProfile = normalizeProfile(mergedRaw, existing.id);
    const nextProfiles = safeStore.profiles.map((p, i) => (i === idx ? updatedProfile : p));

    return {
      activeProfileId: safeStore.activeProfileId || updatedProfile.id,
      profiles: nextProfiles
    };
  }

  // Insertion si l'ID n'existait pas
  const existingIds = new Set(safeStore.profiles.map((p) => p.id));
  const newId = existingIds.has(targetId) ? generateProfileId('profile', existingIds) : targetId;
  const created = normalizeProfile({ ...patch, id: newId, createdAt: nowIso, updatedAt: nowIso }, newId);

  return {
    activeProfileId: created.id,
    profiles: [...safeStore.profiles, created]
  };
}

/**
 * Ajoute un nouveau profil au store (à partir d'un ID de preset ou d'un objet de données)
 * et le sélectionne comme profil actif.
 */
export function addNewProfile(store, profileData = {}) {
  const safeStore = store && Array.isArray(store.profiles) && store.profiles.length > 0
    ? store
    : createDefaultProfilesStore();

  const existingIds = new Set(safeStore.profiles.map((p) => p.id));
  let newProfile;

  if (typeof profileData === 'string') {
    newProfile = createProfileFromPreset(profileData);
  } else if (profileData && typeof profileData === 'object' && profileData.presetId && !profileData.selectedDomains && !profileData.customSkills) {
    const fromPreset = createProfileFromPreset(profileData.presetId, profileData.name || '');
    newProfile = normalizeProfile({ ...fromPreset, ...profileData, id: profileData.id || fromPreset.id });
  } else {
    const data = profileData && typeof profileData === 'object' ? profileData : {};
    newProfile = createEmptyProfile(data.name || 'Nouveau profil', data);
  }

  if (!newProfile.id || existingIds.has(newProfile.id)) {
    newProfile = {
      ...newProfile,
      id: generateProfileId(newProfile.presetId || 'profile', existingIds)
    };
  }

  return {
    activeProfileId: newProfile.id,
    profiles: [...safeStore.profiles, newProfile]
  };
}

/**
 * Supprime un profil du store tout en garantissant qu'il reste TOUJOURS au moins 1 profil actif.
 */
export function deleteProfile(store, profileId) {
  const safeStore = store && Array.isArray(store.profiles) && store.profiles.length > 0
    ? store
    : createDefaultProfilesStore();

  if (safeStore.profiles.length <= 1) {
    return {
      activeProfileId: safeStore.profiles[0].id,
      profiles: [...safeStore.profiles]
    };
  }

  const remaining = safeStore.profiles.filter((p) => p.id !== profileId);
  if (remaining.length === 0) {
    return createDefaultProfilesStore();
  }

  const nextActiveId = remaining.some((p) => p.id === safeStore.activeProfileId)
    ? safeStore.activeProfileId
    : remaining[0].id;

  return {
    activeProfileId: nextActiveId,
    profiles: remaining
  };
}
