# PA2 architecture decision records

## ADR-01 — Run B1 scoring inside the API process

**Status:** Selected for the Week 5 version. **Links:** FR-03, FR-04, NFR-01, R-01.

**Question.** Should skill-based scoring remain in the existing application, use a separate service, or run a mandatory embedding model?

**Criteria.** Correctness of skill-level explanations, deterministic behaviour, warm p95 at most 500 ms for the fixed offline workload, reproducible deployment and low solo maintenance effort.

**Decision.** Keep deterministic B1 and the canonical catalogue in the existing process. Retain B0 as an offline comparator. Evaluate optional B2 separately once labels and a resource budget exist. Use new fixed-50 evidence and score fixtures to check this design decision.

**Alternatives and consequences.** A separate scoring service would allow independent scaling and isolation but adds deployment, serialization, credentials and failure modes. Mandatory model inference could find related terms but requires a pinned model, more memory and additional validation. The selected option keeps operational cost low but shares CPU with the API. If API measurements reveal repeated latency misses, first profile data access and normalization, then reassess a service boundary.

## ADR-02 — Persist versioned match results and mark them stale

**Status:** Selected for the Week 5 version. **Links:** FR-02, FR-04, FR-05, NFR-02, R-02.

**Question.** How should saved explanations behave after a student's skill level, vacancy requirements or matching context changes?

**Criteria.** Traceability, visibility of stale results, predictable recomputation, reasonable storage and read latency.

**Decision.** Persist the score, per-skill trace, profile and vacancy revisions and the algorithm version. Include the catalogue/configuration fingerprint. A result with a changed input is stale. Recompute explicitly and persist a new result under the current fingerprint. Application-level ownership checks restrict result retrieval to the owner.

**Alternatives and consequences.** Always recomputing reads keeps output fresh but adds repeat compute and loses the displayed historical explanation. Recomputing on every edit gives fast reads but adds fan-out work and retry complexity. Revision-aware snapshots keep reads traceable but need cleanup policy and clear refresh behaviour. The initial real-DB slice validates a skill-level update.
