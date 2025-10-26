"""Run the PA2 fixed-50 B1 protocol on the published matcher."""

import argparse
import hashlib
import json
import platform
import time
from pathlib import Path
from types import SimpleNamespace

from app.evaluation.dataset import Job, Profile
from app.evaluation.metrics import percentile
from app.evaluation.runner import rank_profile

BASE_SHA = "c217bd129208d07b64095c9d798196b164fcd240"
TARGET_MS = 500
PROFILE_COUNT = 10
JOB_COUNT = 50
REPEATS = 5


def workload():
    skills = [
        {"id": 1, "name": "Python", "aliases": []},
        {"id": 2, "name": "PostgreSQL", "aliases": ["Postgres"]},
        {"id": 3, "name": "Docker", "aliases": []},
        {"id": 4, "name": "SQL", "aliases": []},
    ]
    jobs = []
    for index in range(1, JOB_COUNT + 1):
        fixture = {"id": f"J{index:02}", "title": f"Fictional vacancy {index}"}
        if index == JOB_COUNT:
            fixture["description"] = "Entry-level opportunity"
        elif index % 7 == 0:
            fixture["description"] = "Python, Postgres and Docker"
        else:
            fixture["requirements"] = [
                {"skill_id": 1, "level": 1, "weight": 2.0},
                {"skill_id": 2 + (index % 3), "level": 1 + (index % 3), "weight": 1.0},
            ]
        jobs.append(Job.model_validate(fixture))
    candidates = [job.id for job in jobs]
    profiles = [
        Profile(
            id=f"P{index:02}",
            split="test",
            language=("en", "kk", "ru")[index % 3],
            candidate_job_ids=candidates,
            skills=[{"skill_id": 1, "level": 2}, {"skill_id": 4, "level": 1 + index % 3}],
            projects=[{"name": f"Fictional project {index}", "description": "Postgres integration"}],
        )
        for index in range(1, PROFILE_COUNT + 1)
    ]
    catalog = [
        SimpleNamespace(id=skill["id"], name=skill["name"],
                        aliases=[SimpleNamespace(name=alias) for alias in skill["aliases"]])
        for skill in skills
    ]
    provenance = {
        "catalog": skills,
        "jobs": [job.model_dump() for job in jobs],
        "profiles": [profile.model_dump() for profile in profiles],
    }
    return catalog, {job.id: job for job in jobs}, profiles, provenance


def run():
    catalog, jobs, profiles, provenance = workload()
    samples = []
    for profile in profiles:
        expected = rank_profile(profile, jobs, catalog, "B1")
        assert len(expected) == JOB_COUNT
        assert expected[-1] == {"job_id": "J50", "score": None}
        assert len({row["job_id"] for row in expected}) == JOB_COUNT
        for repeat in range(1, REPEATS + 1):
            started = time.perf_counter_ns()
            actual = rank_profile(profile, jobs, catalog, "B1")
            elapsed_ms = (time.perf_counter_ns() - started) / 1_000_000
            assert actual == expected, f"Non-repeatable order for {profile.id}"
            samples.append({"profile_id": profile.id, "repeat": repeat, "elapsed_ms": elapsed_ms})
    dataset_bytes = json.dumps(provenance, sort_keys=True, separators=(",", ":")).encode()
    p95 = percentile((item["elapsed_ms"] for item in samples))
    return {
        "protocol": "PA2 fixed-50 B1 v1.0",
        "base_sha": BASE_SHA,
        "fixture_sha256": hashlib.sha256(dataset_bytes).hexdigest(),
        "platform": platform.platform(),
        "processor": platform.processor(),
        "python": platform.python_version(),
        "dataset": "synthetic; no relevance judgments",
        "profiles": len(profiles),
        "candidates_per_profile": JOB_COUNT,
        "warmup_per_profile": 1,
        "timed_repeats_per_profile": REPEATS,
        "p50_ms": percentile((item["elapsed_ms"] for item in samples), 50),
        "p95_ms": p95,
        "limit_ms": TARGET_MS,
        "passed": p95 <= TARGET_MS,
        "deterministic": True,
        "samples": samples,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    result = run()
    with args.output.open("x", encoding="utf-8") as output:
        json.dump(result, output, indent=2)
        output.write("\n")
    print(f"{len(result['samples'])} B1 timings; p95={result['p95_ms']:.3f} ms; passed={result['passed']}")
    return 0 if result["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
