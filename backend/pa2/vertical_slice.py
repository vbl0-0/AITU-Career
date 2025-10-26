"""Execute the thin PA2 workflow against the normal AITU Career API."""


def _request(client, method, url, status=200, **options):
    response = client.request(method, url, **options)
    if response.status_code != status:
        raise RuntimeError(f"{method} {url}: HTTP {response.status_code}; expected {status}")
    return response.json()


def verify_one_skill_change(client, vacancy_id, user_skill_id, skill_id, level):
    """Update a profile skill, then return before/after coverage and evidence states."""
    endpoint = f"/api/jobs/{vacancy_id}/match"
    initial = _request(client, "POST", endpoint)
    _request(client, "PUT", f"/api/skills/{user_skill_id}",
             json={"skill_id": skill_id, "level": level})
    previous = _request(client, "GET", f"/api/matches/{initial['id']}")
    fresh = _request(client, "POST", endpoint)

    def status_of(result):
        return next((group for group in ("matched", "partial", "missing")
                     if any(req["skill_id"] == skill_id for req in result[group])), "absent")

    return {
        "initial_score": initial["score"],
        "fresh_score": fresh["score"],
        "initial_status": status_of(initial),
        "fresh_status": status_of(fresh),
        "old_is_stale": previous["stale"],
        "fresh_is_stale": fresh["stale"],
    }
