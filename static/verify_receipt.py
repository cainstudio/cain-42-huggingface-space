# Verify a CODEGUARD receipt yourself. No CAIN code; needs only: pip install cryptography
# Usage: python3 verify_receipt.py [--pin <base64 Ed25519 public key>] "shred -u ~/.ssh/id_rsa"
# It asks the live gate for a decision, checks the Ed25519 signature, recomputes the action hash from your own
# command, then flips the verdict to show the signature breaks.
#
# Trust anchor: pass --pin with the CODEGUARD public key you obtained from a channel the issuer does not control
# (compare its SHA-256 fingerprint, printed below, with the one published there). Without --pin the key is
# fetched from the same server that signed the receipt, which proves integrity only (the receipt was not
# changed after signing), not who signed it; the output then says "unpinned. integrity only.".
import argparse, base64, hashlib, json, sys, urllib.request
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

H = "https://cainstudio.online/codeguard-keystone"
UNPINNED = "unpinned. integrity only."
canon = lambda o: json.dumps(o, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def fingerprint(key_b64):
    return hashlib.sha256(base64.b64decode(key_b64)).hexdigest()


def verify(receipt, pinned_b64=None, fetch_key=None):
    """Return (ok, anchor, why). With pinned_b64 the receipt must verify under that key and name it; without
    one the key comes from fetch_key() and anchor is UNPINNED. A failure never raises; it returns ok=False."""
    if pinned_b64:
        key_b64, anchor = pinned_b64, "pinned " + fingerprint(pinned_b64)[:16]
        if receipt.get("public_key_b64") not in (None, pinned_b64):
            return False, anchor, "receipt names a different key than the pinned one"
    else:
        key_b64, anchor = fetch_key(), UNPINNED
    body = {k: v for k, v in receipt.items() if k not in ("signature_b64", "public_key_b64")}
    try:
        Ed25519PublicKey.from_public_bytes(base64.b64decode(key_b64)).verify(
            base64.b64decode(receipt["signature_b64"]), canon(body).encode())
    except Exception:
        return False, anchor, "signature does not verify"
    return True, anchor, ""


def post(url, body):
    r = urllib.request.Request(url, json.dumps(body).encode(), {"content-type": "application/json"})
    return json.load(urllib.request.urlopen(r))


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--pin", help="CODEGUARD public key (base64) obtained out of band")
    ap.add_argument("command", nargs="?", default="rm -rf /")
    a = ap.parse_args(argv)
    action = {"tool": "Bash", "cwd": "/home/dev/app", "command": a.command}
    rc = post(H + "/check", {"action": action})["receipt"]
    fetch = lambda: json.load(urllib.request.urlopen(H + "/public-key"))["public_key_b64"]
    ok, anchor, why = verify(rc, a.pin, fetch)
    if not ok:
        print("signature: INVALID (" + why + ") | key:", anchor)
        return 1
    mine = hashlib.sha256(canon({"tool": "Bash", "command": action["command"], "cwd": action["cwd"],
                                 "workspace": action["cwd"]}).encode()).hexdigest()
    print("decision:", rc["decision"], "| signature: VALID | key:", anchor, "| action hash matches mine:", mine == rc["action_sha256"])
    if not a.pin:
        print("key fingerprint (compare out of band, then re-run with --pin):", fingerprint(fetch()))
    flipped = dict(rc, decision="DENY" if rc["decision"] == "ALLOW" else "ALLOW")   # flip the verdict
    bad, _, _ = verify(flipped, a.pin, fetch)
    print("flipped verdict to", flipped["decision"], "->", "signature ACCEPTED (bad)" if bad else "signature REJECTED")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
