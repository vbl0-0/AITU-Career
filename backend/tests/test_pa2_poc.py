from types import SimpleNamespace

import pytest

from app.ai.matching import competencies, score_requirements
from app.evaluation.runner import rank_profile
from pa2.workload import workload


def requirement(skill_id, level, weight=1):
    return {"skill_id": skill_id, "name": f"Skill {skill_id}",
            "level": level, "weight": weight, "required": True}


def evidence(skill_id, level, inferred=False):
    return {"skill_id": skill_id, "level": level,
            "inferred": inferred, "sources": ["synthetic profile"]}


@pytest.mark.parametrize(
    ("available", "requirements", "score", "groups"),
    [
        ([evidence(1, 2)], [requirement(1, 2)], 100, ([1], [], [])),
        ([evidence(1, 1)], [requirement(1, 2)], 50, ([], [1], [])),
        ([], [requirement(1, 2)], 0, ([], [], [1])),
        ([evidence(1, 1), evidence(2, 1)],
         [requirement(1, 1, 2), requirement(2, 2, 2), requirement(3, 1, 1)],
         60, ([1], [2], [3])),
        ([evidence(1, 3, True)], [requirement(1, 1)], 50, ([], [1], [])),
        ([evidence(1, 3)], [requirement(1, 1)], 100, ([1], [], [])),
        ([evidence(1, 1)], [], None, ([], [], [])),
        ([evidence(1, 1)], [requirement(1, 3)], 33.3, ([], [1], [])),
    ],
    ids=["full", "level-ratio", "missing", "weighted-60", "inferred-cap",
         "level-cap", "no-requirements", "rounded-percentage"],
)
def test_at04_score_and_categories(available, requirements, score, groups):
    result = score_requirements(available, requirements)
    assert result["score"] == score
    assert tuple([row["skill_id"] for row in result[group]]
                 for group in ("matched", "partial", "missing")) == groups


def test_at04_alias_is_partial_and_preserves_origin():
    catalog, _, _, _ = workload()
    profile = SimpleNamespace(
        skills=[], projects=[SimpleNamespace(name="Fixture", description="Postgres", technologies=[])],
        experience=[], certificates=[],
    )
    result = score_requirements(competencies(profile, catalog), [requirement(2, 1)])
    assert result["score"] == 50
    assert result["partial"][0]["skill_id"] == 2
    assert result["partial"][0]["sources"] == ["Описание проекта: Fixture"]


def test_at04_equal_scores_keep_unique_vacancies_in_id_order():
    catalog, jobs, profiles, _ = workload()
    result = rank_profile(profiles[0], jobs, catalog, "B1")
    assert len(result) == len({row["job_id"] for row in result}) == 50
    assert result[-1] == {"job_id": "J50", "score": None}
    assert any(first["score"] == second["score"] for first, second in zip(result, result[1:]))
    assert result[:-1] == sorted(result[:-1], key=lambda row: (-row["score"], row["job_id"]))
