#!/usr/bin/env python3
"""
Door Waar — Module optionnel Python (JobSpy + Hugging Face)
Conçu pour tourner gratuitement sur GitHub Actions afin d'enrichir data/jobs.json
avec des offres issues de LinkedIn, Google Jobs et Indeed, plus un scoring
sémantique optionnel via Hugging Face (dangvantuan/sentence-camembert-base).
"""

from __future__ import annotations

import json
import math
import os
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit, urlunsplit

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT_DIR / "data" / "jobs.json"
MAX_DESC_LEN = 2200

SEARCH_QUERIES = [
    ("Emploi", "Dakar, Senegal"),
    ("Commercial Vente", "Dakar, Senegal"),
    ("Comptable Finance", "Dakar, Senegal"),
    ("Chauffeur Logistique", "Dakar, Senegal"),
    ("Cuisinier Restauration Hôtellerie", "Dakar, Senegal"),
    ("Technicien Maintenance BTP", "Dakar, Senegal"),
    ("Infirmier Santé", "Dakar, Senegal"),
    ("Community Manager WordPress IA", "Senegal"),
]

CANDIDATE_PROFILE_TEXT = (
    "Offres d'emploi au Sénégal (Dakar, Thiès, régions) et en télétravail couvrant tous les métiers : "
    "commerce et vente, comptabilité et finance, transport et logistique, restauration, boucherie et hôtellerie, "
    "BTP, artisanat et maintenance technique, santé et pharmacie, administration et RH, "
    "éducation, industrie, agriculture, ONG, informatique, marketing digital et services."
)


def clean_str(value: Any, default: str = "") -> str:
    """Nettoie une valeur pandas/JSON en évitant les faux 'nan' ou 'None'."""
    if value is None:
        return default
    if isinstance(value, float) and math.isnan(value):
        return default
    text = str(value).replace("\u00a0", " ").strip()
    if not text or text.lower() in {"nan", "none", "nat", "null", "n/a"}:
        return default
    return text


def truncate_cleanly(text: str, max_len: int = MAX_DESC_LEN) -> str:
    """Coupe proprement sur limite de paragraphe, phrase ou mot, avec '…' uniquement si tronqué."""
    cleaned = "\n".join(
        re.sub(r"[ \t]+", " ", line).rstrip()
        for line in clean_str(text).splitlines()
    )
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned).strip()
    if len(cleaned) <= max_len:
        return cleaned

    window = cleaned[:max_len]

    last_para = window.rfind("\n\n")
    if last_para >= int(max_len * 0.62):
        candidate = window[:last_para].strip()
    else:
        sent_matches = list(re.finditer(r"[.!?](?:\s+|$)", window))
        if sent_matches and sent_matches[-1].start() + 1 >= int(max_len * 0.62):
            candidate = window[: sent_matches[-1].start() + 1].strip()
        else:
            last_line = window.rfind("\n")
            if last_line >= int(max_len * 0.72):
                candidate = window[:last_line].strip()
            else:
                last_space = window.rfind(" ")
                candidate = (window[:last_space] if last_space > 0 else window).strip()

    candidate = re.sub(r"[\s,;:\-–—•(]+$", "", candidate).strip()
    if candidate.endswith("."):
        candidate = candidate[:-1].rstrip()
    return f"{candidate}…" if candidate else ""


def canonical_url_key(raw_url: str) -> str:
    try:
        parts = urlsplit(raw_url.strip())
        path = parts.path.rstrip("/")
        return urlunsplit((parts.scheme.lower(), parts.netloc.lower(), path, "", "")).lower()
    except Exception:
        return raw_url.strip().lower().rstrip("/")


def format_jobspy_salary(row: Any) -> str | None:
    min_amt = row.get("min_amount")
    max_amt = row.get("max_amount")
    currency = clean_str(row.get("currency"), "")
    interval = clean_str(row.get("interval"), "")

    def valid_num(v: Any) -> float | None:
        try:
            f = float(v)
            return f if (not math.isnan(f) and f > 0) else None
        except (TypeError, ValueError):
            return None

    lo = valid_num(min_amt)
    hi = valid_num(max_amt)
    if lo is None and hi is None:
        return None
    suffix = f" {currency}".rstrip() if currency else ""
    unit = f" / {interval}" if interval else ""
    if lo is not None and hi is not None and hi != lo:
        return f"{int(lo):,} - {int(hi):,}{suffix}{unit}".replace(",", " ")
    val = int(lo if lo is not None else hi)  # type: ignore[arg-type]
    return f"{val:,}{suffix}{unit}".replace(",", " ")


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
        print("INFO python-jobspy non installé — étape ignorée (pip install -r scraper/requirements.txt).")
        return []

    collected: list[dict[str, Any]] = []
    hf_token = os.getenv("HF_TOKEN", "").strip()
    now_utc = datetime.now(timezone.utc)
    now_iso = now_utc.isoformat()
    today_iso = now_utc.date().isoformat()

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

            for _, row in df.iterrows():
                title = clean_str(row.get("title"))
                site = clean_str(row.get("site"), "JobSpy").capitalize()
                company = clean_str(row.get("company"), f"Entreprise via {site}")
                url = clean_str(row.get("job_url"))
                if not title or not url.startswith(("http://", "https://")):
                    continue

                raw_desc = clean_str(row.get("description"))
                desc = truncate_cleanly(raw_desc, MAX_DESC_LEN) if raw_desc else f"Offre {title} chez {company} trouvée sur {site}."
                is_remote = bool(row.get("is_remote")) or "remote" in location.lower()

                raw_date = clean_str(row.get("date_posted"))[:10]
                has_valid_date = bool(re.fullmatch(r"\d{4}-\d{2}-\d{2}", raw_date))
                date_posted = raw_date if has_valid_date else today_iso

                row_loc = clean_str(row.get("location"), location)
                contract = clean_str(row.get("job_type"), "CDI / CDD")

                item: dict[str, Any] = {
                    "id": f"jobspy-{site.lower()}-{abs(hash(canonical_url_key(url))) % 10_000_000}",
                    "title": title,
                    "company": company,
                    "location": row_loc,
                    "region": "international" if is_remote and "senegal" not in row_loc.lower() else "senegal",
                    "workMode": "remote" if is_remote else "onsite",
                    "contractType": contract,
                    "source": f"{site} (JobSpy)",
                    "sourceCategory": "global-board",
                    "publishedAt": date_posted,
                    "publishedAtEstimated": not has_valid_date,
                    "deadline": None,
                    "deadlineIso": None,
                    "salary": format_jobspy_salary(row),
                    "ogImage": None,
                    "url": url,
                    "lastVerifiedAt": now_iso,
                    "linkVerified": True,
                    "description": desc,
                }

                if hf_token and len(collected) < 12:
                    sim = compute_hf_similarity(f"{title}. {desc}", hf_token)
                    if sim is not None:
                        item["hfSemanticMatch"] = sim

                collected.append(item)
            print(f"  OK JobSpy [{query} / {location}] : {len(df)} résultat(s)")
        except Exception as exc:
            print(f"  WARN JobSpy [{query}] ignoré : {exc}")

    return collected


def merge_into_dataset(new_jobs: list[dict[str, Any]]) -> None:
    if not new_jobs:
        print("INFO Aucune nouvelle offre JobSpy à fusionner.")
        return

    payload: dict[str, Any] = {"meta": {}, "jobs": []}
    if DATA_PATH.exists():
        payload = json.loads(DATA_PATH.read_text(encoding="utf-8"))

    existing_jobs = payload.get("jobs", [])
    by_url: dict[str, dict[str, Any]] = {}
    for existing in existing_jobs:
        u = clean_str(existing.get("url"))
        if u:
            by_url[canonical_url_key(u)] = existing

    added = 0
    enriched_existing = 0
    for job in new_jobs:
        u = clean_str(job.get("url"))
        if not u:
            continue
        key = canonical_url_key(u)
        if key in by_url:
            # Ne jamais écraser les métadonnées existantes ; enrichir uniquement les champs manquants
            target = by_url[key]
            if "hfSemanticMatch" in job and not target.get("hfSemanticMatch"):
                target["hfSemanticMatch"] = job["hfSemanticMatch"]
                enriched_existing += 1
            if job.get("salary") and not target.get("salary"):
                target["salary"] = job["salary"]
            continue

        existing_jobs.append(job)
        by_url[key] = job
        added += 1

    payload["jobs"] = existing_jobs
    meta = payload.setdefault("meta", {})
    meta["updatedAt"] = datetime.now(timezone.utc).isoformat()
    meta["totalJobs"] = len(existing_jobs)
    meta["jobspyAdded"] = added

    DATA_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"OK {added} offre(s) JobSpy ajoutée(s), {enriched_existing} enrichie(s) dans {DATA_PATH}")


if __name__ == "__main__":
    jobs = scrape_with_jobspy()
    merge_into_dataset(jobs)
