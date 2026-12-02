# 🚀 Door Waar — Radar Intelligent d'Offres d'Emploi (Sénégal & Remote)

**Door Waar** (*« Au travail ! »* en wolof) est une plateforme web intuitive, rapide, **sans création de compte**, qui centralise, résume et classe par **ordre de priorité** les vraies offres d'emploi au Sénégal (Dakar) et en télétravail international.

---

## ✨ Ce que fait Door Waar

- **Zéro inscription** : ouvre le site, clique sur tes domaines (IA, Automatisation, WordPress, Community Manager, Montage Vidéo / Motion Design, Dev Apps, Excel / Power BI, Profil Polyvalent) et tes préférences restent sauvegardées localement dans ton navigateur.
- **Mode Diplôme vs Certifications & Portfolio** : met en avant les offres accessibles avec Bac / Licence, certifications et réalisations concrètes plutôt que les barrières académiques strictes.
- **Filtres complets** : Aujourd'hui / Cette semaine / Ce mois, Dakar / Sénégal / 100% Télétravail / Hybride / International, sources, recherche instantanée.
- **Résumé IA + Score de priorité (0–100)** : explique *pourquoi* une offre est classée #1 et génère en 1 clic un message de candidature personnalisé prêt à envoyer par email, LinkedIn ou WhatsApp.
- **Bot automatique multi-sources (GitHub Actions)** : collecte toutes les 6h les offres sur **EmploiDakar, Concoursn, OpportunitesAuSenegal, Expat-Dakar, Emploi.sn, Senjob, CoinAfrique, Remotive, Jobicy, Arbeitnow** + module optionnel **Python JobSpy (LinkedIn / Google Jobs / Indeed)** + **Hugging Face**.
- **Radar & Analyseur Réseaux Sociaux (Facebook / Instagram / WhatsApp / LinkedIn)** : ouvre en 1 clic les recherches fraîches filtrées par période, et permet de coller n'importe quel post Facebook/WhatsApp pour en extraire automatiquement l'email, les compétences, le résumé et le score.

---

## 🌐 Héberger gratuitement sur GitHub Pages (en 3 minutes)

**Bonne nouvelle :** ce projet pèse **moins de 2 Mo** (la limite de GitHub Pages est de **1 Go** et **100 Go/mois** de bande passante). Tu n'as **aucun besoin de Firebase ni de Supabase** !

1. Crée un dépôt public sur GitHub nommé `door-waar`.
2. Pousse ce dossier sur la branche `main` :
   ```bash
   git init
   git add .
   git commit -m "feat: lancement de la plateforme Door Waar"
   git branch -M main
   git remote add origin https://github.com/<TON_PSEUDO>/door-waar.git
   git push -u origin main
   ```
3. Sur GitHub : **Settings → Pages → Build and deployment → Source : `Deploy from a branch` → Branch : `main` / `(root)` → Save**.
4. Active le bot automatique : onglet **Actions → Door Waar — Mise à jour automatique des offres → Enable workflow**.
5. *(Optionnel — IA Hugging Face gratuite)* : crée un token gratuit sur [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens) et ajoute-le dans **Settings → Secrets and variables → Actions → New repository secret** sous le nom `HF_TOKEN`.

---

## 💻 Tester en local sur ton PC

```bash
# Lancer les tests unitaires du moteur de scoring
npm test

# Lancer une collecte en direct des offres (met à jour data/jobs.json)
npm run scrape

# Ouvrir le site localement sur http://localhost:4173
npm run serve
```

---

## 🗂️ Architecture du projet

```text
door waar/
├── index.html                        # Interface web responsive (CSP sécurisée)
├── css/styles.css                    # Design system glassmorphic + animations + clair/sombre
├── js/
│   ├── app.js                        # Contrôleur UI, suivi candidatures, synchro live
│   ├── scoring.js                    # Moteur NLP, résumé IA, scoring priorité & pitch
│   └── social-radar.js               # Générateur de radars Facebook/Instagram/Google/LinkedIn
├── data/
│   ├── jobs.json                     # Base d'offres vérifiées + actualisées par le bot
│   └── stats.json                    # État des sources collectées
├── scraper/
│   ├── fetch-jobs.mjs                # Bot Node.js multi-sources (zéro dépendance npm)
│   ├── jobspy_hf_enricher.py         # Module Python JobSpy (LinkedIn/Google/Indeed) + Hugging Face
│   └── requirements.txt              # Dépendances Python pour GitHub Actions
├── tests/
│   └── scoring.test.mjs              # Tests unitaires automatisés (node:test)
├── assets/
│   ├── door-waar-logo.jpg            # Logo sur-mesure
│   └── door-waar-hero.jpg            # Illustration radar IA Afrique & Remote
└── .github/workflows/scrape-jobs.yml # Cron gratuit toutes les 6h sur GitHub Actions
```
