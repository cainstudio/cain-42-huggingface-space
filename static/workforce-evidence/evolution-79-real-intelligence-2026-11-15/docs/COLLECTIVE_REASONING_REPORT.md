# Evolution 79 — Collective Reasoning Report

## Roles and messages
15 signed specialists; each model call emits a structured message with sender, recipient, mission,
task, evidence hashes, claims, confidence, dependencies, timestamp and authorization context.

## Collaboration process
PLANNER → SPECIALIST ASSIGNMENT → INDEPENDENT PROPOSALS → CALCULATOR → CONSENSUS → VERIFIER → ACCEPTED ANSWER.

The calculator is deterministic and does not trust model claims. Consensus is majority of evaluated
numeric results; ties fall back to the first valid proposal, never to a hidden answer.
