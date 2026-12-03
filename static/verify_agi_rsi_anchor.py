#!/usr/bin/env python3
"""Verify the CAIN-42 HF evidence anchor offline.

Usage:
  python3 verify_agi_rsi_anchor.py [directory-containing-anchor]

Checks: Ed25519 signature, anchor field language, every listed file hash, and the
dataset row hash/count if the companion dataset is present. Imports no CAIN code.

The signature proves the anchor bytes; it does not prove the scientific claims.
"""
from __future__ import annotations
import base64, hashlib, json, sys
from pathlib import Path
try:
    from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
except Exception as e:
    print("NEED cryptography:", e)
    raise SystemExit(2)

ROOT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent
ok = bad = 0
def ck(name, cond, detail=""):
    global ok, bad
    if cond: ok += 1; print("PASS", name, detail)
    else: bad += 1; print("FAIL", name, detail)
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def canon(o): return json.dumps(o, sort_keys=True, separators=(",", ":")).encode()

anchor = json.loads((ROOT/"agi-rsi-anchor.json").read_text())
sig = base64.b64decode((ROOT/"agi-rsi-anchor.sig").read_text().strip())
pub = Ed25519PublicKey.from_public_bytes(base64.b64decode(anchor["public_key_b64"]))
ck("schema", anchor.get("schema") == "cain42.hf.evidence_anchor.v1")
ck("identity", anchor.get("identity") == "CAIN-42 is an AGI–RSI research organism.")
ck("agi_status", anchor.get("agi_status") == "NOT ESTABLISHED")
ck("rsi_status", anchor.get("rsi_status") == "EXPERIMENTAL")
try:
    pub.verify(sig, canon(anchor)); ck("ed25519_signature", True)
except Exception as e:
    ck("ed25519_signature", False, str(e))
for f in anchor["files"]:
    p = ROOT / f["path"]
    ck("hash:"+f["path"], p.exists() and sha(p) == f["sha256"])
ck("verifier_present", (ROOT/anchor["verifier"]).exists())
ck("non_claims_present", len(anchor.get("non_claims", [])) >= 3)
ds = anchor.get("dataset", {})
ck("dataset_declared", ds.get("repo","").startswith("https://huggingface.co/datasets/"))
# Optional local dataset check (repo layout has it one level up from static).
local = ROOT.parent.parent / "huggingface-dataset-cain-42-evidence" / "data" / "experiment_rows.jsonl"
if local.exists():
    ck("dataset_rows_sha256", sha(local) == ds.get("rows_sha256"))
    ck("dataset_row_count", sum(1 for _ in local.open()) == ds.get("rows"))
else:
    print("SKIP local dataset rows (download from the dataset repo if you want this check)")
print(f"\n{ok} checks passed; {bad} failed")
sys.exit(0 if bad == 0 else 1)
