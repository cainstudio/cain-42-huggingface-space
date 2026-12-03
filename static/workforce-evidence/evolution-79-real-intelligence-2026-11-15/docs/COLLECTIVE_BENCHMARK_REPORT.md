# Evolution 79 — Collective Benchmark Report

**Tasks:** 100 synthetic multi-domain arithmetic tasks with deterministic answers.  
**Source:** reproducible templates; not GSM8K and not a general-intelligence test.

| Arm | Correct | Accuracy | Wilson 95% | Calls | Tokens |
|---|---:|---:|---|---:|---:|
| A deterministic first integer | 0 | 0.0 | [0.0, 0.037] | 0 | 0 |
| B single direct | 1 | 0.01 | [0.0018, 0.0545] | 100 | 7049 |
| F single expression + calc | 11 | 0.11 | [0.0625, 0.1863] | 100 | 10153 |
| C two proposals + calc | 17 | 0.17 | [0.1089, 0.2555] | 200 | 20306 |
| D four proposals + calc | 29 | 0.29 | [0.2101, 0.3854] | 400 | 40612 |
| E eight proposals + calc (25 tasks) | 7 | 0.28 | [0.1428, 0.4758] | 200 | 20272 |
| Schema oracle upper bound | 100 | 1.0 | — | 0 | 0 |

## Held-out replication (20 tasks, seed 790)
- Single direct: **0/20**
- Four proposals + calc: **8/20**

## Interpretation
The 4-proposal arm beats the single direct and single-expression arms in the main run. Eight agents
did not reliably improve over four. The schema oracle is a benchmark upper bound, not a deployed
system. The gain combines sample diversity, a deterministic calculator and consensus; it is not
evidence of general intelligence.
