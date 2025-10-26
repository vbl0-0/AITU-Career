# AITU Career — PA2 repository files

**Local submission version:** PA2-local-v1.
**Application baseline:** `c217bd129208d07b64095c9d798196b164fcd240`.

The ZIP contains additions for the existing repository. Its `backend/` and `docs/` paths are relative to the repository root. Apply these files to a checkout of the baseline. The published application, earlier PA1 and diploma pilot remain historical context. The ZIP contains no private data, environment secrets or existing application files.

## Reproduce offline technical validation

Use Python 3.12 and the backend dependency lock in the base repository. From `backend/`:

```powershell
python -m pa2.workload --output pa2-fixed-50-recheck.json
python -m pytest -o addopts= -q tests/test_pa2_poc.py
```

The output path must be new. The benchmark uses 50 frozen synthetic vacancies and does not require PostgreSQL or an embedding model. Timing varies with the machine. See [the protocol](protocol.md) and [raw output](evidence/fixed-50.json).

## Reproduce the initial thin workflow

Set `TEST_DATABASE_URL` in the environment to a dedicated PostgreSQL test database. The repository's test fixture creates and removes a separate generated schema. Do not use a production database. From `backend/`:

```powershell
python -m pytest -o addopts= -q -s tests/test_pa2_vertical_slice.py
```

This exercises profile data, vacancy selection, saved analysis and recomputation through FastAPI and PostgreSQL. The test creates synthetic fixtures and prints the changes in score and explanation. The browser demonstration with the PA2 acceptance checklist is planned for Week 5.

## Evidence and board

- [Planned backlog import](backlog.csv), [traceability](traceability.csv) and [risk register](risk-register.csv).
- [Test run](evidence/pytest.xml) and [sanitized summary](evidence/test-summary.txt).
- [Architecture decisions](decisions.md) and [AI use log](ai-log.md).
- [Repository](https://github.com/vbl0-0/AITU-Career) and [project board](https://github.com/users/vbl0-0/projects/1). PA2 backlog IDs in the CSV are local planning IDs until entered on the board.
