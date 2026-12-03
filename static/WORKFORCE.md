# CAIN-42 Workforce (Space guide)

Open **/workforce.html** for the governed workforce experience and in-browser evidence verification.

What is included here:

- `workforce.html`, `workforce-space.js`, `workforce-space.css` — the page.
- `workforce-evidence/demo-100/` — a real signed v5 evidence bundle (100 real workers, 10 fields, 200 verified tasks).
- `workforce-evidence/verify_e68_offline.py` — verify it offline with Python.
- `workforce-evidence/benchmarks.json` — 100/250/500/1,000 real worker measurements.
- `workforce-evidence/overview.json` — durable ClawX projection.
- `workforce-evidence/endurance.json` — the latest real endurance record.

Verify in the browser: open `/workforce.html`, click **Verify bundle in this browser**. The page checks the Ed25519
manifest signature and every SHA-256 digest locally; nothing is uploaded.

Verify with Python:

```bash
python3 workforce-evidence/verify_e68_offline.py workforce-evidence/demo-100
```

Trust: the bundle is signed by the operator authority key embedded in the manifest. Pin that key out of band.
A local bundle is not externally anchored.

Limits: the static Space cannot run the fleet. It shows measurements and evidence. Live model providers are BLOCKED
without credentials. 1,000 worker-hours is a target unless the endurance record says it was reached. No virtual
clock is used.
