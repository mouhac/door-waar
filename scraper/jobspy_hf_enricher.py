#!/usr/bin/env python3
"""
Door Waar — Module optionnel Python (JobSpy + Hugging Face)
Conçu pour tourner gratuitement sur GitHub Actions afin d'enrichir data/jobs.json
avec des offres issues de LinkedIn, Google Jobs et Indeed, plus un scoring
sémantique optionnel via Hugging Face (dangvantuan/sentence-camembert-base).
"""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT_DIR / "data" / "jobs.json"

SEARCH_QUERIES = [
    ("Community Manager", "Dakar, Senegal"),
    ("WordPress Developer", "Dakar, Senegal"),
    ("Montage Video Motion Design", "Dakar, Senegal"),
    ("Data Power BI Excel", "Dakar, Senegal"),
    ("AI Automation n8n Make Remote", "Senegal"),
]

CANDIDATE_PROFILE_TEXT = (
    "Profil polyvalent Bac/Licence avec de nombreuses certifications pratiques : "
    "Intelligence Artificielle, automatisation (n8n, Make, ChatGPT), création d'applications, "
    "développement WordPress, montage vidéo, motion design (After Effects, Premiere Pro), "
    "Community Manager, Social Media, publicité digitale, Excel avancé et Power BI."
)


def compute_hf_similarity(job_text: str, hf_token: str) -> float | None:
    """Calcule une similarité cosinus sémantique en français via l'API gratuite Hugging Face."""
    try:
        import numpy as np
        from huggingface_hub import InferenceClient

        client = InferenceClient(token=hf_token)
        model_id = "dangvantuan/sentence-camembert-base"
        vec_profile = np.array(client.feature_extraction(CANDIDATE_PROFILE_TEXT, model=model_id), dtype=float).flatten()
        vec_job = np.array(client.feature_extraction(job_text[:1000], model=model_id), dtype=float).flatten()
        denom = float(np.linalg.norm(vec_profile) * np.linalg.norm(vec_job))
        if denom == 0:
            return None
        return round(float(np.dot(vec_profile, vec_job) / denom) * 100, 1)
    except Exception:
        return None


def scrape_with_jobspy() -> list[dict[str, Any]]:
    try:
        from jobspy import scrape_jobs
    except ImportError:
        print("ℹ️ python-jobspy non installé — étape ignorée (pip install -r scraper/requirements.txt).")
        return []

    collected: list[dict[str, Any]] = []
    hf_token = os.getenv("HF_TOKEN", "").strip()

    for query, location in SEARCH_QUERIES:
        try:
            df = scrape_jobs(
                site_name=["linkedin", "google", "indeed"],
                search_term=query,
                google_search_term=f"{query} {location} emploi",
                location=location,
                results_wanted=8,
                hours_old=168,  # 7 derniers jours
            )
            if df is None or df.empty:
                continue

            for idx, row in df.iterrows():
                title = str(row.get("title") or "").strip()
                company = str(row.get("company") or "Entreprise").strip()
                url = str(row.get("job_url") or "").strip()
                if not title or not url.startswith("http"):
                    continue

                desc = str(row.get("description") or "")[:900].strip()
                site = str(row.get("site") or "JobSpy").capitalize()
                is_remote = bool(row.get("is_remote")) or "remote" in location.lower()
                date_posted = str(row.get("date_posted") or datetime.now(timezone.utc).date().isoformat())[:10]

                item: dict[str, Any] = {
                    "id": f"jobspy-{site.lower()}-{abs(hash(url)) % 10_000_000}",
                    "title": title,
                    "company": company,
                    "location": str(row.get("location") or location),
                    "region": "international" if is_remote and "senegal" not in location.lower() else "senegal",
                    "workMode": "remote" if is_remote else "onsite",
                    "contractType": str(row.get("job_type") or "CDI / CDD"),
                    "source": f"{site} (JobSpy)",
                    "sourceCategory": "global-board",
                    "publishedAt": date_posted,
                    "url": url,
                    "description": desc or f"Offre {title} chez {company} trouvée sur {site}.",
                }

                if hf_token and len(collected) < 12:
                    sim = compute_hf_similarity(f"{title}. {desc}", hf_token)
                    if sim is not None:
                        item["hfSemanticMatch"] = sim

                collected.append(item)
            print(f"  ✅ JobSpy [{query} / {location}] : {len(df)} résultat(s)")
        except Exception as exc:
            print(f"  ⚠️ JobSpy [{query}] ignoré : {exc}")

    return collected


def merge_into_dataset(new_jobs: list[dict[str, Any]]) -> None:
    if not new_jobs:
        print("ℹ️ Aucune nouvelle offre JobSpy à fusionner.")
        return

    payload: dict[str, Any] = {"meta": {}, "jobs": []}
    if DATA_PATH.exists():
        payload = json.loads(DATA_PATH.read_text(encoding="utf-8"))

    existing_urls = {j.get("url") for j in payload.get("jobs", []) if j.get("url")}
    added = 0
    for job in new_jobs:
        if job.get("url") not in existing_urls:
            payload["jobs"].append(job)
            existing_urls.add(job.get("url"))
            added += 1

    payload["meta"]["updatedAt"] = datetime.now(timezone.utc).isoformat()
    payload["meta"]["totalJobs"] = len(payload["jobs"])
    payload["meta"]["jobspyAdded"] = added

    DATA_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"✨ {added} offre(s) JobSpy fusionnée(s) dans {DATA_PATH}")


if __name__ == "__main__":
    jobs = scrape_with_jobspy()
    merge_into_dataset(jobs)
