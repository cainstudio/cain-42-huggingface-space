# Evolution 123 Independent Reproduction & External Human Review Instructions

Entity: FIRME AI CORPORATION | System: CAIN-42 Proto-VAGI | AGI Status: NOT ACHIEVED

## 1. Offline Cryptographic & Statistical Verification (0 CAIN Imports)
```bash
python3 -I verify_e123_open_world_offline.py .
```
Or as unprivileged user `nobody`:
```bash
su -s /bin/sh nobody -c "python3 -I /path/to/e123-open-world-intelligence-2026-11-20/verify_e123_open_world_offline.py /path/to/e123-open-world-intelligence-2026-11-20"
```

## 2. Full Experimental Reproduction from Branch `evolution-123-open-world`
```bash
git checkout evolution-123-open-world
PYTHONPATH=. python3 -m cain.e123_open_world.lab
PYTHONPATH=. python3 -m cain.e123_open_world.evidence
PYTHONPATH=. python3 -m pytest tests/test_e123_open_world.py -v
```

## 3. External Human Reviewer Disagreement Protocol (G18 — Currently BLOCKED)
An independent external reviewer (unaffiliated with FIRME AI CORPORATION) may:
1. Run `verify_e123_open_world_offline.py` on an untouched archive copy.
2. Inspect `results.json` raw boolean arrays and recompute every McNemar / Brier / ECE / transfer claim.
3. Submit a signed JSON attestation recording `AGREE`, `PARTIAL_DISAGREEMENT`, or `DISAGREE` with specific gate IDs and findings.
Until an independent external human completes this review, **G18 remains BLOCKED**.
