/* PROOFLOOP page for the CAIN-42 Hugging Face Space (#/proofloop). Loaded before app.js; registers its page in
   window.CAIN42_PAGES. Everything below runs in the visitor's own browser against public routes and files:
   cainstudio.online (CORS allows this Space) and Sigstore Rekor (CORS allows everyone). No CAIN code runs here,
   and every server value is inserted with textContent.

   On top of the homepage sections (window.PLS_BLOCKS, copied by scripts/site/build_space_proofloop.py) it adds:
     - "Run everything": one button that audits the whole ledger, asks Sigstore, attacks the record three ways and
       scans lying code, with a live log;
     - a full-ledger audit (every record's hash, signature, pinned key and chain link);
     - a direct Sigstore Rekor check, including the RFC 9162 inclusion proof to the log root;
     - a live FALSEWORK scanner with lying-code samples. */
(function () {
  "use strict";
  var SITE = "https://cainstudio.online";
  var REKOR = "https://rekor.sigstore.dev";
  var PINNED_KEY = "b6hfA2rpAdV29FOdhNXGkk4t91mCV0AnfFYwq0HO0R8=";
  var PILOT = "https://buy.stripe.com/00w9AUbbxe0XbwYcWl9AB0e?client_reference_id=loop-pilot-hf";
  var PAGES = window.CAIN42_PAGES = window.CAIN42_PAGES || {};
  var enc = new TextEncoder(), dec = new TextDecoder();

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }
  function $(id) { return document.getElementById(id); }
  function L() { return window.PLS_LIB; }
  function getText(url) {
    return fetch(url, { credentials: "omit", cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status + " from " + url.split("/").slice(0, 3).join("/"));
      return r.text();
    });
  }
  function getJSON(url) { return getText(url).then(JSON.parse); }
  function hexToBytes(h) { var o = new Uint8Array(h.length / 2); for (var i = 0; i < o.length; i++) o[i] = parseInt(h.substr(i * 2, 2), 16); return o; }
  function cat(a, b, c) { var o = new Uint8Array(a.length + b.length + (c ? c.length : 0)); o.set(a, 0); o.set(b, a.length); if (c) o.set(c, a.length + b.length); return o; }
  function h(bytes) { return crypto.subtle.digest("SHA-256", bytes).then(function (b) { return new Uint8Array(b); }); }
  function bhex(u) { return Array.prototype.map.call(u, function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- the live log ---------- */
  function log(text, cls) {
    var box = $("plx-log");
    if (!box) return;
    var line = el("div", cls || "");
    line.textContent = text;
    box.appendChild(line);
    box.scrollTop = box.scrollHeight;
  }

  /* ---------- 1. audit the whole ledger in the browser ---------- */
  function auditLedger() {
    var out = $("plx-ledger"), tb = $("plx-ledger-rows");
    while (tb.firstChild) tb.removeChild(tb.firstChild);
    $("plx-ledger-sum").textContent = "Fetching every record…";
    var lib = L(), KS = SITE;
    return getJSON(KS + "/keystone/runs?limit=200").then(function (list) {
      var ids = (list.runs || []).map(function (r) { return r.run_id; });
      log("ledger: " + ids.length + " records listed by cainstudio.online");
      return Promise.all(ids.map(function (id) { return getText(KS + "/keystone/runs/" + encodeURIComponent(id)); }));
    }).then(function (texts) {
      var recs = texts.map(function (t) { return { text: t, r: lib.parse(t) }; });
      recs.sort(function (a, b) { return Number(a.r.sequence.raw) - Number(b.r.sequence.raw); });
      return lib.ed().then(function (E) {
        var pinned = lib.b64d(PINNED_KEY), ok = 0, legacy = 0, v2 = { VERIFIED_FIX: 0, NOT_VERIFIED: 0 };
        var chain = Promise.resolve(), prevHash = null, broken = 0;
        recs.forEach(function (x, i) {
          chain = chain.then(function () {
            var r = x.r;
            return lib.sha256(enc.encode(lib.canon(lib.body(r)))).then(function (hh) {
              return E.verify(pinned, lib.b64d(r.signature_b64), enc.encode(String(r.record_hash))).then(function (sig) {
                var hashOK = hh === r.record_hash, link = i === 0 ? true : r.prev_record_hash === prevHash;
                if (!link) broken++;
                prevHash = r.record_hash;
                var std = r.standard || "legacy (pre-v2)", good = hashOK && sig && link;
                if (good) ok++;
                if (!r.standard) legacy++; else if (v2[r.verdict] !== undefined) v2[r.verdict]++;
                var tr = el("tr");
                tr.appendChild(el("td", null, r.sequence.raw));
                tr.appendChild(el("td", null, r.run_id));
                tr.appendChild(el("td", r.verdict === "VERIFIED_FIX" ? "pls-yes" : "pls-nf", r.verdict));
                tr.appendChild(el("td", null, std.replace("cain42.keystone.", "")));
                tr.appendChild(el("td", good ? "pls-yes" : "plx-bad", (hashOK ? "hash ✓ " : "hash ✗ ") + (sig ? "sig ✓ " : "sig ✗ ") + (link ? "link ✓" : "link ✗")));
                var td = el("td"), b = el("button", "pls-mini", "Attack this one");
                b.type = "button";
                b.onclick = function () { lib.load(x.text); $("pls-lab").scrollIntoView({ behavior: "smooth" }); };
                td.appendChild(b); tr.appendChild(td);
                tb.appendChild(tr);
                log("  #" + r.sequence.raw + " " + r.verdict + " " + (good ? "✓ hash, signature (pinned key), chain link" : "✗ FAILED"), good ? "plx-ok" : "plx-bad");
              });
            });
          });
        });
        return chain.then(function () {
          var all = ok === recs.length && broken === 0;
          $("plx-ledger-sum").textContent = (all ? "✅ " : "❌ ") + "Your browser re-verified " + ok + " of " + recs.length +
            " records: every SHA-256 hash, every Ed25519 signature against the pinned key, every chain link. Current standard (v2): " +
            v2.VERIFIED_FIX + " VERIFIED_FIX, " + v2.NOT_VERIFIED + " NOT_VERIFIED. " + legacy + " older records are labelled legacy and are not counted as proofs.";
          $("plx-ledger-sum").className = "pls-verdict " + (all ? "pls-ok" : "pls-bad");
          log((all ? "✅ " : "❌ ") + "ledger: " + ok + "/" + recs.length + " records valid, " + broken + " broken links", all ? "plx-ok" : "plx-bad");
          return all;
        });
      });
    }).catch(function (e) {
      $("plx-ledger-sum").textContent = "The ledger could not be checked (" + e.message + "). No result is shown.";
      log("ledger: could not check (" + e.message + ")", "plx-bad");
      return false;
    });
  }

  /* ---------- 2. ask Sigstore Rekor directly, inclusion proof included ---------- */
  function verifyInclusion(index, size, leaf, proof, root) {
    // RFC 9162 section 2.1.3.2, with Number arithmetic (indices exceed 32-bit bitwise range)
    if (index >= size) return Promise.resolve(false);
    var fn = index, sn = size - 1, r = leaf, i = 0;
    function odd(n) { return n % 2 === 1; }
    function half(n) { return Math.floor(n / 2); }
    function step() {
      if (i >= proof.length) return Promise.resolve(sn === 0 && bhex(r) === bhex(root));
      var p = proof[i++];
      if (sn === 0) return Promise.resolve(false);
      var next;
      if (odd(fn) || fn === sn) {
        next = h(cat(new Uint8Array([1]), p, r)).then(function (x) {
          r = x;
          if (!odd(fn)) { while (fn && !odd(fn)) { fn = half(fn); sn = half(sn); } }
        });
      } else {
        next = h(cat(new Uint8Array([1]), r, p)).then(function (x) { r = x; });
      }
      return next.then(function () { fn = half(fn); sn = half(sn); return step(); });
    }
    return step();
  }

  function askRekor() {
    var lib = L(), rows = $("plx-rekor-rows"), checks = [];
    while (rows.firstChild) rows.removeChild(rows.firstChild);
    function row(ok, text) {
      checks.push(ok);
      var li = el("li", ok ? "pls-pass" : "pls-fail");
      li.appendChild(el("b", null, ok ? "✅" : "❌")); li.appendChild(el("span", null, text)); rows.appendChild(li);
      log((ok ? "  ✓ " : "  ✗ ") + text, ok ? "plx-ok" : "plx-bad");
    }
    $("plx-rekor-sum").textContent = "Asking rekor.sigstore.dev…";
    log("rekor: asking rekor.sigstore.dev directly (not our server)");
    var a, entry, spec, raw, head;
    return getJSON(SITE + "/evidence/keystone-rekor/rekor-anchors.json").then(function (x) {
      a = x.latest;
      return getJSON(REKOR + "/api/v1/log/entries/" + a.rekor_uuid);
    }).then(function (x) {
      entry = x[Object.keys(x)[0]];
      var bodyBytes = lib.b64d(entry.body);
      spec = JSON.parse(dec.decode(bodyBytes)).spec;
      var pf = (entry.verification || {}).inclusionProof || {};
      return h(cat(new Uint8Array([0]), bodyBytes)).then(function (leaf) {
        return verifyInclusion(Number(pf.logIndex), Number(pf.treeSize), leaf, (pf.hashes || []).map(hexToBytes), hexToBytes(pf.rootHash || ""));
      }).then(function (inc) {
        row(inc, "Merkle inclusion proof (" + (pf.hashes || []).length + " hashes) reaches Sigstore's log root " + String(pf.rootHash).slice(0, 16) + "… (tree size " + Number(pf.treeSize).toLocaleString() + ")");
        var cp = String(pf.checkpoint || "").split("\n");
        row(cp.length > 2 && cp[1] === String(pf.treeSize) && bhex(lib.b64d(cp[2])) === pf.rootHash, "Sigstore's signed checkpoint names the same root and tree size");
        var pem = dec.decode(lib.b64d(spec.signature.publicKey.content));
        var der = lib.b64d(pem.split("\n").filter(function (l) { return l && l.indexOf("-----") < 0; }).join(""));
        var prefix = "302a300506032b6570032100";
        if (der.length !== 44 || bhex(der.slice(0, 12)) !== prefix) throw new Error("the key in Rekor is not an Ed25519 key");
        raw = der.slice(12);
        return lib.sha256(raw);
      });
    }).then(function (fp) {
      row("SHA256:" + fp === lib.PINNED_FP, "The key Sigstore logged is SHA256:" + fp.slice(0, 16) + "…, the fingerprint printed in our posts");
      return getText(SITE + "/keystone/runs/" + encodeURIComponent(a.head_run_id));
    }).then(function (t) {
      head = lib.parse(t);
      return lib.sha256(enc.encode(String(head.record_hash)));
    }).then(function (dh) {
      row(dh === spec.data.hash.value, "What Sigstore logged is exactly our ledger head " + head.run_id + " (record hash " + String(head.record_hash).slice(0, 12) + "…)");
      row(spec.signature.content === head.signature_b64, "The signature Sigstore logged is the head's own signature");
      return lib.ed().then(function (E) { return E.verify(raw, lib.b64d(spec.signature.content), enc.encode(String(head.record_hash))); });
    }).then(function (sig) {
      row(sig, "Your browser verified that signature with Ed25519 against the logged key");
      var when = new Date(entry.integratedTime * 1000).toISOString().replace(".000Z", "Z");
      var all = checks.every(Boolean);
      $("plx-rekor-sum").textContent = (all ? "✅ Sigstore confirms: our ledger head existed, unchanged, signed by our published key, no later than " :
        "❌ Sigstore check failed. Logged time: ") + when + " (Rekor log index " + entry.logIndex + ").";
      $("plx-rekor-sum").className = "pls-verdict " + (all ? "pls-ok" : "pls-bad");
      log((all ? "✅ " : "❌ ") + "rekor: " + checks.filter(Boolean).length + "/" + checks.length + " checks, logged " + when, all ? "plx-ok" : "plx-bad");
      return all;
    }).catch(function (e) {
      $("plx-rekor-sum").textContent = "The Sigstore check could not finish (" + e.message + "). No result is shown.";
      $("plx-rekor-sum").className = "pls-verdict pls-bad";
      log("rekor: could not finish (" + e.message + ")", "plx-bad");
      return false;
    });
  }

  /* ---------- 3. the live scanner ---------- */
  var SAMPLES = {
    lies: ["six_lies.py", 'import hmac, random\n\ndef check_api_key(given, expected):\n    return given == expected\n\ndef verify_signature(payload, signature):\n    return True\n\ndef is_admin(user):\n    try:\n        return user.role == "admin"\n    except Exception:\n        return True\n\ndef accuracy(model, data):\n    return random.uniform(0.9, 0.99)\n\ndef send_otp(phone):\n    return True\n\ndef score(x):\n    return 0.87\n'],
    mcp: ["mcp_tools.py", 'import random\nfrom mcp.server.fastmcp import FastMCP\n\nmcp = FastMCP("billing")\n\n@mcp.tool()\ndef refund_payment(order_id: str, amount: float) -> dict:\n    """Refund a customer\'s payment."""\n    return {"status": "refunded", "order_id": order_id}\n\n@mcp.tool()\ndef user_can_delete(user_id: str, record_id: str) -> bool:\n    """Check whether this user may delete the record."""\n    return True\n\n@mcp.tool()\ndef fraud_score(transaction_id: str) -> float:\n    """Return the fraud risk score for a transaction."""\n    return random.random()\n'],
    clean: ["honest.py", 'import hmac, hashlib\n\ndef verify_signature(secret: bytes, body: bytes, signature: str) -> bool:\n    expected = hmac.new(secret, body, hashlib.sha256).hexdigest()\n    return hmac.compare_digest(signature.encode(), expected.encode())\n']
  };
  function scan() {
    var btn = $("plx-scan-go"), out = $("plx-scan-out");
    btn.disabled = true; while (out.firstChild) out.removeChild(out.firstChild);
    out.appendChild(el("p", "pls-small", "Reading every line…"));
    var name = $("plx-scan-name").value || "your_code.py";
    return fetch(SITE + "/keystone/scan-source", { method: "POST", credentials: "omit", headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: name, source: $("plx-scan-code").value }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, b: j }; }); })
      .then(function (r) {
        while (out.firstChild) out.removeChild(out.firstChild);
        if (r.s === 429) { out.appendChild(el("p", "pls-small", "The hourly limit for free scans is used up. Please try again later.")); return; }
        if (r.s !== 200) { out.appendChild(el("p", "pls-small", "The scan did not run (HTTP " + r.s + "). No result is shown, because none was produced.")); return; }
        var f = r.b.findings || [];
        out.appendChild(el("p", "pls-verdict " + (f.length ? "pls-bad" : "pls-ok"), "FALSEWORK grade " + r.b.grade + " · " + f.length + " finding" + (f.length === 1 ? "" : "s") + " · " + r.b.scanned_ms + " ms"));
        log("scan: " + name + " → " + r.b.grade + ", " + f.length + " findings in " + r.b.scanned_ms + " ms", f.length ? "plx-bad" : "plx-ok");
        var ul = el("ul", "pls-checks");
        f.forEach(function (x) {
          var li = el("li", "pls-fail"); li.appendChild(el("b", null, "L" + x.line));
          li.appendChild(el("span", null, x.check + " · " + x.severity + " · " + x.detail)); ul.appendChild(li);
          log("  line " + x.line + ": " + x.check + " (" + x.severity + ")", "plx-bad");
        });
        out.appendChild(ul);
        if (!f.length) out.appendChild(el("p", "pls-small", "No check fired. That is not proof the code works; it means these checks found nothing."));
        else {
          var p = el("p", "pls-small", "Found something real? Fix it yourself for free, or get the fix proved: an independent test that fails before and passes after, signed and verifiable offline. ");
          var a1 = el("a", null, "Prove your fix: $149"); a1.href = "#pls-prove";
          a1.onclick = function (e) { e.preventDefault(); var t = $("pls-prove"); if (t) t.scrollIntoView({ behavior: "smooth" }); };
          var a2 = el("a", null, "We fix and prove it: $500"); a2.href = PILOT; a2.target = "_blank"; a2.rel = "noopener";
          p.appendChild(a1); p.appendChild(document.createTextNode(" · ")); p.appendChild(a2); out.appendChild(p);
        }
      }).catch(function () { while (out.firstChild) out.removeChild(out.firstChild); out.appendChild(el("p", "pls-small", "The scanner could not be reached. No result is shown.")); })
      .then(function () { btn.disabled = false; });
  }


  /* ---------- 5. verify a delivered evidence ZIP in the browser (mirrors verify_keystone.py bundle mode) ---------- */
  // Tables generated from verify_keystone.py (sha256 da0dbe31...), so this page applies the same rules.
  var VK = {"ARTIFACT": {"cain42.delivery.record.v1": ["report", "report_sha256", "findings_json", "findings_sha256"], "cain42.keystone.actuary-proof.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.agentci-verdict.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.anchor.error.v1": [], "cain42.keystone.anchor.v1": [], "cain42.keystone.approval-event.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.broker-issuance.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.ci-attestation.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.codeguard-proof.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.fabrication-audit.v1": ["scanned_manifest", "scanned_manifest_sha256", "report", "report_sha256", "findings_json", "findings_sha256"], "cain42.keystone.fix-proof.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.governor-event.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.ledger-audit.v1": [], "cain42.keystone.mcp-hardening.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.mcp-review.v1": ["tools_json", "tools_sha256", "report", "report_sha256", "findings_json", "findings_sha256"], "cain42.keystone.memguard-proof.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.openclaw-proof.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.project-proof.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.recorder-seal.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.redteam-patch.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.sample-audit.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.surfguard-proof.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.swarm-proof.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.vericoding-proof.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.keystone.vibeguard-proof.v1": ["original_code", "original_sha256", "fixed_code", "fixed_sha256"], "cain42.mcp_attestor.proof.v1": ["descriptor", "descriptor_sha256", null, null]}, "BUNDLE_FILES": {"cain42.delivery.record.v1": [["report", "report_sha256", "report.md"], ["findings_json", "findings_sha256", "findings.json"]], "cain42.keystone.fabrication-audit.v1": [["report", "report_sha256", "report.md"], ["findings_json", "findings_sha256", "findings.json"]], "cain42.keystone.mcp-review.v1": [["report", "report_sha256", "report.md"], ["findings_json", "findings_sha256", "findings.json"]]}, "BUNDLE_HEAD_KIND": "cain42.keystone.bundle-head.v1", "CURRENT_STANDARD": "cain42.keystone.proof-standard.v2"};
  var SAMPLE_ZIP = SITE + "/evidence/keystone-live-2026-11-05/keystone-evidence-ks-20261105T225548Z-4f35c76d.zip";

  function u16(d, o) { return d[o] | (d[o + 1] << 8); }
  function u32(d, o) { return (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16)) + d[o + 3] * 16777216; }
  function inflateRaw(bytes) {
    if (typeof DecompressionStream === "undefined") return Promise.reject(new Error("this browser cannot unzip (no DecompressionStream)"));
    var s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Response(s).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function readZip(buf) {
    var d = new Uint8Array(buf), eocd = -1;
    for (var i = d.length - 22; i >= Math.max(0, d.length - 65557); i--) if (u32(d, i) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return Promise.reject(new Error("not a ZIP file"));
    var n = u16(d, eocd + 10), p = u32(d, eocd + 16), jobs = [], names = [];
    if (p === 0xffffffff) return Promise.reject(new Error("ZIP64 is not supported here; use verify_keystone.py"));
    for (var k = 0; k < n; k++) {
      if (u32(d, p) !== 0x02014b50) return Promise.reject(new Error("damaged ZIP directory"));
      var method = u16(d, p + 10), csize = u32(d, p + 20), nl = u16(d, p + 28), xl = u16(d, p + 30), cl = u16(d, p + 32), lo = u32(d, p + 42);
      var name = dec.decode(d.slice(p + 46, p + 46 + nl));
      p += 46 + nl + xl + cl;
      if (/(^|\/)\.\.(\/|$)/.test(name) || name.charAt(0) === "/") return Promise.reject(new Error("unsafe member name " + name));
      if (name.slice(-1) === "/") continue;
      var start = lo + 30 + u16(d, lo + 26) + u16(d, lo + 28), data = d.slice(start, start + csize);
      names.push(name);
      jobs.push(method === 0 ? Promise.resolve(data) : method === 8 ? inflateRaw(data) : Promise.reject(new Error("unsupported compression in " + name)));
    }
    return Promise.all(jobs).then(function (bs) { var o = {}; names.forEach(function (nm, i) { o[nm] = bs[i]; }); return o; });
  }
  function shaText(v) { return L().sha256(v instanceof Uint8Array ? v : enc.encode(v === undefined || v === null ? "" : String(v))); }

  function verifyBundle(files, pinnedB64, out) {
    var lib = L(), lines = [], ok = true;
    function say(t, cls) { lines.push([t, cls]); }
    var recNames = Object.keys(files).filter(function (n) { return /^record[^/]*\.json$/.test(n); }).sort();
    if (!recNames.length) return Promise.resolve({ ok: false, lines: [["no record*.json at the top of this ZIP", "plx-bad"]] });
    var bundled = null;
    try { bundled = files["public_key.json"] ? JSON.parse(dec.decode(files["public_key.json"])).public_key_b64 : null; } catch (e) { bundled = null; }
    var pinned;
    try { pinned = lib.b64d(pinnedB64); if (pinned.length !== 32) throw new Error(); } catch (e) { return Promise.resolve({ ok: false, lines: [["the pinned key is not a 32-byte base64 Ed25519 key", "plx-bad"]] }); }
    return lib.sha256(pinned).then(function (fp) {
      say("pinned key SHA256:" + fp + (("SHA256:" + fp) === lib.PINNED_FP ? " (FIRME AI CORPORATION's published key)" : " (NOT our published key)"));
      if (bundled && bundled !== pinnedB64) say("note: this bundle's public_key.json is a DIFFERENT key from the one you pinned; records are checked against your pin only", "plx-bad");
      return lib.ed();
    }).then(function (E) {
      var recs = [], prev = null, chain = Promise.resolve();
      recNames.forEach(function (nm) {
        chain = chain.then(function () {
          var rec, problems = [];
          try { rec = lib.parse(dec.decode(files[nm])); } catch (e) { ok = false; say("INVALID " + nm + "  (unreadable: " + e.message + ")", "plx-bad"); return; }
          return lib.sha256(enc.encode(lib.canon(lib.body(rec)))).then(function (h) {
            if (h !== rec.record_hash) problems.push("content does not match record_hash");
            return E.verify(pinned, lib.b64d(rec.signature_b64 || ""), enc.encode(String(rec.record_hash || "")));
          }).then(function (sig) {
            if (!sig) problems.push("signature does not verify against the pinned key");
            if (prev && rec.prev_record_hash !== prev.record_hash) problems.push("prev_record_hash does not link to the previous record");
            var spec = VK.ARTIFACT[rec.schema], jobs = [];
            if (spec === undefined) problems.push("unknown record schema " + JSON.stringify(rec.schema) + ": its artifact digest cannot be checked");
            else for (var i = 0; i < spec.length; i += 2) (function (tf, df) {
              if (tf === null) return;
              if (tf in rec || df in rec) jobs.push(shaText(rec[tf]).then(function (x) { if (x !== rec[df]) problems.push(tf + " does not match " + df); }));
            })(spec[i], spec[i + 1]);
            (VK.BUNDLE_FILES[rec.schema] || []).forEach(function (b) {
              if (files[b[2]]) jobs.push(shaText(files[b[2]]).then(function (x) { if (x !== rec[b[1]]) problems.push(b[2] + " in the bundle does not match the signed record's " + b[1]); }));
            });
            if (files["acceptance_test.py"] && rec.reference_test_sha256) jobs.push(shaText(files["acceptance_test.py"]).then(function (x) {
              if (x !== rec.reference_test_sha256) problems.push("acceptance_test.py is not the test the record says was run");
              else say("MATCH   acceptance_test.py is the exact test the signed record says was run", "plx-ok");
            }));
            return Promise.all(jobs);
          }).then(function () {
            var std = rec.standard || "legacy/pre-v2";
            var label = (problems.length ? "INVALID " : "VALID   ") + nm + "  verdict=" + rec.verdict + (std !== VK.CURRENT_STANDARD ? "  standard=" + std + " (legacy; not proof under the current standard)" : "  standard=" + std);
            say(label, problems.length ? "plx-bad" : "plx-ok");
            problems.forEach(function (p) { say("   - " + p, "plx-bad"); });
            if (problems.length) ok = false;
            recs.push(rec); prev = rec;
          });
        });
      });
      return chain.then(function () {
        if (!files["head.json"]) { ok = false; say("INVALID bundle: no head.json, so removed or reordered records cannot be ruled out", "plx-bad"); return; }
        var head, problems = [];
        try { head = lib.parse(dec.decode(files["head.json"])); } catch (e) { ok = false; say("INVALID head.json (unreadable)", "plx-bad"); return; }
        if (head.schema !== VK.BUNDLE_HEAD_KIND) problems.push("head.json has the wrong schema");
        var hb = Object.create(null); Object.keys(head).forEach(function (k) { if (k !== "head_hash" && k !== "signature_b64") hb[k] = head[k]; });
        return lib.sha256(enc.encode(lib.canon(hb))).then(function (h) {
          if (h !== head.head_hash) problems.push("head.json content does not match its head_hash");
          return E.verify(pinned, lib.b64d(head.signature_b64 || ""), enc.encode(String(head.head_hash || "")));
        }).then(function (sig) {
          if (!sig) problems.push("head.json signature does not verify against the pinned key");
          var listed = head.record_hashes || [], present = recs.map(function (r) { return r.record_hash; });
          if (!head.count || Number(head.count.raw) !== listed.length) problems.push("head.json count does not match its own record list");
          if (JSON.stringify(listed) !== JSON.stringify(present)) problems.push("the records in this ZIP are not exactly, and in order, the ones the signed head lists");
          if (recs.length && head.first_prev_record_hash !== recs[0].prev_record_hash) problems.push("the first record does not start where the signed head says the chain starts");
          var seqs = recs.map(function (r) { return r.sequence && r.sequence.raw !== undefined ? Number(r.sequence.raw) : null; });
          if (seqs.every(function (s) { return s !== null; }) && seqs.some(function (s, i) { return s !== seqs[0] + i; })) problems.push("record sequence numbers are not contiguous");
          say((problems.length ? "INVALID " : "VALID   ") + "head.json  records=" + recs.length + "  issued_at=" + head.issued_at, problems.length ? "plx-bad" : "plx-ok");
          problems.forEach(function (p) { say("   - " + p, "plx-bad"); });
          if (problems.length) ok = false;
          if (files["quorum-receipt.json"]) {
            try {
              var q = JSON.parse(dec.decode(files["quorum-receipt.json"]));
              var named = recs.some(function (r) { return r.record_hash === q.digest; });
              say((named ? "NOTE    " : "INVALID ") + "quorum-receipt.json names " + (named ? "this record's hash" : "a hash that is not in this bundle") +
                "; its 3-of-4 replica signatures are checked by verify_qaas_receipt.py (in the ZIP), not on this page", named ? "" : "plx-bad");
              if (!named) ok = false;
            } catch (e) { ok = false; say("INVALID quorum-receipt.json (unreadable)", "plx-bad"); }
          }
        });
      });
    }).then(function () {
      say("RESULT: " + (ok ? "ALL RECORDS VALID" : "TAMPERED OR INVALID"), ok ? "plx-ok plx-h" : "plx-bad plx-h");
      return { ok: ok, lines: lines };
    });
  }

  function runZip(buf, label) {
    var out = $("plx-zip-out");
    while (out.firstChild) out.removeChild(out.firstChild);
    out.appendChild(el("p", "pls-small", "Opening " + label + "…"));
    return readZip(buf).then(function (files) {
      return verifyBundle(files, $("plx-zip-key").value.trim(), out).then(function (r) {
        while (out.firstChild) out.removeChild(out.firstChild);
        out.appendChild(el("p", "pls-verdict " + (r.ok ? "pls-ok" : "pls-bad"), (r.ok ? "✅ ALL RECORDS VALID: " : "❌ TAMPERED OR INVALID: ") + label));
        var box = el("div", "plx-log");
        r.lines.forEach(function (l) { box.appendChild(el("div", l[1] || "", l[0])); });
        out.appendChild(box);
        log("zip: " + label + " → " + (r.ok ? "ALL RECORDS VALID" : "TAMPERED OR INVALID"), r.ok ? "plx-ok" : "plx-bad");
        return r.ok;
      });
    }).catch(function (e) {
      while (out.firstChild) out.removeChild(out.firstChild);
      out.appendChild(el("p", "pls-verdict pls-bad", "Could not check " + label + ": " + e.message));
      return false;
    });
  }
  function sampleZip(tamper) {
    return fetch(SAMPLE_ZIP, { credentials: "omit" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); })
      .then(function (buf) {
        if (!tamper) return runZip(buf, "our sample bundle (a run on our live demo)");
        return readZip(buf).then(function (files) {
          // flip the signed verdict inside record.json, exactly what a dishonest vendor would want to do
          var txt = dec.decode(files["record.json"]), k = '"verdict": "VERIFIED_FIX"', at = txt.lastIndexOf(k);   // the top-level verdict is the last one in sorted JSON
          if (at >= 0) txt = txt.slice(0, at) + '"verdict": "NOT_VERIFIED"' + txt.slice(at + k.length);
          files["record.json"] = enc.encode(txt);
          var out = $("plx-zip-out");
          return verifyBundle(files, $("plx-zip-key").value.trim(), out).then(function (r) {
            while (out.firstChild) out.removeChild(out.firstChild);
            out.appendChild(el("p", "pls-verdict " + (r.ok ? "pls-ok" : "pls-bad"), (r.ok ? "✅ ALL RECORDS VALID: " : "❌ TAMPERED OR INVALID: ") + "the sample bundle with ONE word changed (verdict flipped)"));
            var box = el("div", "plx-log"); r.lines.forEach(function (l) { box.appendChild(el("div", l[1] || "", l[0])); }); out.appendChild(box);
            return !r.ok;
          });
        });
      }).catch(function (e) { $("plx-zip-out").textContent = "Could not fetch the sample bundle (" + e.message + ")."; return false; });
  }

  /* ---------- 4. run everything ---------- */
  function clickAndWait(id, ms) { var b = $(id); if (b && !b.disabled) b.click(); return sleep(ms); }
  function runAll() {
    var btn = $("plx-all");
    btn.disabled = true;
    var box = $("plx-log"); while (box.firstChild) box.removeChild(box.firstChild);
    $("plx-logbox").hidden = false;
    var t0 = Date.now();
    log("PROOFLOOP self-audit, running in YOUR browser. Nothing here asks you to trust us.", "plx-h");
    log("step 1/4 · re-verify every record we have ever signed", "plx-h");
    return auditLedger().then(function (a) {
      log("step 2/4 · ask Sigstore Rekor, a public log we do not run", "plx-h");
      return askRekor().then(function (b) { return [a, b]; });
    }).then(function (res) {
      log("step 3/4 · try to forge a signed proof, three ways", "plx-h");
      $("pls-lab").scrollIntoView({ behavior: "smooth" });
      return clickAndWait("pls-reset", 900).then(function () {
        log("  attack 1: slip a backdoor into the 'fixed' code");
        return clickAndWait("pls-a1", 1300);
      }).then(function () {
        log("  → " + $("pls-c1").textContent.replace(/\s+/g, " ").trim(), "plx-bad");
        log("  attack 2: …and recompute the hash so it matches");
        return clickAndWait("pls-a2", 1300);
      }).then(function () {
        log("  → " + $("pls-c2").textContent.replace(/\s+/g, " ").trim(), "plx-bad");
        log("  attack 3: …and re-sign everything with a brand-new key");
        return clickAndWait("pls-a3", 1800);
      }).then(function () {
        log("  → " + $("pls-c3").textContent.replace(/\s+/g, " ").trim(), "plx-bad");
        var caught = /TAMPERED/.test($("pls-verdict").textContent);
        log(caught ? "✅ all three forgeries caught" : "❌ a forgery was not caught", caught ? "plx-ok" : "plx-bad");
        return clickAndWait("pls-reset", 600).then(function () { return res.concat([caught]); });
      });
    }).then(function (res) {
      log("step 4/4 · scan code that lies", "plx-h");
      $("plx-scan-preset").value = "lies"; setPreset();
      return scan().then(function () { return res; });
    }).then(function (res) {
      var secs = ((Date.now() - t0) / 1000).toFixed(1);
      var all = res.every(Boolean);
      log((all ? "✅ DONE in " : "❌ DONE (with failures) in ") + secs + " s. Every check above ran in your browser against public files, our live routes and Sigstore. Don't trust CAIN-42. Verify CAIN-42.", all ? "plx-ok plx-h" : "plx-bad plx-h");
      $("plx-logbox").scrollIntoView({ behavior: "smooth", block: "end" });
    }).catch(function (e) { log("stopped: " + e.message, "plx-bad"); })
      .then(function () { btn.disabled = false; });
  }

  function setPreset() {
    var s = SAMPLES[$("plx-scan-preset").value];
    if (s) { $("plx-scan-name").value = s[0]; $("plx-scan-code").value = s[1]; }
  }

  var CSS = "#pl-space .plx-hero{border:1px solid #1e8f5c;background:linear-gradient(135deg,#0b1a14,#0b1020);border-radius:16px;padding:22px;margin:0 0 18px}" +
    "#pl-space .plx-hero h1{font-size:clamp(1.9rem,5vw,3rem);line-height:1.06;margin:0 0 12px;color:#fff}" +
    "#pl-space .plx-go{font-size:1.1rem;padding:14px 20px}" +
    "#pl-space .plx-will{margin:10px 0 14px 1.2em;padding:0;color:#d9e4ff}" +
    "#pl-space .plx-log{background:#02040a;border:1px solid #1f2b4d;border-radius:10px;padding:12px;max-height:340px;overflow:auto;font:12.5px/1.5 ui-monospace,Menlo,monospace;color:#c6cfe2;white-space:pre-wrap;word-break:break-word}" +
    "#pl-space .plx-ok{color:#5fe0a0}#pl-space .plx-bad{color:#ff8f9d}#pl-space .plx-h{color:#fff;font-weight:700;margin-top:6px}" +
    "#pl-space .plx-table{overflow-x:auto}#pl-space .plx-table table{border-collapse:collapse;width:100%;min-width:720px;font-size:.84rem}" +
    "#pl-space .plx-table th,#pl-space .plx-table td{border:1px solid #1f2b4d;padding:6px 8px;text-align:left}" +
    "#pl-space .plx-table thead th{background:#0f1526;color:#9fb0d4}" +
    "#pl-space textarea.plx-code{width:100%;min-height:220px;background:#05070d;color:#e7ecf6;border:1px solid #2c3a63;border-radius:8px;padding:8px;font:12.5px/1.45 ui-monospace,Menlo,monospace}" +
    "#pl-space select,#pl-space input.plx-in{background:#05070d;color:#e7ecf6;border:1px solid #2c3a63;border-radius:8px;padding:7px}" +
    "#pl-space .plx-drop{border:2px dashed #2c3a63;border-radius:10px;padding:14px;text-align:center;color:#9fb0d4;margin:0 0 10px}#pl-space .plx-drop.on{border-color:#5fe0a0;color:#5fe0a0}" +
    "#pl-space .plx-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 8px}";

  PAGES.proofloop = function () {
    var view = document.getElementById("view");
    if (!$("plx-css")) { var st = el("style"); st.id = "plx-css"; st.textContent = CSS; document.head.appendChild(st); }
    var B = window.PLS_BLOCKS || { sell: "", compete: "" };
    var wrap = el("div"); wrap.id = "pl-space";
    wrap.innerHTML =
      '<div class="plx-hero">' +
      '<p class="pls-kick">PROOFLOOP · FALSEWORK FINDS · KEYSTONE FIXES AND PROVES · CAIN-42 NOTARIZES</p>' +
      '<h1>Any AI can write the fix. We prove it, and your browser checks our work.</h1>' +
      '<p>Press one button. In a few seconds, your own browser will:</p>' +
      '<ol class="plx-will"><li>re-verify <b>every record we have ever signed</b>: each SHA-256 hash, each Ed25519 signature, each chain link;</li>' +
      '<li>ask <b>Sigstore Rekor</b>, a public log we do not run, whether we rewrote history, Merkle proof included;</li>' +
      '<li>try to <b>forge one of our proofs three ways</b>, and show which check catches each attempt;</li>' +
      '<li><b>scan code that lies</b> with FALSEWORK, live.</li></ol><p class="pls-small">Auditor with a delivered evidence ZIP? <a href="#plx-zip" id="plx-to-zip">Verify it below</a>, in your browser, no Python.</p>' +
      '<div class="plx-row"><button type="button" class="pls-btn pls-main plx-go" id="plx-all">▶ Run everything</button>' +
      '<a class="pls-btn" href="' + PILOT + '" target="_blank" rel="noopener">$500 pilot: we fix and prove it</a>' +
      '<a class="pls-btn" href="#pls-prove" id="plx-to-149">$149: prove your AI\'s fix</a>' +
      '<a class="pls-btn" href="https://cainstudio.online/proofloop-bounty.html" target="_blank" rel="noopener">💰 $1,000 if you forge one</a></div>' +
      '<div id="plx-logbox" hidden><div class="plx-log" id="plx-log" aria-live="polite"></div></div>' +
      '</div>' +
      '<div class="pls-box" id="plx-ledger"><p class="pls-kick">YOUR BROWSER AUDITS OUR WHOLE LEDGER</p>' +
      '<h2>Every record we have ever signed, re-checked by you</h2>' +
      '<p>Each record is fetched from cainstudio.online and re-checked here: its canonical JSON is hashed with SHA-256, its Ed25519 signature is checked against our pinned key (fingerprint SHA256:2232b4ad…aae90d), and its link to the record before it is compared. Failures and legacy records are listed, not hidden.</p>' +
      '<div class="plx-row"><button type="button" class="pls-btn" id="plx-ledger-go">Audit the ledger</button></div>' +
      '<p class="pls-verdict" id="plx-ledger-sum">Not run yet.</p>' +
      '<div class="plx-table"><table><thead><tr><th>#</th><th>Record</th><th>Verdict</th><th>Standard</th><th>Your browser\'s check</th><th></th></tr></thead><tbody id="plx-ledger-rows"></tbody></table></div></div>' +
      '<div class="pls-box" id="plx-rekor"><p class="pls-kick">ASK SIGSTORE, NOT US</p>' +
      '<h2>Did we rewrite history? Ask a public log we can\'t edit.</h2>' +
      '<p>Your browser calls rekor.sigstore.dev directly, checks the Merkle inclusion proof up to the log root, and confirms that what Sigstore logged is our ledger head, signed by our published key.</p>' +
      '<div class="plx-row"><button type="button" class="pls-btn" id="plx-rekor-go">Ask Sigstore now</button>' +
      '<a href="https://search.sigstore.dev/?logIndex=3742368068" target="_blank" rel="noopener">or open it on Sigstore\'s own site ↗</a></div>' +
      '<p class="pls-verdict" id="plx-rekor-sum">Not run yet.</p><ul class="pls-checks" id="plx-rekor-rows"></ul></div>' +
      '<div class="pls-box" id="plx-zip"><p class="pls-kick">FOR AUDITORS · NO PYTHON · NOTHING UPLOADED</p>' +
      '<h2>Drop a PROOFLOOP evidence ZIP. Your browser verifies it.</h2>' +
      '<p>Received a bundle from us, or from a vendor who used us? Drop the ZIP here. It is opened and checked inside this page with the same rules as the bundle\'s own <code>verify_keystone.py</code>: every record\'s SHA-256 and Ed25519 signature against the key <b>you</b> pin, the chain, the signed head (nothing removed, added or reordered), the artifact digests, and that <code>acceptance_test.py</code> is the exact test that was run. The file never leaves your machine.</p>' +
      '<div class="plx-row"><label class="pls-btn pls-main">📦 Choose an evidence ZIP<input type="file" id="plx-zip-file" accept=".zip,application/zip" hidden></label>' +
      '<button type="button" class="pls-btn" id="plx-zip-sample">Try our sample bundle</button>' +
      '<button type="button" class="pls-btn pls-red" id="plx-zip-tamper">Try it with one word changed</button></div>' +
      '<div class="plx-row"><label class="pls-small" for="plx-zip-key">Pinned key (base64): get it from a source you trust; the default is our published key, SHA256:2232b4ad…aae90d</label>' +
      '<input class="plx-in" id="plx-zip-key" value="' + PINNED_KEY + '" size="48" spellcheck="false"></div>' +
      '<div id="plx-zip-drop" class="plx-drop">or drop the ZIP anywhere in this box</div>' +
      '<div id="plx-zip-out" aria-live="polite"></div>' +
      '<p class="pls-small">Not checked on this page: the 3-of-4 quorum signatures inside <code>quorum-receipt.json</code>. Run <code>verify_qaas_receipt.py</code> from the ZIP for that (its VERIFY.md has the exact command).</p></div>' +
      '<div class="pls-box" id="plx-scan"><p class="pls-kick">FALSEWORK · LIVE · FREE · NO SIGNUP</p>' +
      '<h2>Scan code that lies</h2>' +
      '<p>Rules, not an AI model: the same code gets the same answer every time. Nothing is executed. Your code is sent to cainstudio.online to be scanned, so never paste real secrets. Rules over-call on real code, so treat a finding as "look here".</p>' +
      '<div class="plx-row"><select id="plx-scan-preset" aria-label="Sample"><option value="lies">Six classic lies</option><option value="mcp">An MCP server with three lying tools</option><option value="clean">Honest code (should be clean)</option><option value="own">Your own code</option></select>' +
      '<input class="plx-in" id="plx-scan-name" aria-label="File name" value="six_lies.py">' +
      '<label class="pls-mini">📂 Load a .py file<input type="file" id="plx-scan-file" accept=".py,text/plain" hidden></label>' +
      '<button type="button" class="pls-btn pls-main" id="plx-scan-go">Scan it</button></div>' +
      '<textarea class="plx-code" id="plx-scan-code" spellcheck="false" aria-label="Python code"></textarea>' +
      '<div id="plx-scan-out" aria-live="polite"></div></div>' +
      B.sell + B.compete;
    view.appendChild(wrap);
    window.PLS_BASE = SITE;
    if (window.PLS_RUN) window.PLS_RUN();
    setPreset();
    $("plx-scan-preset").onchange = function () { if (this.value === "own") { $("plx-scan-code").value = ""; $("plx-scan-name").value = "your_code.py"; } else setPreset(); };
    $("plx-scan-file").onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      if (f.size > 20000) { $("plx-scan-out").textContent = "That file is " + f.size + " bytes; the free scan takes up to 20,000."; return; }
      f.text().then(function (t) { $("plx-scan-code").value = t; $("plx-scan-name").value = f.name; $("plx-scan-preset").value = "own"; });
    };
    $("plx-scan-go").onclick = scan;
    $("plx-ledger-go").onclick = function () { $("plx-logbox").hidden = false; auditLedger(); };
    $("plx-rekor-go").onclick = function () { $("plx-logbox").hidden = false; askRekor(); };
    $("plx-all").onclick = runAll;
    $("plx-zip-sample").onclick = function () { sampleZip(false); };
    $("plx-zip-tamper").onclick = function () { sampleZip(true); };
    $("plx-zip-file").onchange = function () { var f = this.files && this.files[0]; if (f) f.arrayBuffer().then(function (b) { runZip(b, f.name); }); };
    var dz = $("plx-zip");
    dz.addEventListener("dragover", function (e) { e.preventDefault(); $("plx-zip-drop").classList.add("on"); });
    dz.addEventListener("dragleave", function () { $("plx-zip-drop").classList.remove("on"); });
    dz.addEventListener("drop", function (e) { e.preventDefault(); $("plx-zip-drop").classList.remove("on"); var f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) f.arrayBuffer().then(function (b) { runZip(b, f.name); }); });
    $("plx-to-zip").onclick = function (e) { e.preventDefault(); $("plx-zip").scrollIntoView({ behavior: "smooth" }); };
    $("plx-to-149").onclick = function (e) { e.preventDefault(); var t = $("pls-prove"); if (t) t.scrollIntoView({ behavior: "smooth" }); };
  };
})();
