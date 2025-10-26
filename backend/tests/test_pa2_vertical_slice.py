import json

from pa2.vertical_slice import verify_one_skill_change


def test_at05_skill_change_updates_explanation_and_marks_old_result_stale(graduate):
    profile = graduate.get("/api/profile")
    assert profile.status_code == 200
    vacancies = graduate.get("/api/jobs?limit=100")
    assert vacancies.status_code == 200
    vacancy = next(row for row in vacancies.json()["items"] if row["title"] == "Angular UI Engineer")
    catalog = graduate.get("/api/catalog/skills")
    assert catalog.status_code == 200
    angular = next(row for row in catalog.json() if row["name"] == "Angular")
    created = graduate.post("/api/skills", json={"skill_id": angular["id"], "level": 1})
    assert created.status_code == 201

    result = verify_one_skill_change(graduate, vacancy["id"], created.json()["id"], angular["id"], 2)
    assert result["initial_status"] == "partial"
    assert result["fresh_status"] == "matched"
    assert result["fresh_score"] > result["initial_score"]
    assert result["old_is_stale"]
    assert not result["fresh_is_stale"]
    print("PA2_VERTICAL_SLICE " + json.dumps(result, sort_keys=True))
