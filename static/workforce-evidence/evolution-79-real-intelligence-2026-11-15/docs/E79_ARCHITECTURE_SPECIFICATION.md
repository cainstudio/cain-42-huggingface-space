# Evolution 79 — Architecture Specification

1. `models.py` — local transformer runtime, batched inference, telemetry, provider health.
2. `specialists.py` — 15 signed model-backed specialist identities, token budgets, kill-switch boundary, structured messages.
3. `benchmark.py` — 100 synthetic multi-domain arithmetic tasks, deterministic baseline, single model, 2/4/8 specialist consensus, GSM8K probe.
4. `research.py` — hypotheses, deterministic analysis, held-out replication, model interpretation (not promoted to fact), encrypted memory.
5. `memory_eval.py` — BM25 retrieval plus local model answer accuracy on LoCoMo and MemoryAgentBench subsets.
6. `agentic75.py` — 75-SKU maturity matrix.
7. `evidence79.py` — 20-field signed evidence, key rotation, artifact hashes, optional append-only remote anchor.
8. `clawx79.py` — 15 authenticated local views.

Invariant: model output is never authorization. The calculator and verifier are deterministic; model interpretation is `MODEL_INFERENCE`, not trusted fact.
