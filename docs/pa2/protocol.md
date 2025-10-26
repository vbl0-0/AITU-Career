# PA2 technical validation protocol

**Evidence plan version** 1.0, recorded before execution. Base application is Git revision `c217bd129208d07b64095c9d798196b164fcd240`. Diploma pilot results are historical context only.

## PoC question and pass criteria

Can the default rule-based B1 matcher rank 50 candidates per profile in a single local process, produce deterministic output, and preserve explanations and score semantics? The design keeps B1 in-process if the PoC meets all criteria below.

- Ten deterministic synthetic profiles across `en`, `kk` and `ru` using canonical skills and mixed profile evidence. Each receives 50 synthetic vacancies. Cases include structured requirements, text-only aliases, unequal weights, an unscorable vacancy and stable ties. The locale field describes the test input and does not establish language coverage.
- One unmeasured warm-up per profile, followed by five measured B1 rankings per profile. Time the existing ranking operation, including competency construction and sorting. Report the linearly interpolated p95 over the 50 measured calls. The threshold is 500 ms per profile. Exclude fixture construction, API, database, browser and output serialization time.
- Rankings must repeat exactly. Ten fixed score-and-explanation fixtures must pass a separate automated test. Check the hand-calculated 60% weighted example, canonical and alias evidence, missing requirements and tie-breaking. Synthetic fixtures do not measure relevance or employment outcomes.
- Run the separate thin vertical slice through real FastAPI routes and an isolated PostgreSQL schema. Record the initial score, modify proficiency, confirm the older result is stale, and generate a fresh result with updated score and skill explanations. Require the integration test to pass.
- Record the actual environment, base SHA, fixture identity, raw timings and final test status. On timing failure, profile extraction and sorting, then retest against the same input. On correctness failure, stop treating the result as accepted and keep the failing case for repair.

## Deferred independent relevance evaluation

Keep PA1's B0 and B1, with B2 optional. Consent and de-identify 20 profiles, split by participant 10/10, and freeze 50 provenance-tracked real vacancies. Select 15 candidates per profile by predeclared role and seniority strata with a fixed seed independently of scores. Two blind assessors grade each of 300 pairs on 0–2. Keep 600 raw ratings, measure agreement before adjudication, and freeze the test split until the configuration is final. Assess within-pool mean nDCG@5 and grade-2 Precision@5, with an exploratory paired profile-level interval and coverage. Report the separate fixed-50 timing benchmark under NFR-01. Record unavailable labels as pending.
