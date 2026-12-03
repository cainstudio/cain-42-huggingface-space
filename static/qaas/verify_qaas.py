#!/usr/bin/env python3
"""Test CAIN-42 Quorum-QaaS yourself: good inputs, bad inputs and forged receipts, against the live service.

Needs Python 3.8+, `pip install cryptography`, and these two files next to this one (no CAIN code):
    verify_qaas_receipt.py   verify_pbft_qc_bundle.py

    CAIN_API_KEY=<your key> python3 verify_qaas.py
No key yet? A free one:  curl -s -X POST https://cainstudio.online/subscribe/free/signup \
                              -H 'content-type: application/json' -d '{"email":"you@example.com"}'
Uses 2 quorum co-signatures of your hourly 120. Exit 0 only if every check passes.
"""
import base64
import copy
import hashlib
import json
import os
import sys
import time
import urllib.error
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import verify_qaas_receipt as V  # noqa: E402  (standalone verifier, no CAIN imports)

SITE = "https://cainstudio.online"
KEY = os.environ.get("CAIN_API_KEY", "")
results = []


def call(method, path, body=None, key=None):
    h = {"content-type": "application/json", "user-agent": "cain-verify-qaas"}
    if key:
        h["X-API-Key"] = key
    req = urllib.request.Request(SITE + path, method=method, headers=h,
                                 data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read() or b"{}")
        except ValueError:
            return e.code, {}
    except (TimeoutError, OSError) as e:
        return 0, {"error": str(e)}


def check(name, ok):
    results.append(bool(ok))
    print(("PASS " if ok else "FAIL ") + name)


def offline(receipt, pin, digest=None):
    try:
        return V.verify_receipt(receipt, pin=pin, digest=digest)["verdict"]
    except Exception as e:  # a crash on a forged receipt counts as a rejection, but say so
        return "REJECTED (%s)" % type(e).__name__


if not KEY:
    sys.exit(__doc__)

# 1 the cluster
s, st = call("GET", "/api/v1/quorum/status")
check("cluster HEALTHY, N=4 f=1 quorum=3", s == 200 and st.get("health") == "HEALTHY"
      and (st.get("n"), st.get("f"), st.get("quorum")) == (4, 1, 3))
s, m = call("GET", "/api/v1/live-cluster/membership?cluster=" + str(st.get("cluster_id")))
PIN = (m or {}).get("configuration_hash")
check("membership hash published", s == 200 and isinstance(PIN, str) and len(PIN) == 64)

# 2 bad requests are refused
digest = hashlib.sha256(("verify_qaas %s %s" % (time.time(), os.getpid())).encode()).hexdigest()
s, _ = call("POST", "/api/v1/quorum/notarize", {"digest": digest})
check("no API key -> 401", s == 401)
for bad in ["abc", digest + "0", "z" * 64, "", "../../etc/passwd"]:
    s, _ = call("POST", "/api/v1/quorum/notarize", {"digest": bad}, KEY)
    check("bad digest %r -> 400/422" % bad[:20], s in (400, 422))

# 3 a real quorum co-signing
t0 = time.time()
s, n = call("POST", "/api/v1/quorum/notarize", {"digest": digest}, KEY)
rc = (n or {}).get("receipt") or {}
check("co-sign -> NOTARIZED (%.1f s)" % (time.time() - t0), s == 200 and n.get("verdict") == "NOTARIZED")
check("receipt is for my digest", rc.get("digest") == digest)
s, v = call("POST", "/api/v1/quorum/verify", {"receipt": rc, "pin": PIN})
check("server /verify -> NOTARIZED", s == 200 and v.get("verdict") == "NOTARIZED")
check("OFFLINE verify, pinned, my digest -> NOTARIZED", offline(rc, PIN, digest) == "NOTARIZED")

# 4 the same request again is a replay, not a second entry
s, n2 = call("POST", "/api/v1/quorum/notarize", {"digest": digest, "request_id": rc.get("request_id")}, KEY)
check("same request_id -> idempotent replay, same sequence", s == 200 and n2.get("idempotent_replay") is True
      and (n2.get("receipt") or {}).get("sequence") == rc.get("sequence"))

# 5 forgeries are rejected offline
def forged(name, mutate, pin=None):
    f = copy.deepcopy(rc)
    mutate(f)
    check("forged: %s -> rejected" % name, offline(f, pin or PIN, None if "digest" in name else digest) != "NOTARIZED")


other = hashlib.sha256(b"a different document").hexdigest()
forged("digest swapped", lambda f: (f.update(digest=other), f["operation"]["data"].update(digest=other)))
forged("sequence changed", lambda f: f.update(sequence=f["sequence"] + 1))
sigs = rc.get("commit_qc", {}).get("bundle", {}).get("individual_signatures", {})
first = sorted(sigs)[0] if sigs else None


def flip_sig(f):  # change one byte of one replica's Ed25519 signature, leave everything else intact
    vote = f["commit_qc"]["bundle"]["individual_signatures"][first]
    raw = bytearray(base64.b64decode(vote["signature_b64"]))
    raw[0] ^= 0x01
    vote["signature_b64"] = base64.b64encode(bytes(raw)).decode()


def drop_vote(f):
    b = f["commit_qc"]["bundle"]
    b["individual_signatures"].pop(first)
    b["signer_set"] = [x for x in b["signer_set"] if (x if isinstance(x, str) else x.get("node_id")) != first]
    f["commit_qc"]["signer_set"] = b["signer_set"]


forged("one commit signature corrupted", flip_sig)
forged("one vote removed (2 of 4, below quorum)", drop_vote)
forged("membership replaced by the forger's (wrong pin)", lambda f: None, pin="0" * 64)
s, v = call("POST", "/api/v1/quorum/verify", {"receipt": dict(rc, sequence=rc.get("sequence", 0) + 1), "pin": PIN})
check("server /verify rejects a changed sequence", v.get("verdict") != "NOTARIZED")

print("\n%d/%d checks passed" % (sum(results), len(results)))
sys.exit(0 if all(results) else 1)
