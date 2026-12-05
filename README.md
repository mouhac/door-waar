# Door Waar — Radar Intelligent d'Offres d'Emploi (Sénégal & Remote)

**Door Waar** (*« Au travail ! »* en wolof) est une plateforme web éditoriale rapide, **sans création de compte** et installable en PWA, qui centralise, vérifie, résume et classe par **ordre de priorité** les vraies offres d'emploi au Sénégal (Dakar et régions) et en télétravail international.

---

## Fonctionnalités clés (V2)

- **Design éditorial clair + mode sombre** : interface épurée lisible sur mobile comme sur desktop, bascule instantanée clair/sombre persistée localement et icônes SVG locales (sprite).
- **Zéro inscription & confidentialité** : choisis tes domaines (IA & Automatisation, WordPress & Web, Community & Social Media, Montage Vidéo & Motion, Développement Apps, Data / Excel / Power BI, Profil Polyvalent), ton niveau d'expérience et tes préférences — tout reste stocké dans ton navigateur.
- **Mode Diplôme vs Certifications & Portfolio** : valorise les offres accessibles avec Bac/Licence, certifications pratiques et réalisations concrètes plutôt que les barrières académiques strictes.
- **Analyseur de CV local** : colle ou importe ton CV (sans envoi serveur) pour détecter automatiquement tes compétences, suggérer tes domaines prioritaires et personnaliser ton score sur chaque offre.
- **Mini-CRM de candidatures** : suivi complet de ton pipeline (*À voir*, *Sauvegardée*, *Postulée*, *Entretien*, *Relance*, *Refus / Offre*), notes privées, rappels de relance et export/import JSON local.
- **Permaliens dédiés, Vues de lien & SEO** : chaque offre dispose d'un permalien partageable (`/offres/<slug>/`) avec balises Open Graph / JSON-LD `JobPosting`, d'une carte d'aperçu de lien enrichie (`ogImage`, domaine source vérifié, badge lien direct), d'un `sitemap.xml` et d'un flux RSS `feed.xml`.
- **Bot d'agrégation v4 & Hygiène des données (GitHub Actions)** :
  - Collecte toutes les 6h en 100 % liens directs sur **Senjob, Expat-Dakar, EmploiSénégal, CoinAfrique** (Priorité 1 Sénégal), **Concoursn, EmploiDakar, OpportunitesAuSenegal** (WordPress API), **Remotive, Jobicy, Arbeitnow** (Remote) + module optionnel **Python JobSpy (LinkedIn / Google Jobs / Indeed)** + **Hugging Face**.
  - Extraction des **vraies dates de publication** (ISO, formats français et dates relatives) et des **dates limites normalisées (`deadlineIso`)** pour le tri *« Date limite proche »*.
  - Nettoyage strict des noms d'entreprises, troncature propre sur limites de phrase/paragraphe, extraction de la **rémunération** (`salary`) et du **niveau d'expérience** (`stage`, `junior`, `confirme`, `senior`, `non-precise`).
  - **Dédoublonnage cross-sources** conservant la fiche la plus riche et les sources alternatives (`alternateSources`), purge automatique des offres expirées ou > 45 jours, vérification HTTP `HEAD` des liens morts (`404`/`410`), et mode rapide `--reprocess-only` sans double scraping en CI.
- **Radar & Analyseur Réseaux Sociaux (Facebook / Instagram / WhatsApp / LinkedIn)** : recherches fraîches filtrées par période + analyse instantanée d'un post brut collé (extraction email, téléphone, deadline, compétences, score et pitch de candidature).

---

## Héberger gratuitement sur GitHub Pages

Ce projet statique ne nécessite **aucun serveur backend ni base de données** (zéro Firebase/Supabase, 100 % compatible GitHub Pages) :

1. Crée un dépôt public sur GitHub nommé `door-waar`.
2. Pousse le projet sur la branche `main` :
   ```bash
   git init
   git add .
   git commit -m "feat: lancement de la plateforme Door Waar V2"
   git branch -M main
   git remote add origin https://github.com/<TON_PSEUDO>/door-waar.git
   git push -u origin main
   ```
3. Sur GitHub : **Settings → Pages → Build and deployment → Source : `Deploy from a branch` → Branch : `main` / `(root)` → Save**.
4. Active le bot automatique : onglet **Actions → Door Waar — Mise à jour automatique des offres → Enable workflow**.
5. *(Optionnel — IA Hugging Face gratuite)* : crée un token sur [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens) et ajoute-le dans **Settings → Secrets and variables → Actions → New repository secret** sous le nom `HF_TOKEN`.

---

## Tester en local

Prérequis : **Node.js >= 20**.

```bash
# Lancer les tests unitaires du moteur de scoring
npm test

# Lancer une collecte live multi-sources (met à jour data/jobs.json et data/stats.json)
npm run scrape

# Nettoyer, dédoublonner et re-scorer data/jobs.json sans requêtes réseau
node scraper/fetch-jobs.mjs --reprocess-only

# Régénérer les permaliens /offres/<slug>/, sitemap.xml et feed.xml
node scraper/generate-static-pages.mjs

# Ouvrir le site localement sur http://localhost:4173 (supporte les permaliens /offres/<slug>/)
npm run serve
```

---

## Architecture du projet

```text
door waar/
├── index.html                        # Interface éditoriale responsive (clair/sombre, CSP stricte)
├── manifest.json                     # Manifeste PWA (installation mobile & desktop)
├── sw.js                             # Service Worker (cache offline léger)
├── robots.txt                        # Directives d'indexation SEO
├── sitemap.xml                       # Plan du site généré automatiquement (accueil + permaliens)
├── feed.xml                          # Flux RSS 2.0 des dernières offres vérifiées
├── server.mjs                        # Serveur local Node.js durci (anti path-traversal, index, MIME)
├── package.json                      # Scripts Node.js (zéro dépendance npm en production)
├── css/
│   ├── styles.css                    # Design system éditorial clair/sombre & composants principaux
│   ├── lot1-branding-links.css       # Styles branding, cartes d'aperçu de lien & partage
│   └── lot3-intelligence-crm.css     # Styles Mini-CRM, analyseur de CV & badges intelligence
├── js/
│   ├── app.js                        # Contrôleur UI, filtres, mode sombre, synchro & modales
│   ├── scoring.js                    # Moteur NLP, résumé IA, scoring priorité, CV & pitch
│   ├── crm.js                        # Mini-CRM candidatures, statuts, notes & relances locales
│   ├── link-preview.js               # Cartes d'aperçu de lien, permaliens & partage social
│   ├── social-radar.js               # Générateur de radars Facebook/Instagram/Google/LinkedIn
│   └── icons.js                      # Registre local des icônes SVG
├── data/
│   ├── jobs.json                     # Base d'offres vérifiées, nettoyées et scorées
│   └── stats.json                    # Statistiques des sources et métriques d'hygiène
├── offres/                           # Permaliens statiques SEO (/offres/<slug>/index.html)
├── scraper/
│   ├── fetch-jobs.mjs                # Bot Node.js v4 (collecte, hygiène, dedup, --reprocess-only)
│   ├── generate-static-pages.mjs     # Générateur de permaliens, sitemap.xml & feed.xml
│   ├── jobspy_hf_enricher.py         # Module Python JobSpy (LinkedIn/Google/Indeed) + Hugging Face
│   ├── sync-icons.mjs                # Synchronisation du sprite SVG des icônes
│   └── requirements.txt              # Dépendances Python optionnelles pour GitHub Actions
├── tests/
│   └── scoring.test.mjs              # Tests unitaires automatisés (node:test)
├── assets/
│   ├── door-waar-logo.svg            # Logo vectoriel Door Waar
│   ├── favicon.svg                   # Favicon vectoriel
│   ├── icon-192.png / icon-512.png   # Icônes PWA
│   ├── og-image.jpg                  # Carte Open Graph de partage social
│   ├── hero-team-dakar.jpg           # Visuel éditorial équipe Dakar (optimisé < 100 Ko)
│   ├── hero-workspace-dakar.jpg      # Visuel éditorial espace de travail (optimisé < 50 Ko)
│   ├── icons-sprite.svg              # Sprite SVG unifié
│   └── icons/                        # Sources SVG individuelles
└── .github/workflows/scrape-jobs.yml # Pipeline CI toutes les 6h (collecte → JobSpy → reprocess → pages → tests)
```
