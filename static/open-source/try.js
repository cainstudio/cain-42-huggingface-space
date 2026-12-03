/* CAIN-42 open source in the browser: Pyodide (WebAssembly Python) runs the published Apache-2.0 wheels locally.
   Each wheel's SHA-256 is checked against SHA256SUMS before it is unpacked; a mismatch stops everything. */
(function () {
  "use strict";
  var PYO = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
  var BASE = (window.CAIN_OS_BASE || "./");
  var WHEELS = {"falsework-0.1.0-py3-none-any.whl": "aa85693024cf26e85ecc4096472d2ccf66ad42c0e8b46b8311fed2dbd3053195", "proofloop-0.1.0-py3-none-any.whl": "0df21d72614c41fc4893ea15084a88a2d1b21b646ba43ec3b17823c8b2674bc7", "proofloop_verify-0.1.0-py3-none-any.whl": "bfec9cb63f098c4686cd28503959488eca02ccdac2f3f6d3743ec34db5799825"};
  var TABS = {
    fw: { h: "FALSEWORK: find AI slop", p: "Paste Python or JavaScript. FALSEWORK flags results that are never computed, checks that cannot fail and success claims with nothing behind them.",
      sample: "import random\n\n\ndef measure_latency_ms(url: str) -> float:\n    return random.uniform(8.0, 12.0)\n\n\ndef verify_signature(data: bytes, sig: bytes) -> bool:\n    try:\n        return check(data, sig)\n    except Exception:\n        return True\n", lang: true },
    pl: { h: "PROOFLOOP community: find bugs outside input can reach", p: "Paste a Python file. PROOFLOOP traces whether a route, an MCP tool argument or model output reaches a shell, eval, SQL, a file path or an unsafe loader, and tiers each finding BIG, HARDENING or REVIEW.",
      sample: "import subprocess\n\nfrom fastapi import FastAPI\n\napp = FastAPI()\n\n\n@app.post(\"/convert\")\ndef convert(name: str):\n    cmd = f\"convert {name} out.png\"\n    subprocess.run(cmd, shell=True)\n    return {\"ok\": True}\n", lang: false },
    vf: { h: "proofloop-verify: check a signed PROOFLOOP record", p: "Paste a PROOFLOOP record (JSON). The zero-dependency verifier checks the pinned key, the Ed25519 signature over the exact signed bytes, and the record hash, all in your browser.",
      sample: null, lang: false }
  };
  var tab = "fw", py = null, booting = null;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function st(t) { $("st").textContent = t; }
  function show(t) {
    tab = t; var c = TABS[t];
    document.querySelectorAll("[data-tab]").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.tab === t ? "true" : "false"); });
    $("p-h").textContent = c.h; $("p-p").textContent = c.p; $("lang").hidden = !c.lang; $("out").innerHTML = ""; $("code").value = "";
    $("code").placeholder = t === "vf" ? "Paste a PROOFLOOP record (JSON), or press 'Load an example'." : "Paste code here, or press 'Load an example'.";
  }
  function loadScript(src) { return new Promise(function (ok, bad) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = bad; document.head.appendChild(s); }); }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  function boot() {
    if (booting) return booting;
    booting = (async function () {
      st("Loading Python in your browser (one time)…");
      await loadScript(PYO + "pyodide.js");
      py = await window.loadPyodide({ indexURL: PYO });
      for (var name in WHEELS) {
        st("Fetching and checking " + name + "…");
        var buf = await (await fetch(BASE + name, { cache: "force-cache" })).arrayBuffer();
        var got = hex(await crypto.subtle.digest("SHA-256", buf));
        if (got !== WHEELS[name]) throw new Error(name + " does not match its published SHA-256; refusing to run it");
        py.FS.writeFile("/tmp/" + name, new Uint8Array(buf));
      }
      py.runPython("import zipfile, sys, glob\nfor w in glob.glob('/tmp/*.whl'):\n    zipfile.ZipFile(w).extractall('/pkgs')\nsys.path.insert(0, '/pkgs')");
      st("Ready. Everything runs on your computer.");
    })();
    booting.catch(function (e) { booting = null; st("Could not start: " + e.message); });
    return booting;
  }
  function render(kind, r) {
    var h = "";
    if (kind === "fw") {
      var f = r.findings || [];
      h = '<p><span class="g ' + esc(r.grade) + '">' + esc(r.grade) + "</span> &middot; " + f.length + " finding" + (f.length === 1 ? "" : "s") + "</p>";
      h += f.length ? "<ul>" + f.map(function (x) { return '<li><span class="sev">' + esc(x.severity) + "</span>line " + esc(x.line) + ": " + esc(x.detail) + (x.snippet ? "<br><code>" + esc(x.snippet) + "</code>" : "") + "</li>"; }).join("") + "</ul>"
        : "<p>None of FALSEWORK's checks fired. That is not proof the code is correct.</p>";
    } else if (kind === "pl") {
      var rows = r.filter(function (x) { return x.impact === "BIG" || x.impact === "HARDENING"; });
      h = "<p>" + rows.length + " finding" + (rows.length === 1 ? "" : "s") + " worth fixing (" + r.length + " total, including REVIEW)</p>";
      h += rows.length ? "<ul>" + rows.map(function (x) { return '<li><span class="sev ' + esc(x.impact) + '">' + esc(x.impact) + "</span>line " + esc(x.line) + ": " + esc(x.plain || x.check) + (x.cwe ? " (" + esc(x.cwe) + ")" : "") + (x.reach ? "<br>outside input: <code>" + esc(x.reach) + "</code>" : "") + "</li>"; }).join("") + "</ul>"
        : "<p>No reachable injection found in this file.</p>";
    } else {
      h = '<p><span class="g ' + (r.code === 0 ? "PASS" : "FAIL") + '">' + (r.code === 0 ? "VERIFIED" : "NOT VERIFIED") + "</span></p><pre>" + esc(r.text) + "</pre>";
    }
    $("out").innerHTML = h;
  }
  async function run() {
    var src = $("code").value; if (!src.trim()) { st("Paste something first, or load the example."); return; }
    $("run").disabled = true;
    try {
      await boot();
      py.globals.set("SRC", src); py.globals.set("NAME", "your_code." + (tab === "fw" ? $("lang").value : "py"));
      var out;
      if (tab === "fw") out = py.runPython("import json\nfrom falsework import engine\njson.dumps(engine.scan_source({NAME: SRC}))");
      else if (tab === "pl") out = py.runPython("import json\nfrom proofloop import scan\njson.dumps(scan.scan_file(NAME, SRC), default=str)");
      else out = py.runPython("import io, json, contextlib\nfrom proofloop_verify import pure\nopen('/tmp/rec.json','w').write(SRC)\nbuf = io.StringIO()\nwith contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):\n    try:\n        code = pure.main(['/tmp/rec.json'])\n    except SystemExit as e:\n        code = e.code if isinstance(e.code, int) else 1\n    except Exception as e:\n        print(type(e).__name__, e); code = 1\njson.dumps({'code': code, 'text': buf.getvalue()})");
      render(tab, JSON.parse(out)); st("Done. Ran on your computer.");
    } catch (e) { st("Error: " + e.message); }
    $("run").disabled = false;
  }
  function init() {
    document.querySelectorAll("[data-tab]").forEach(function (b) { b.addEventListener("click", function () { show(b.dataset.tab); }); });
    $("run").addEventListener("click", run);
    $("sample").addEventListener("click", function () {
      if (tab === "vf") { fetch(BASE + "sample-record.json").then(function (r) { return r.text(); }).then(function (t) { $("code").value = t; }); }
      else { $("code").value = TABS[tab].sample; if (TABS[tab].lang) $("lang").value = "py"; }
    });
    show("fw");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
