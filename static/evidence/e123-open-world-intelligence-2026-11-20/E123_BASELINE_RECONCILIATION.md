# E120–E122 Forensic Baseline Reconciliation

- **Historical Offline Verifiers:**
  - E120: `47/47 checks passed` (`passed=True`)
  - E121: `17/17 checks passed` (`passed=True`)
  - E122: `E122 OFFLINE VERIFICATION: 37/37 checks passed` (`passed=True`)
  - E123-METR (prior): `10/10 checks passed` (`passed=True`)
  - E124 (prior): `9/9 checks passed` (`passed=True`)
- **Ancestry Discrepancy Documented:** Branches evolution-121, evolution-122, evolution-123, and evolution-124 all point to commit 2dee32731 (with uncommitted worktrees in /root/cain-e122, /root/cain-e123, /root/cain-e124). Committed E122 neural work lives on branch evolution-122-neural (aded98005, descended from evolution-120 e2cb6600e). Live production static evidence bundles (E120-E124) are committed on evolution-79. E123 Open-World branches cleanly from evolution-122-neural as evolution-123-open-world without disturbing any prior branch or worktree.
- **Duplicate Modules Inventoried:** 4 redundant pairs documented in `results.json` (`part02_forensic_baseline.duplicate_module_inventory`).
- **Live Long-Horizon Missions on Host (untouched):**
  - E119 6h: `DONE` (`39449` tasks, PASS)
  - E120 12h: `RUNNING` (`37417.43s / 43200s`)
  - E122 12h neural: `RUNNING` (`30544.7s / 43200s`)
