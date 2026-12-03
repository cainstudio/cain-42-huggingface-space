/* "Verify a CAIN record" page for the CAIN-42 Hugging Face Space (#/verify). Loaded before app.js; registers its
   page in window.CAIN42_PAGES. Uses verify-record.js (same file as cainstudio.online/verify-record.js): the record is
   checked in the visitor's browser with Web Crypto Ed25519 and never uploaded. Values are inserted with textContent. */
(function () {
  "use strict";
  var PAGES = window.CAIN42_PAGES = window.CAIN42_PAGES || {};
  var FP = "SHA256:2232b4add9b35d4016e5be270df4ed56e0dc9b39a0530ac69891073253aae90d";
  var SAMPLE = "https://cainstudio.online/evidence/proofloop-precision/fresh-js-2.json";
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  PAGES.verify = function () {
    var view = document.getElementById("view");
    view.appendChild(el("h1", "", "Verify a CAIN record"));
    view.appendChild(el("p", "", "Paste any CAIN signed record (agent-jail receipt, RewardGuard certificate, eval " +
      "record, precision ledger). Your browser recomputes the hash and checks the Ed25519 signature. Nothing is uploaded."));
    var ta = el("textarea"); ta.id = "vr-rec"; ta.rows = 12; ta.style.width = "100%"; ta.setAttribute("aria-label", "Record JSON");
    var pin = el("input"); pin.id = "vr-pin"; pin.style.width = "100%"; pin.placeholder = FP; pin.setAttribute("aria-label", "Pinned key");
    var load = el("button", "", "Load the published precision record");
    var go = el("button", "cta", "Verify");
    var out = el("div"); out.setAttribute("aria-live", "polite");
    load.onclick = function () {
      fetch(SAMPLE, { credentials: "omit" }).then(function (r) { return r.text(); })
        .then(function (t) { ta.value = t; pin.value = FP; }).catch(function () { out.textContent = "Could not load the sample."; });
    };
    go.onclick = function () {
      out.textContent = "Checking…";
      window.CainVerify.verifyRecord(ta.value, pin.value).then(function (r) {
        out.textContent = "";
        out.appendChild(el("h3", "", r.ok ? "Verified" : "Not verified"));
        r.checks.forEach(function (c) { out.appendChild(el("div", "", (c.ok ? "PASS " : "FAIL ") + c.name + "  " + c.detail)); });
        if (r.schema) out.appendChild(el("small", "", [r.schema, r.verdict, r.key_fingerprint].filter(Boolean).join(" · ")));
      });
    };
    [ta, pin, load, go, out].forEach(function (n) { view.appendChild(n); });
  };
})();
