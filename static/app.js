/* CAIN-42 Space: the pages around the live tools. Every list and number on these pages is read from CAIN-42's
   public production routes on https://cainstudio.online when you open the page; nothing here is typed in by hand
   except the architecture text. Routes are hash based: #/products, #/product/<id>, #/find/<name>, ... ; a plain hash
   such as #monitor or #openclaw opens that live tool (space.js). */
(function () {
  "use strict";
  var API = "https://cainstudio.online";
  var UTM = "utm_source=huggingface&utm_medium=space&utm_campaign=cain42-space";
  var view = document.getElementById("view"), toolsView = document.getElementById("view-tools");

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function ext(p) { if (/^https?:/.test(p)) return p + (p.indexOf("?") < 0 ? "?" : "&") + UTM;
    var h = ""; var i = p.indexOf("#"); if (i >= 0) { h = p.slice(i); p = p.slice(0, i); }
    return API + p + (p.indexOf("?") < 0 ? "?" : "&") + UTM + h; }
  function a(href, text, cls) { var e = el("a", cls, text); e.href = href; if (/^https?:/.test(href)) { e.target = "_blank"; e.rel = "noopener"; } return e; }
  function x(path, text, cls) { return a(ext(path), text, cls); }
  function h1(t, k) { var f = document.createDocumentFragment(); if (k) f.appendChild(el("p", "k", k)); f.appendChild(el("h1", null, t)); return f; }
  function crumb(parts) {
    var c = el("p", "crumb"); c.appendChild(a("#/", "Home"));
    parts.forEach(function (p) { c.appendChild(document.createTextNode(" / ")); c.appendChild(p[1] ? a(p[1], p[0]) : document.createTextNode(p[0])); });
    return c;
  }
  function kv(box, rows) { rows.forEach(function (r) { var d = el("div", "kv " + (r[2] || "")); add(d, el("span", null, r[0]), el("b", null, r[1] == null ? "—" : String(r[1]))); box.appendChild(d); }); return box; }
  function code(text) {
    var w = el("div"), b = el("button", "copy", "Copy"), p = el("pre", "code", text); b.type = "button";
    b.onclick = function () { cainCopy(text).then(function (ok) { b.textContent = ok ? "Copied ✓" : "Selected ↓"; setTimeout(function () { b.textContent = "Copy"; }, 1800); }); };
    return add(w, b, p);
  }
  function skel(n) { var g = el("div", "cards"); for (var i = 0; i < (n || 6); i++) g.appendChild(el("div", "skel")); return g; }
  function norm(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function clip(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function plain(s) { return String(s || "").replace(/=+/g, " ").replace(/\s+/g, " ").trim(); }

  // ---------- data (fetched once per visit, live from production) ----------
  var cache = {};
  function J(path) {
    if (!cache[path]) cache[path] = fetch(API + path, { credentials: "omit" }).then(function (r) { if (!r.ok) throw r.status; return r.json(); });
    cache[path].catch(function () { delete cache[path]; });
    return cache[path];
  }
  function timed(method, path, body) {
    var t0 = performance.now();
    return fetch(API + path, { method: method, credentials: "omit", cache: "no-store", headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { return { status: r.status, body: d, ms: performance.now() - t0 }; }); })
      .catch(function () { return { status: 0, body: null, ms: performance.now() - t0 }; });
  }
  var products = function () { return J("/cain-products.json").then(function (d) { return d; }); };
  var top100 = function () { return J("/top100-products.json"); };
  var catalog = function () { return J("/catalog"); };
  var atlas = function () { return J("/invention-atlas.json"); };
  var library = function () { return J("/cain-library-index.json"); };
  function offline(box, what) {
    box.textContent = "";
    var d = el("div", "empty"); d.appendChild(document.createTextNode("Could not load " + what + " from cainstudio.online just now. "));
    var r = el("button", "chip", "Try again"); r.type = "button"; r.onclick = route; d.appendChild(r); box.appendChild(d);
  }

  // ---------- which live tool in this Space demonstrates a product ----------
  var TOOLMAP = [
    [/openclaw|clawguard|clawhub/, "openclaw"], [/swarm keystone|collusion/, "swarm"], [/vibeguard|vibe/, "vibeguard"],
    [/memguard/, "memguard"], [/surfguard|browser agent/, "surfguard"], [/actuary|underwrit|insurance|risk score/, "actuary"],
    [/falsework|cainwitness|fabricat/, "falsework"], [/keystone/, "keystone"], [/mcp tool|tool poison|mcp guard|mcpgate|mcp security|mcp/, "mcp"],
    [/payment|mandate|commerce|cainpay/, "payment"], [/supply chain|package|sbom|dependency/, "supply"], [/trifecta/, "trifecta"],
    [/a2a|agent to agent|agent card/, "a2a"], [/drone|vehicle|robot|physical|airspace|fleet|autonomy/, "physical"],
    [/memory|vector|recall/, "drills"], [/quorum|notar|qaas/, "notarize"], [/pbft|consensus|byzantine|cluster|validator|replica/, "cluster"],
    [/approval|agent key|govern|sandbox|decision|enforce|policy|authoriz|trust/, "decide"], [/self check|42 s|checks itself/, "selfcheck"],
    [/service|api gateway|catalog/, "services"]
  ];
  var TOOLNAME = { openclaw: "🦞 OpenClaw KEYSTONE", swarm: "🕸️ SWARM KEYSTONE", vibeguard: "🧪 VIBEGUARD KEYSTONE", memguard: "🧠 MEMGUARD KEYSTONE",
    surfguard: "🧭 SURFGUARD KEYSTONE", actuary: "📊 ACTUARY KEYSTONE", falsework: "🔍 FALSEWORK", keystone: "✅ KEYSTONE signed fixes", mcp: "🧰 MCP tool guard",
    payment: "💳 Payment mandate guard", supply: "📦 Supply-chain guard", trifecta: "🔺 Lethal-trifecta guard", a2a: "🤝 Agent-to-agent trust guard",
    physical: "🤖 Physical AI guards", drills: "🧠 Memory firewall & swarm drills", notarize: "🧾 Quorum-QaaS co-sign", cluster: "🌐 Live PBFT cluster",
    decide: "⚖️ Agent decision pipeline", key: "🔑 Your API key", govern: "🤖 Govern your agent", selfcheck: "⏱️ Checks itself every 42 s", services: "🧩 All 105 services", monitor: "📡 Live ecosystem monitor" };
  function toolFor(text) { var t = norm(text); for (var i = 0; i < TOOLMAP.length; i++) if (TOOLMAP[i][0].test(t)) return TOOLMAP[i][1]; return "monitor"; }
  function tryBtn(text, label) { var id = toolFor(text); return a("#" + id, "▶ " + (label || "Run it live here") + ": " + TOOLNAME[id], "cta p"); }

  // ---------- the KEYSTONE family: each one's live engine, run from this page ----------
  var KS = [
    { id: "keystone", name: "KEYSTONE", what: "Code that fakes a result: FALSEWORK finds it, Claude fixes it, an independent sandboxed test proves the fix, the record is Ed25519-signed.", base: "/keystone", run: "/keystone/scan", tool: "keystone" },
    { id: "mcpgate", name: "MCPGate KEYSTONE", what: "MCP servers and tools: the MCP security scanner finds poisoned descriptions, over-broad schemas and hidden instructions; hardenings are proved and signed.", base: "/mcpgate-keystone", run: "/mcpgate-keystone/scan", tool: "mcp" },
    { id: "vericoding", name: "VeriCoding KEYSTONE", what: "A Z3 SMT proof that the fixed code meets its contract: UNSAT is the proof, anything else is not.", base: "/vericoding-keystone", run: "/vericoding-keystone/check" },
    { id: "codeguard", name: "CODEGUARD KEYSTONE", what: "AI coding agents: every shell command and file write an agent wants to run is checked before it runs, with a signed receipt.", base: "/codeguard-keystone", run: "/codeguard-keystone/scan" },
    { id: "keystone-ci", name: "KEYSTONE CI", what: "A pull-request gate: the diff is scanned, and the result is a signed attestation your CI can check.", base: "/keystone-ci", run: "/keystone-ci/scan" },
    { id: "approval", name: "APPROVAL KEYSTONE", what: "Human approval bound to one exact action: an m-of-n quorum of named approvers, signed, and useless for any other action.", base: "/approval-keystone", run: "/approval-keystone/request", list: "scenarios", body: function (s) { return { scenario_id: s.id }; } },
    { id: "broker", name: "BROKER KEYSTONE", what: "CAIN Action Credentials: short-lived signed tokens for one method, one path and one body, which can only be narrowed, never widened.", base: "/broker-keystone", list: "scenarios" },
    { id: "openclaw", name: "🦞 OpenClaw KEYSTONE (ClawGuard)", what: "OpenClaw skills and plugins: credential theft, hidden shell commands and instructions aimed at the agent; the fix is proved inside an isolated sandbox.", base: "/api/v1/openclaw-keystone", run: "/api/v1/openclaw-keystone/scan", tool: "openclaw" },
    { id: "swarm", name: "SWARM KEYSTONE", what: "Multi-agent delegation: authority escalation, delegation loops and collusion; every hand-off must only narrow authority.", base: "/api/v1/swarm-keystone", tool: "swarm" },
    { id: "vibeguard", name: "VIBEGUARD KEYSTONE", what: "AI-written code: invented and typosquatted packages, swallowed errors and metrics made from random numbers.", base: "/api/v1/vibeguard-keystone", tool: "vibeguard" },
    { id: "memguard", name: "MEMGUARD KEYSTONE", what: "Agent long-term memory: sleeper instructions, cross-tenant leaks and exfiltration links, caught before the memory is stored.", base: "/api/v1/memguard-keystone", tool: "memguard" },
    { id: "surfguard", name: "SURFGUARD KEYSTONE", what: "Browser agents: wire transfers and other irreversible clicks wait for a human approval that only CAIN-42 can sign.", base: "/api/v1/surfguard-keystone", tool: "surfguard" },
    { id: "actuary", name: "ACTUARY KEYSTONE", what: "A 0–1000 risk score for a fleet of agents from its CAIN-42 decision records, every adjustment shown.", base: "/api/v1/actuary-keystone", tool: "actuary" },
    { id: "agent-ci", name: "AGENT-CI KEYSTONE", what: "A release gate for AI agents: a baseline and a candidate are compared on answers and tool paths; a regression fails the release.", base: "/agent-ci-keystone", run: "/agent-ci-keystone/check", body: function (s) { return s.suite; } }
  ];

  // ---------- Systems Engineers: Consensus & Sandbox Works ----------
  function renderSystemsEngineers(target) {
    var sec = el("section", "panel syseng-panel");
    sec.id = "systems-engineers";
    sec.style.margin = "22px 0 26px";
    sec.style.border = "1px solid rgba(34,211,238,.55)";
    sec.style.boxShadow = "0 0 28px -6px rgba(34,211,238,.22)";
    sec.style.background = "radial-gradient(130% 190% at 50% 0%, #0d172e 0%, #070b16 100%)";
    sec.style.padding = "24px 22px";

    var k = el("p", "k", "⚙️ FOR SYSTEMS ENGINEERS · CONSENSUS & SANDBOX ARCHITECTURE");
    var h2 = el("h2");
    h2.style.margin = "6px 0 10px";
    h2.style.fontSize = "clamp(22px, 3.5vw, 32px)";
    h2.innerHTML = "For Systems Engineers: <em>How the Consensus &amp; Sandbox Works</em>";

    var intro = el("p", null, "Autonomous AI agents operating in the execution channel (running bash, invoking MCP tools, mutating databases, transferring funds) cannot be secured by conversational prompt filters. CAIN-42 enforces an out-of-band execution boundary where no software wrapper vouches for itself: every decision is Ed25519-signed, its commitment is ordered and co-signed by an independent 4-replica PBFT quorum across four US regions, and untrusted code (KEYSTONE proofs, sandboxed runs) executes inside unprivileged bubblewrap Linux sandboxes. Consensus co-signs; it never turns a denied action into an allowed one.");
    intro.style.fontSize = "15px";
    intro.style.lineHeight = "1.6";
    intro.style.color = "#d1d9ec";

    add(sec, k, h2, intro);

    var grid = el("div");
    grid.style.display = "grid";
    grid.style.gap = "18px";
    grid.style.gridTemplateColumns = "repeat(auto-fit, minmax(320px, 1fr))";
    grid.style.marginTop = "18px";

    // Card 1: Sandbox Execution Fabric
    var cSandbox = el("div", "panel");
    cSandbox.style.background = "#060912";
    cSandbox.style.border = "1px solid #1c2748";
    add(cSandbox, el("h3", null, "1. Unprivileged Sandbox Execution Fabric"),
      el("p", "note", "How CAIN-42 isolates agent tools and code execution before and during runtime:"),
      (function() {
        var ul = el("ul");
        ul.style.paddingLeft = "18px";
        ul.style.fontSize = "13.5px";
        ul.style.lineHeight = "1.6";
        ul.style.color = "#c2cbe0";
        var items = [
          "<strong>Bubblewrap (bwrap) Kernel Isolation:</strong> Process isolation using unprivileged Linux user namespaces (<code>CLONE_NEWUSER</code>, <code>CLONE_NEWPID</code>, <code>CLONE_NEWNET</code>, <code>CLONE_NEWNS</code>) with zero root privileges.",
          "<strong>Default-Deny Network Egress:</strong> Fully unshared network namespace (<code>--unshare-net</code>) eliminates outbound exfiltration, prompt injection sleeper callbacks, and reverse shells during evaluation.",
          "<strong>Read-Only Root &amp; Ephemeral Memory:</strong> <code>--ro-bind / /</code> read-only root; evaluation runs in a private 256MB tmpfs scratchpad destroyed completely upon exit.",
          "<strong>Deterministic Resource Ceilings:</strong> Hard 20-second execution timeouts and cgroup memory ceilings stop runaway recursion, forks, and resource-exhaustion loops.",
          "<strong>Single-Use Action Capability Tokens:</strong> Signed, short-lived (30-second TTL) tokens with cryptographic nonces; monotonic authority attenuation ensures sub-agents cannot escalate permissions."
        ];
        items.forEach(function(html) {
          var li = el("li"); li.innerHTML = html; ul.appendChild(li);
        });
        return ul;
      })()
    );

    // Card 2: Ed25519 Signature Breakdown
    var cSig = el("div", "panel");
    cSig.style.background = "#060912";
    cSig.style.border = "1px solid #1c2748";
    add(cSig, el("h3", null, "2. Ed25519 Signature Pipeline Breakdown"),
      el("p", "note", "Cryptographic chain of custody from proposed action to offline audit:"),
      (function() {
        var ul = el("ul");
        ul.style.paddingLeft = "18px";
        ul.style.fontSize = "13.5px";
        ul.style.lineHeight = "1.6";
        ul.style.color = "#c2cbe0";
        var items = [
          "<strong>Step 1 (Canonical Serialization):</strong> RFC 8785 canonical JSON sorts all keys deterministically, preventing serialization malleability attacks.",
          "<strong>Step 2 (SHA-256 Digest):</strong> <code>d = SHA-256(canonical_payload)</code> produces a fixed 32-byte tamper-evident hash.",
          "<strong>Step 3 (Ed25519 Node Attestation):</strong> Each validator node signs the digest with its private key using RFC 8032 Ed25519.",
          "<strong>Step 4 (Quorum Certificate QC):</strong> Once 3-of-4 replicas commit matching votes, a Quorum Certificate (QC) is minted with 2f+1 signatures.",
          "<strong>Step 5 (Zero-Dependency Offline Verification):</strong> Any auditor or engineer can verify the Ed25519 signatures offline using <code>verify_offline.py</code> without importing any CAIN code."
        ];
        items.forEach(function(html) {
          var li = el("li"); li.innerHTML = html; ul.appendChild(li);
        });
        return ul;
      })(),
      (function() {
        var box = el("div");
        box.style.marginTop = "12px";
        box.style.padding = "10px 12px";
        box.style.background = "#0a0f20";
        box.style.borderRadius = "8px";
        box.style.border = "1px solid #1c2748";
        box.style.font = "12px/1.4 ui-monospace,Menlo,monospace";
        // read live, so the keys and the cluster they belong to can never go stale here
        var head = el("div", null, "Published Node Verification Keys (/.well-known/cain-keys.json · both clusters):");
        head.style.cssText = "color:var(--c);font-weight:700;margin-bottom:5px;";
        var list = el("div", null, "Loading the published keys…");
        var foot = el("div", null, "Algorithm: Ed25519 (RFC 8032) · Private keys never leave the host nodes");
        foot.style.cssText = "margin-top:6px;color:var(--mute)";
        add(box, head, list, foot);
        timed("GET", "/.well-known/cain-keys.json").then(function (r) {
          var d = r.body || {}; list.textContent = "";
          var clusters = (d.clusters && d.clusters.length) ? d.clusters : [{ cluster_id: d.cluster_id, role: "primary", reachable_nodes: d.reachable_nodes, count: d.count, keys: d.keys }];
          var any = false;
          clusters.forEach(function (c, i) {
            if (!c.keys || !c.keys.length) return;
            any = true;
            var t = el("div", null, "Cluster " + (c.cluster_id || "?") +
              (c.role ? " · " + c.role : "") + " · " +
              (c.reachable_nodes == null ? "reachability unknown" : c.reachable_nodes + " of " + (c.count || c.keys.length) + " nodes reachable"));
            t.style.cssText = "color:#9fe8ff;font-weight:700;margin:" + (i ? "10px" : "0") + " 0 4px";
            list.appendChild(t);
            c.keys.forEach(function (k) {
              var row = el("div", null, "• " + k.node_id + " (" + String(k.region || "").toUpperCase() + "): ");
              row.appendChild(el("code", null, k.public_key_b64)); list.appendChild(row);
            });
          });
          if (!any) { list.textContent = "Could not read the published keys just now."; return; }
          if (d.active_cluster_id) {
            foot.textContent = "Quorum co-signatures and Quorum-QaaS receipts use " + d.active_cluster_id +
              "; check the certificate against the cluster that signed it. Private keys never leave the host nodes.";
          }
        });
        return box;
      })()
    );

    add(grid, cSandbox, cSig);
    sec.appendChild(grid);

    // Live 4-Replica PBFT Cluster Table
    var cTable = el("div", "panel");
    cTable.style.marginTop = "18px";
    cTable.style.background = "#060912";
    cTable.style.border = "1px solid #1c2748";

    var tHead = el("div");
    tHead.style.display = "flex";
    tHead.style.justifyContent = "space-between";
    tHead.style.alignItems = "center";
    tHead.style.flexWrap = "wrap";
    tHead.style.gap = "8px";
    tHead.style.marginBottom = "8px";

    var tTitle = el("h3");
    tTitle.style.margin = "0";
    tTitle.innerHTML = "3. Live 4-Replica PBFT Consensus Cluster (<code>cain-mr-02</code>)";
    var tBadge = el("span", "pill live", "● QUORUM LIVE (4/4)");
    add(tHead, tTitle, tBadge);
    cTable.appendChild(tHead);

    var tDesc = el("p", "note", "Four independent hosts across four US regions (Atlanta, Los Angeles, Miami, San Jose). Quorum threshold Q = 3 (2f + 1 where f = 1) is required before any decision commits. One node can lie, crash, or be compromised without breaking consensus:");
    cTable.appendChild(tDesc);

    var tableWrap = el("div");
    tableWrap.style.overflowX = "auto";
    var table = el("table");
    table.style.width = "100%";
    table.style.borderCollapse = "collapse";
    table.style.font = "13px/1.4 ui-monospace,Menlo,monospace";
    table.style.marginTop = "8px";

    table.innerHTML = "<thead><tr style='border-bottom:1px solid #1f2c52;text-align:left;color:var(--c)'>" +
      "<th style='padding:8px'>Replica ID</th>" +
      "<th style='padding:8px'>Region</th>" +
      "<th style='padding:8px'>Commit Height</th>" +
      "<th style='padding:8px'>View</th>" +
      "<th style='padding:8px'>Application State Hash</th>" +
      "<th style='padding:8px'>Gateway RTT</th>" +
      "<th style='padding:8px'>State</th>" +
      "</tr></thead><tbody id='syseng-cluster-tbody'>" +
      "<tr><td colspan='7' style='padding:12px;text-align:center;color:var(--mute)'>Connecting to multi-region PBFT cluster (cain-mr-02)…</td></tr>" +
      "</tbody>";
    tableWrap.appendChild(table);
    cTable.appendChild(tableWrap);

    var liveStats = el("div");
    liveStats.id = "syseng-cluster-stats";
    liveStats.style.marginTop = "10px";
    liveStats.style.fontSize = "12.5px";
    liveStats.style.color = "var(--mute)";
    cTable.appendChild(liveStats);

    sec.appendChild(cTable);

    function updateClusterTable() {
      timed("GET", "/api/v1/live-cluster/status?cluster=cain-mr-02").then(function(r) {
        var d = r.body || {};
        var tbody = document.getElementById("syseng-cluster-tbody");
        var stats = document.getElementById("syseng-cluster-stats");
        if (!tbody) return;
        var reps = d.replicas || [];
        var ag = d.agreement || {};
        var healthy = (d.replicas_reachable || 0) >= (d.quorum || 3) && ag.same_state !== false;

        tBadge.className = "pill " + (healthy ? "live" : "part");
        tBadge.textContent = healthy ? "● QUORUM LIVE (" + (d.replicas_reachable || reps.length) + "/" + (d.n || 4) + ")" : "🛑 NO QUORUM (" + (d.replicas_reachable || 0) + "/" + (d.n || 4) + ")";

        var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
        var rowsHtml = "";
        reps.forEach(function(x) {
          rowsHtml += "<tr style='border-bottom:1px solid #121930'>" +
            "<td style='padding:8px;font-weight:700;color:#fff'>" + esc(x.node_id) + "</td>" +
            "<td style='padding:8px'><span class='pill' style='font-size:11px'>" + esc(String(x.region || "").toUpperCase()) + "</span></td>" +
            "<td style='padding:8px;color:var(--g)'>" + (x.commit_index ? esc(Number(x.commit_index).toLocaleString()) : "—") + "</td>" +
            "<td style='padding:8px'>" + (x.view != null ? esc(x.view) : "—") + "</td>" +
            "<td style='padding:8px'><code>" + esc(String(x.application_state_hash || "—").slice(0, 16)) + "…</code></td>" +
            "<td style='padding:8px'>" + (x.gateway_rtt_ms != null ? Math.round(Number(x.gateway_rtt_ms)) + " ms" : "—") + "</td>" +
            "<td style='padding:8px;color:" + (x.reachable ? "var(--g)" : "#ff5c6c") + "'>" + (x.reachable ? "HEALTHY" : "DOWN") + "</td>" +
            "</tr>";
        });
        tbody.innerHTML = rowsHtml;

        if (stats) {
          stats.innerHTML = "<strong>Quorum Agreement:</strong> Same Height: " + (ag.same_height ? "✓ True" : "✗ False") +
            " &nbsp;|&nbsp; Same State: " + (ag.same_state ? "✓ True" : "✗ False") +
            " &nbsp;|&nbsp; Same View: " + (ag.same_view ? "✓ True" : "✗ False") +
            " &nbsp;|&nbsp; Measured: " + esc(d.measured_at || new Date().toISOString()) +
            " &nbsp;|&nbsp; <a href='#/clusters' style='color:var(--c);text-decoration:underline'>Verify Quorum Certificate in WebCrypto &rarr;</a>";
        }
      }).catch(function() {
        var tbody = document.getElementById("syseng-cluster-tbody");
        if (tbody) tbody.innerHTML = "<tr><td colspan='7' style='padding:12px;text-align:center;color:#ffb3bb'>Multi-region cluster status temporarily unreachable via API proxy.</td></tr>";
      });
    }
    updateClusterTable();
    var pollInt = setInterval(function() {
      if (!document.getElementById("syseng-cluster-tbody")) return clearInterval(pollInt);
      if (!document.hidden) updateClusterTable();
    }, 6000);

    // 4. Contact & 15-Minute Architecture Review Card
    var cBooking = el("div", "panel");
    cBooking.style.marginTop = "18px";
    cBooking.style.border = "1px solid rgba(57,255,20,.45)";
    cBooking.style.background = "linear-gradient(90deg, rgba(57,255,20,.08), rgba(34,211,238,.08))";
    cBooking.style.padding = "20px";

    var bFlex = el("div");
    bFlex.style.display = "flex";
    bFlex.style.justifyContent = "space-between";
    bFlex.style.alignItems = "center";
    bFlex.style.flexWrap = "wrap";
    bFlex.style.gap = "14px";

    var bLeft = el("div");
    bLeft.style.flex = "1 1 420px";
    var bH3 = el("h3");
    bH3.style.margin = "0 0 6px";
    bH3.style.color = "#fff";
    bH3.style.fontSize = "18px";
    bH3.innerHTML = "📅 Book a 15-Minute Architecture Review with the Team";
    var bText = el("p");
    bText.style.margin = "0";
    bText.style.fontSize = "14px";
    bText.style.lineHeight = "1.5";
    bText.style.color = "#c2cbe0";
    bText.innerHTML = "Deploying Model Context Protocol (MCP) in enterprise, architecting autonomous LangGraph / AutoGen agents, or facing EU AI Act / ISO 42001 WORM evidence audits? Talk directly with our engineering team.<br><span style='color:var(--mute);font-size:13px;'>Built by <strong>FIRME AI CORPORATION</strong>, San Francisco · Direct email: <a href='mailto:firmeai2026@gmail.com' style='color:var(--c)'>firmeai2026@gmail.com</a> · <a href='mailto:security@cainstudio.online' style='color:var(--c)'>security@cainstudio.online</a> · Founder: Vicente Fernando Noriega</span>";
    add(bLeft, bH3, bText);

    var bRight = el("div");
    var reviewMailto = "mailto:firmeai2026@gmail.com?subject=15-Minute%20Architecture%20Review%20-%20CAIN-42&body=Hi%20Vicente%20and%20the%20FIRME%20AI%20CORPORATION%20team%2C%0A%0AI%20would%20like%20to%20schedule%20a%2015-minute%20architecture%20review%20of%20CAIN-42.%0A%0AOrganization%2FProject%3A%0ACurrent%20AI%20Stack%20(LangGraph%2C%20MCP%2C%20Claude%20Code%2C%20etc.)%3A%0APreferred%20Timezone%20%2F%20Times%3A";
    var bBtn = el("a", "cta p", "Book 15-Minute Architecture Review →");
    bBtn.href = reviewMailto;
    bBtn.style.padding = "12px 22px";
    bBtn.style.fontSize = "15px";
    bRight.appendChild(bBtn);

    add(bFlex, bLeft, bRight);
    cBooking.appendChild(bFlex);
    sec.appendChild(cBooking);

    target.appendChild(sec);
    return sec;
  }

  // ---------- pages ----------
  var PAGES = {};

  PAGES["systems-engineers"] = function () {
    view.appendChild(crumb([["For Systems Engineers", null]]));
    renderSystemsEngineers(view);
  };

  PAGES[""] = function () {
    var hero = el("section", "hero");
    add(hero, el("p", "k", "CAIN-42 · CAIN Studio · on Hugging Face"));
    var t = el("h1"); t.innerHTML = "CAIN-42 is a <em>Byzantine trust fabric.</em>"; hero.appendChild(t);
    hero.appendChild(el("p", null, "AI agents now run code, move money, touch customer data and command other agents. CAIN-42 is the runtime trust and control layer between those agents and the actions they want to take. No agent, node or software wrapper may vouch for itself: decisions and their evidence are co-signed by an independent PBFT quorum (N = 4, f = 1, quorum 3, four hosts in four US regions)."));
    hero.appendChild(el("p", "rule", "NO AUTHORIZATION → NO EXECUTION."));
    add(hero,
      a("#/proofloop", "🔁 PROOFLOOP: watch your browser try to break our proof", "cta p"),
      a("#/linkedin", "🆕 25 new products: attack them live, then buy", "cta p"),
      a("#/playground", "▶ Run an AI agent under CAIN-42", "cta p"),
      a("#systems-engineers", "⚙️ For Systems Engineers", "cta p"),
      a("#/workspace", "My workspace", "cta s"),
      a("#/board", "📋 Evidence board", "cta s"),
      a("#/clusters", "Byzantine clusters, live", "cta s"),
      a("#/mcp", "Connect over MCP", "cta s"),
      a("#/tools", "Live tools", "cta s"),
      a("#/products", "Browse every product", "cta s"),
      a("#/developers", "Developer quickstart", "cta s")
    );
    view.appendChild(hero);

    renderSystemsEngineers(view);

    var strip = el("div", "strip"); view.appendChild(strip);
    function cell(label) { var c = el("div", "sx"); add(c, el("small", null, label), el("b", null, "…"), el("span", null, "reading production…")); strip.appendChild(c); return c; }
    function set(c, v, sub, tone) { c.className = "sx " + (tone || ""); c.children[1].textContent = v; c.children[2].textContent = sub || ""; }
    var cH = cell("Gateway"), cQ = cell("PBFT quorum"), cS = cell("Self-check"), cV = cell("Hosted services"), cP = cell("Products"), cI = cell("Inventions");
    timed("GET", "/health").then(function (r) { set(cH, r.status === 200 ? "HEALTHY" : "HTTP " + r.status, Math.round(r.ms) + " ms from your browser", r.status === 200 ? "good" : "bad"); });
    timed("GET", "/api/v1/quorum/status").then(function (r) { var d = r.body || {}; set(cQ, d.health || ("HTTP " + r.status), d.n ? "N=" + d.n + " · f=" + d.f + " · quorum " + d.quorum + " · " + d.cluster_id : "", d.health === "HEALTHY" ? "good" : "hold"); });
    timed("GET", "/evidence/keystone-codebase-scan-live.json").then(function (r) { var d = r.body || {}; set(cS, d.tick_n ? "#" + d.tick_n.toLocaleString() : "—", d.files_tracked ? d.files_tracked.toLocaleString() + " files · every " + d.interval_s + " s" : "", d.tick_n ? "good" : "hold"); });
    catalog().then(function (d) { var av = d.availability || {}; set(cV, (av.available || 0) + " / " + (av.total || 0), "answering the 60-second probe", av.available === av.total ? "good" : "hold"); }).catch(function () { set(cV, "—", "unreachable", "bad"); });
    products().then(function (d) { var live = d.items.filter(function (p) { return p.live === "live"; }).length; set(cP, String(d.items.length), live + " with a live route", "good"); }).catch(function () { set(cP, "—", "unreachable", "bad"); });
    atlas().then(function (d) { set(cI, (d.summary.module_count || d.entries.length).toLocaleString(), "catalogued from the code", "good"); }).catch(function () { set(cI, "—", "unreachable", "bad"); });

    var sh = el("div", "sec-h"); add(sh, el("h2", null, "Everything in this Space"));
    view.appendChild(sh);
    var g = el("div", "g");
    [["#/playground", "🤖 Agent Playground", "Sign in with Hugging Face, pick any tool-calling model, and watch CAIN-42 decide every tool call your agent makes."],
     ["#/workspace", "🗂️ My workspace", "Your approvals inbox, decision log, agent keys, policy rules and pinned products, every day."],
     ["#/board", "📋 Evidence board", "Does every product do what it claims? Every product measured from the outside, failures included, hash-chained and co-signed; re-run any row yourself."],
     ["#/clusters", "🛡️ Byzantine clusters", "Watch the PBFT replicas commit live, verify a quorum certificate's Ed25519 signatures in your browser, co-sign your own data."],
     ["#/plans", "💳 Plans", "Free in one click; Starter and Full with live prices and Stripe checkout; teams and on-prem."],
     ["#/mcp", "🔌 MCP", "CAIN-42's MCP server for Claude, Cursor, VS Code, tiny-agents and smolagents, plus an in-browser inspector."],
     ["#/tools", "▶ Live tools", "Monitor, decision pipeline, PBFT cluster, guards, KEYSTONE engines, your own account."],
     ["#/keystone", "✅ KEYSTONE family", KS.length + " detect → fix → prove → sign engines, each runnable here."],
     ["#/top25", "25 · The CAIN-42 Top 25", "The 25 most important parts of CAIN-42, ranked, each with live demos, evidence and a verify-it-yourself guide."],
     ["#/keystone-loop", "🔁 The KEYSTONE Loop", "Detect → act → prove → sign → verify offline. Run the real detector and read a real Ed25519-signed record."],
     ["#/aether33", "🧠 AETHER-33", "Governed agent memory: BM25 recall, injection quarantine, hash-chained provenance, 33 invariants. Free until 1 January 2027."],
     ["#/products", "🗂️ All products", "Every CAIN-42 product and feature, each with its own page."],
     ["#/top100", "📚 Top 100+", "The Top 100 plus the newest KEYSTONE products, ranked, each with its own page."],
     ["#/services", "🧩 105 hosted services", "One API key; live status of every service."],
     ["#/suite", "🧪 CAIN Studio Suite", "CAIN-42 products moved from San Jose to production: ask for one in plain English (AI in your browser), then call it live."],
     ["#/inventions", "💡 Invention atlas", "Every mechanism catalogued from the code, searchable."],
     ["#/architecture", "🏛️ Architecture", "The Byzantine trust fabric, the seven moats, the trust loop."],
     ["#/developers", "⌨️ Developers", "Key, agent key, first governed decision, MCP, Python."],
     ["#/evidence", "🧾 Evidence", "Signing keys, the self-check chain, proof bundles, verifiers."],
     ["#/integrations", "🔌 Integrations", "Agent frameworks, LLM gateways, SIEM, ITSM, identity."],
     ["#/library", "📖 Every page", "All 9,000+ pages of the three sites: claims, invariants, recipes, bundles."],
     ["#/about", "🏢 FIRME AI CORPORATION", "Who builds CAIN-42 and how to reach the team."]
    ].forEach(function (c) { var t = a(c[0], null, "t"); add(t, el("h3", null, c[1]), el("span", null, c[2])); g.appendChild(t); });
    view.appendChild(g);

    var kh = el("div", "sec-h"); add(kh, el("h2", null, "The KEYSTONE family, live"), a("#/keystone", "All " + KS.length + " →")); view.appendChild(kh);
    var kg = el("div", "cards"); view.appendChild(kg);
    KS.slice(0, 6).forEach(function (k) { kg.appendChild(ksCard(k)); });

    var ph = el("div", "sec-h"); add(ph, el("h2", null, "Top of the Top 100+"), a("#/top100", "See all →")); view.appendChild(ph);
    var pg = skel(6); view.appendChild(pg);
    top100().then(function (d) { pg.textContent = ""; pg.className = "cards"; d.products.slice(0, 9).forEach(function (p) { pg.appendChild(topCard(p)); }); }).catch(function () { offline(pg, "the Top 100+"); });

    view.appendChild(el("h2", null, "Three sites, one system"));
    var sg = el("div", "g");
    [["https://cainstudio.online/", "Hosted control plane", "cainstudio.online"], ["https://mcpgate.online/", "Enforcement gate", "mcpgate.online"], ["https://clawx.click/", "Public evidence", "clawx.click"]]
      .forEach(function (s) { var t = x(s[0], null, "t"); add(t, el("span", null, s[1]), el("b", null, s[2])); t.lastChild.style.fontSize = "18px"; sg.appendChild(t); });
    view.appendChild(sg);
  };

  // ----- products -----
  function prodCard(p) {
    var c = a("#/product/" + encodeURIComponent(p.id), null, "card");
    var st = el("span"); st.appendChild(el("i", "pill " + (p.live === "live" ? "live" : p.live === "partial" ? "part" : ""), p.live === "live" ? "● LIVE ROUTE" : p.live === "partial" ? "PARTIAL" : (p.declared_status || "CATALOG")));
    add(c, el("small", null, (p.groupName || p.group) + " · " + (p.category || "")), el("b", null, p.name), el("span", null, clip(p.desc, 150)), st);
    return c;
  }
  function listPage(opts) {
    view.appendChild(crumb([[opts.title]]));
    view.appendChild(h1(opts.title, opts.kicker));
    if (opts.intro) view.appendChild(el("p", null, opts.intro));
    var bar = el("div", "bar"), q = el("input"); q.type = "search"; q.placeholder = opts.placeholder || "Search…"; q.setAttribute("aria-label", "Filter");
    var count = el("span", "note"); add(bar, q, count); view.appendChild(bar);
    var chips = el("div", "chips"); view.appendChild(chips);
    var box = skel(9); view.appendChild(box);
    var more = el("div", "more"); view.appendChild(more);
    opts.load().then(function (items) {
      var facet = "", shown = 60;
      var facets = {}; items.forEach(function (it) { var f = opts.facet(it); if (f) facets[f] = (facets[f] || 0) + 1; });
      function chip(label, val) { var b = el("button", "chip" + (facet === val ? " on" : ""), label); b.type = "button"; b.onclick = function () { facet = val; shown = 60; draw(); }; return b; }
      function draw() {
        chips.textContent = ""; chips.appendChild(chip("All " + items.length, ""));
        Object.keys(facets).sort(function (m, n) { return facets[n] - facets[m]; }).forEach(function (f) { chips.appendChild(chip((opts.facetLabel ? opts.facetLabel(f) : f) + " " + facets[f], f)); });
        var words = norm(q.value).split(" ").filter(Boolean);
        var list = items.filter(function (it) { if (facet && opts.facet(it) !== facet) return false; var hay = opts.hay(it); return words.every(function (w) { return hay.indexOf(w) >= 0; }); });
        count.textContent = list.length + " shown";
        box.textContent = ""; box.className = "cards";
        if (!list.length) box.appendChild(el("div", "empty", "Nothing matches. Try fewer words."));
        list.slice(0, shown).forEach(function (it) { box.appendChild(opts.card(it)); });
        more.textContent = "";
        if (list.length > shown) { var m = el("button", "cta s", "Show more (" + (list.length - shown) + " left)"); m.type = "button"; m.onclick = function () { shown += 90; draw(); }; more.appendChild(m); }
      }
      var tq; q.oninput = function () { clearTimeout(tq); tq = setTimeout(function () { shown = 60; draw(); }, 120); };
      draw();
    }).catch(function () { offline(box, opts.title.toLowerCase()); });
  }
  PAGES.products = function () {
    listPage({ title: "All CAIN-42 products", kicker: "Products · read live from cainstudio.online/cain-products.json",
      intro: "Every CAIN-42 product and feature. Open any one for its own page: what it does, its live route check from your browser, its docs and API, and the live tool in this Space that shows it working.",
      placeholder: "Search products, e.g. MCP, approval, memory…",
      load: function () { return products().then(function (d) { return d.items.map(function (p) { p.groupName = (d.groups || {})[p.group] || p.group; return p; }); }); },
      facet: function (p) { return p.groupName; }, hay: function (p) { return norm(p.name + " " + p.desc + " " + p.category + " " + p.id); }, card: prodCard });
  };
  PAGES.product = function (id) {
    products().then(function (d) {
      var p = d.items.filter(function (y) { return y.id === id; })[0];
      if (!p) return notFound("product " + id);
      var gname = (d.groups || {})[p.group] || p.group;
      view.appendChild(crumb([["Products", "#/products"], [p.name]]));
      view.appendChild(h1(p.name, gname + " · " + (p.category || "")));
      var grid = el("div", "detail"), left = el("div"), right = el("div");
      left.appendChild(el("p", null, p.desc));
      add(left, tryBtn(p.name + " " + p.desc + " " + p.id));
      if (p.links && p.links.open) left.appendChild(x(p.links.open, "Open on cainstudio.online →", "cta s"));
      if (p.links && p.links.docs) left.appendChild(x(p.links.docs, "Docs", "cta s"));
      var how = el("div", "panel"); how.style.marginTop = "18px"; add(how, el("h3", null, "Use it from your code"));
      var api = (p.links && p.links.api) || "/fabric/decisions";
      how.appendChild(el("p", "note", "One API key reaches every product. Get one free in the 🔑 tool, then:"));
      how.appendChild(code("curl -s '" + API + api + "' \\\n  -H \"X-API-Key: $CAIN_API_KEY\""));
      left.appendChild(how);
      var rel = el("div"); left.appendChild(rel);
      var same = d.items.filter(function (y) { return y.group === p.group && y.id !== p.id; }).slice(0, 6);
      if (same.length) { rel.appendChild(el("h2", null, "More in " + gname)); var cg = el("div", "cards"); same.forEach(function (y) { y.groupName = gname; cg.appendChild(prodCard(y)); }); rel.appendChild(cg); }

      var facts = el("div", "panel"); add(facts, el("h3", null, "Facts"));
      kv(facts, [["declared status", p.declared_status], ["catalog route check", p.live, p.live === "live" ? "good" : "hold"], ["MCP tool", p.mcp ? "yes" : "no"], ["CLI", p.cli ? "yes" : "no"], ["catalog generated", (d.generated_at || "").slice(0, 19).replace("T", " ")]]);
      var live = el("div", "panel"); live.style.marginTop = "12px"; add(live, el("h3", null, "Live check from your browser"));
      right.appendChild(facts); right.appendChild(live);
      var probes = Object.keys(p.links || {}).filter(function (k) { return /^\//.test(p.links[k]); });
      if (!probes.length) kv(live, [["routes", "none published"]]);
      probes.forEach(function (k) {
        var row = el("div", "kv"); add(row, el("span", null, k + " " + p.links[k]), el("b", null, "checking…")); live.appendChild(row);
        var t0 = performance.now();
        fetch(API + p.links[k], { credentials: "omit", cache: "no-store" }).then(function (r) {
          var ok = r.status < 500; row.className = "kv " + (r.status === 200 ? "good" : ok ? "hold" : "bad");
          row.lastChild.textContent = "HTTP " + r.status + (r.status === 401 ? " (needs your key)" : "") + " · " + Math.round(performance.now() - t0) + " ms";
        }).catch(function () { row.className = "kv hold"; row.lastChild.textContent = "page (opens on the site)"; });
      });
      add(grid, left, right); view.appendChild(grid);
    }).catch(function () { offline(view, "the product catalog"); });
  };

  // ----- top 100 -----
  function topCard(p) {
    var c = a("#/top100/" + encodeURIComponent(p.slug), null, "card");
    add(c, el("small", null, "#" + p.rank + " · " + norm(p.domain).replace(/ /g, " ")), el("b", null, p.name), el("span", null, clip(plain(p.description || p.summary), 150)));
    return c;
  }
  PAGES.top100 = function () {
    listPage({ title: "The CAIN-42 Top 100+", kicker: "Top 100+ · read live from cainstudio.online/top100-products.json",
      intro: "A hundred CAIN-42 products, ranked. Each has its own page here and a one-click live demo on cainstudio.online.",
      placeholder: "Search the Top 100+…", load: function () { return top100().then(function (d) { return d.products; }); },
      facet: function (p) { return p.domain; }, facetLabel: function (f) { return norm(f); },
      hay: function (p) { return norm(p.name + " " + p.kind + " " + p.summary + " " + p.domain); }, card: topCard });
  };
  PAGES["top100/"] = function (slug) {
    top100().then(function (d) {
      var p = d.products.filter(function (y) { return y.slug === slug; })[0];
      if (!p) return notFound("Top 100+ entry " + slug);
      view.appendChild(crumb([["Top 100+", "#/top100"], ["#" + p.rank + " " + p.name]]));
      view.appendChild(h1(p.name, "Top 100+ · #" + p.rank + " · " + norm(p.domain)));
      var grid = el("div", "detail"), left = el("div"), right = el("div");
      left.appendChild(el("p", null, plain(p.description || p.summary)));
      add(left, tryBtn(p.name + " " + p.kind + " " + p.domain), x("/top100.html#" + p.slug, "Its live demo on cainstudio.online →", "cta s"));
      var facts = el("div", "panel"); add(facts, el("h3", null, "Facts"));
      kv(facts, [["rank", "#" + p.rank + " of " + d.count], ["kind", p.kind], ["domain", norm(p.domain)], ["status", p.status], ["tier", p.tier], ["tests", p.tests], ["list generated", d.generated]]);
      right.appendChild(facts);
      var nav = el("div", "bar");
      var prev = d.products.filter(function (y) { return y.rank === p.rank - 1; })[0], next = d.products.filter(function (y) { return y.rank === p.rank + 1; })[0];
      if (prev) nav.appendChild(a("#/top100/" + prev.slug, "← #" + prev.rank + " " + clip(prev.name, 40), "cta s"));
      if (next) nav.appendChild(a("#/top100/" + next.slug, "#" + next.rank + " " + clip(next.name, 40) + " →", "cta s"));
      left.appendChild(nav);
      add(grid, left, right); view.appendChild(grid);
    }).catch(function () { offline(view, "the Top 100+"); });
  };

  // ----- services -----
  function svcCard(s) {
    var c = a("#/service/" + encodeURIComponent(s.slug), null, "card"), st = el("span");
    st.appendChild(el("i", "pill " + (s.available ? "live" : "part"), s.available ? "● AVAILABLE" : "DOWN"));
    if (s.starter) st.appendChild(el("i", "pill", "FREE TIER"));
    if (window.CAIN42W) st.appendChild(CAIN42W.badge("services", s.slug));
    add(c, el("small", null, s.domain + " · " + s.tier), el("b", null, s.slug), el("span", null, clip(s.description, 150)), st);
    return c;
  }
  PAGES.services = function () {
    listPage({ title: "105 hosted CAIN-42 services", kicker: "Services · availability probed by the gateway every 60 s",
      intro: "Every hosted service behind one CAIN-42 API key, with the gateway's own availability probe. Open one for its page, its OpenAPI definition, and a live call from the 🧩 tool with your key.",
      placeholder: "Search services…", load: function () { return catalog().then(function (d) { return d.services; }); },
      facet: function (s) { return s.domain; }, hay: function (s) { return norm(s.slug + " " + s.description + " " + s.domain); }, card: svcCard });
  };
  PAGES.service = function (slug) {
    catalog().then(function (d) {
      var s = d.services.filter(function (y) { return y.slug === slug; })[0];
      if (!s) return notFound("service " + slug);
      view.appendChild(crumb([["Services", "#/services"], [s.slug]]));
      view.appendChild(h1(s.slug, s.domain + " · " + s.tier));
      var grid = el("div", "detail"), left = el("div"), right = el("div");
      left.appendChild(el("p", null, s.description));
      if (window.CAIN42W) left.appendChild(CAIN42W.evidencePanel("services", s.slug));
      add(left, a("#services", "▶ Call it live with your key: 🧩 All 105 services", "cta p"), x("/service/" + s.slug, "Its page on cainstudio.online →", "cta s"));
      var how = el("div", "panel"); how.style.marginTop = "18px"; add(how, el("h3", null, "Call it from your code"));
      how.appendChild(el("p", "note", "Read the service's operations from its OpenAPI definition, then call any of them with the same key:"));
      how.appendChild(code("curl -s '" + API + "/" + s.slug + "/openapi.json' -H \"X-API-Key: $CAIN_API_KEY\""));
      left.appendChild(how);
      var facts = el("div", "panel"); add(facts, el("h3", null, "Facts"));
      kv(facts, [["availability", s.available ? "available" : "down", s.available ? "good" : "bad"], ["status", s.status], ["domain", s.domain], ["tier", s.tier], ["free tier", s.starter ? "yes" : "paid plans"], ["measured", (d.availability || {}).measured]]);
      right.appendChild(facts);
      if (window.CAIN42W) { left.appendChild(CAIN42W.offerBox(s.slug)); right.appendChild(CAIN42W.pinButton({ href: "#/service/" + s.slug, title: s.slug, kind: "hosted service", sub: clip(s.description, 120) })); }
      var same = d.services.filter(function (y) { return y.domain === s.domain && y.slug !== s.slug; });
      if (same.length) { left.appendChild(el("h2", null, "More " + s.domain + " services")); var cg = el("div", "cards"); same.slice(0, 6).forEach(function (y) { cg.appendChild(svcCard(y)); }); left.appendChild(cg); }
      add(grid, left, right); view.appendChild(grid);
    }).catch(function () { offline(view, "the service catalog"); });
  };

  // ----- inventions -----
  function invCard(v) {
    var c = a("#/invention/" + encodeURIComponent(v.id), null, "card");
    add(c, el("small", null, v.id + " · " + norm(v.d)), el("b", null, clip(plain(v.t).replace(/ Strategic Role.*$/, "").replace(/\.\.\.$/, ""), 90)),
      el("span", null, norm(v.tier) + (v.x ? " · has direct tests" : "")));
    return c;
  }
  PAGES.inventions = function () {
    listPage({ title: "The CAIN-42 invention atlas", kicker: "Inventions · read live from cainstudio.online/invention-atlas.json",
      intro: "Every mechanism catalogued from CAIN-42's code, by domain and tier. This is a breadth count of what the code implements, made before any prior-art or novelty review.",
      placeholder: "Search inventions, e.g. quorum, capability token, memory…", load: function () { return atlas().then(function (d) { return d.entries; }); },
      facet: function (v) { return v.d; }, facetLabel: function (f) { return norm(f); }, hay: function (v) { return norm(v.id + " " + v.t + " " + v.d + " " + v.tier + " " + v.src); }, card: invCard });
  };
  PAGES.invention = function (id) {
    atlas().then(function (d) {
      var v = d.entries.filter(function (y) { return y.id === id; })[0];
      if (!v) return notFound("invention " + id);
      var title = clip(plain(v.t).replace(/ Strategic Role.*$/, "").replace(/\.\.\.$/, ""), 120);
      view.appendChild(crumb([["Inventions", "#/inventions"], [v.id]]));
      view.appendChild(h1(title, v.id + " · " + norm(v.d)));
      var grid = el("div", "detail"), left = el("div"), right = el("div");
      left.appendChild(el("p", null, plain(v.t)));
      add(left, tryBtn(v.t + " " + v.d, "See the area live"));
      var facts = el("div", "panel"); add(facts, el("h3", null, "Facts"));
      kv(facts, [["domain", norm(v.d)], ["tier", norm(v.tier)], ["direct test evidence", v.x ? "yes" : "no", v.x ? "good" : "hold"], ["module", v.src], ["atlas generated", d.summary.generated], ["git head", d.summary.git_head]]);
      right.appendChild(facts);
      right.appendChild(el("p", "note", "Source code is not published; the module path identifies the mechanism in CAIN-42's own register."));
      var same = d.entries.filter(function (y) { return y.d === v.d && y.id !== v.id; }).slice(0, 6);
      if (same.length) { left.appendChild(el("h2", null, "More in " + norm(v.d))); var cg = el("div", "cards"); same.forEach(function (y) { cg.appendChild(invCard(y)); }); left.appendChild(cg); }
      add(grid, left, right); view.appendChild(grid);
    }).catch(function () { offline(view, "the invention atlas"); });
  };

  // ----- KEYSTONE -----
  function ksCard(k) {
    var c = a("#/keystone/" + k.id, null, "card"), st = el("span"), pill = el("i", "pill", "checking…"); st.appendChild(pill);
    if (window.CAIN42W) st.appendChild(CAIN42W.badge("keystone", k.id));
    add(c, el("small", null, "KEYSTONE family"), el("b", null, k.name), el("span", null, k.what), st);
    timed("GET", k.base + "/samples").then(function (r) {
      var list = r.body && (r.body[k.list || "samples"] || r.body.samples || r.body.scenarios);
      if (r.status === 200 && list) { pill.className = "pill live"; pill.textContent = "● LIVE ENGINE · " + list.length + " samples"; }
      else { pill.className = "pill part"; pill.textContent = "not answering now"; }
    });
    return c;
  }
  PAGES.keystone = function () {
    view.appendChild(crumb([["KEYSTONE family"]]));
    view.appendChild(h1("The KEYSTONE family", "Detect → fix → prove → sign"));
    view.appendChild(el("p", null, "Competitors hand you a diff and say \"trust me\". A KEYSTONE engine hands you an artifact anyone can re-check: a deterministic detector (not the model) found the defect, an independent test (not written by the model) fails on the old code and passes on the new, and the record is hash-chained and Ed25519-signed against a pinned key that verifies offline."));
    var lp = el("div", "loop"); ["DETECT", "ACT", "PROVE", "SIGN", "EXPORT"].forEach(function (s, i) { if (i) lp.appendChild(el("i", null, "→")); lp.appendChild(el("span", null, s)); }); view.appendChild(lp);
    view.appendChild(el("p", "note", "Each card checks its engine's live route from your browser right now. Open one to run its samples here."));
    var g = el("div", "cards"); KS.forEach(function (k) { g.appendChild(ksCard(k)); }); view.appendChild(g);
  };
  PAGES["keystone/"] = function (id) {
    var k = KS.filter(function (y) { return y.id === id; })[0];
    if (!k) return notFound("KEYSTONE product " + id);
    view.appendChild(crumb([["KEYSTONE family", "#/keystone"], [k.name]]));
    view.appendChild(h1(k.name, "KEYSTONE family · live engine"));
    view.appendChild(el("p", null, k.what));
    if (window.CAIN42W) view.appendChild(CAIN42W.evidencePanel("keystone", k.id));
    if (k.tool) view.appendChild(a("#" + k.tool, "▶ Full tool with your own input: " + (TOOLNAME[k.tool] || k.name), "cta p"));
    view.appendChild(x("/#keystone", "On cainstudio.online →", "cta s"));
    var panel = el("div", "panel"); panel.style.marginTop = "18px"; view.appendChild(panel);
    add(panel, el("h3", null, "Run a sample against the live engine"));
    var bar = el("div", "bar"), sel = el("select"), btn = el("button", "run", "▶ Run"); sel.setAttribute("aria-label", "Sample");
    add(bar, sel, btn); panel.appendChild(bar);
    var story = el("p", "note"), out = el("div"); add(panel, story, out);
    btn.disabled = true;
    timed("GET", k.base + "/samples").then(function (r) {
      var list = (r.body && (r.body[k.list || "samples"] || r.body.samples || r.body.scenarios)) || [];
      if (r.status !== 200 || !list.length) { out.appendChild(el("div", "err", "The engine's sample list did not load (HTTP " + r.status + "). Try again in a minute.")); return; }
      list.forEach(function (s, i) { var o = el("option", null, s.title || s.name || s.id || s.sample_id); o.value = i; sel.appendChild(o); });
      function tell() { var s = list[sel.value]; story.textContent = clip(s.story || s.summary || s.description || (s.action && JSON.stringify(s.action)) || s.path || "", 400); }
      sel.onchange = tell; tell();
      if (!k.run) { btn.textContent = "Open the full tool"; btn.disabled = false; btn.onclick = function () { location.hash = k.tool ? "#" + k.tool : "#/keystone"; }; if (!k.tool) { btn.remove(); story.textContent += " Samples are listed live; the signed flow runs on cainstudio.online."; } return; }
      btn.disabled = false;
      btn.onclick = function () {
        var s = list[sel.value], body = k.body ? k.body(s) : { sample_id: s.sample_id || s.id };
        btn.disabled = true; out.textContent = ""; out.appendChild(add(el("div", "busy"), el("i"), el("span", null, "The live engine is checking it…")));
        timed("POST", k.run, body).then(function (r) {
          btn.disabled = false; out.textContent = "";
          var b = r.body || {}, verdict = b.verdict || b.grade || b.decision || b.result || b.status || (b.gate && b.gate.verdict) || (r.status === 200 ? "ANSWERED" : "HTTP " + r.status);
          if (typeof verdict === "object") verdict = JSON.stringify(verdict).slice(0, 80);
          var tone = /BLOCK|DENY|FAIL|STUB|PARTIAL|POISON|NOT_VERIFIED|NOT\b|REJECT|HOLD|REQUIRE|PENDING|CRITICAL|HIGH/i.test(verdict) ? "v-stop" : r.status === 200 ? "v-ok" : "v-hold";
          var v = el("div", "v " + tone); add(v, el("span", null, String(verdict).replace(/_/g, " ")), el("small", null, Math.round(r.ms) + " ms · HTTP " + r.status)); out.appendChild(v);
          var finds = b.findings || b.issues || b.violations || (b.scan && b.scan.findings) || [];
          finds.slice(0, 8).forEach(function (f) { var row = el("div", "row stop"); add(row, el("b", null, (f.severity ? f.severity + " · " : "") + (f.check || f.rule || f.id || f.type || "finding")), el("div", null, clip(f.detail || f.message || f.description || JSON.stringify(f), 260))); out.appendChild(row); });
          var d = el("details", "raw"); add(d, el("summary", null, "Raw response · POST " + k.run), el("pre", null, JSON.stringify(b, null, 2))); out.appendChild(d);
        });
      };
    });
  };

  // ----- The CAIN-42 Top 25 (data: top25.json, built by scripts/site/build_top25.py; full pages on cainstudio.online) -----
  PAGES.top25 = function () {
    view.appendChild(crumb([["The Top 25"]]));
    view.appendChild(h1("The CAIN-42 Top 25", "Ranked best first · upgraded one at a time"));
    view.appendChild(el("p", null, "The 25 parts of CAIN-42 that matter most: the most original, the easiest for an outside engineer to check, and the closest to paid work. Each upgraded product has its own multi-page site on cainstudio.online with live demos against the real routes, evidence, a verify-it-yourself guide and its limits."));
    view.appendChild(el("p", "note", "The 'our own check' results were run by FIRME AI CORPORATION, not by an independent party. Nothing here is a certification. Products marked 'being upgraded' get their full site when the work is done; there are no placeholder pages."));
    var box = el("div");
    view.appendChild(box);
    box.appendChild(el("p", null, "Loading the list …"));
    fetch("top25.json?v=" + Date.now()).then(function (r) { return r.json(); }).then(function (d) {
      box.textContent = "";
      var done = d.items.filter(function (i) { return i.built; }).length;
      box.appendChild(el("p", null, done + " of 25 upgraded so far · " + d.items.reduce(function (n, i) { return n + i.pages.length; }, 0) + " detailed pages"));
      add(box, add(el("p"), x(d.hub, "Open the ranked list on cainstudio.online →")));
      d.items.forEach(function (i) {
        var card = el("div", "row " + (i.built ? "ok" : ""));
        var head = add(el("div"), el("b", null, i.rank + ". " + i.name), document.createTextNode(i.built ? "  · " + i.pages.length + " pages" : "  · being upgraded"));
        add(card, head, el("div", null, i.line), el("div", "note", "Our own live check, 2026-11-02: " + i.own_check_2026_11_02));
        if (i.built) {
          if (i.description) card.appendChild(el("div", null, i.description));
          var links = el("p");
          i.pages.forEach(function (pg, k) {
            if (k) links.appendChild(document.createTextNode(" · "));
            links.appendChild(x(pg.path, pg.title));
          });
          card.appendChild(links);
        }
        box.appendChild(card);
      });
    }).catch(function (e) { box.textContent = "Could not load the list: " + e.message; });
  };

  // ----- The KEYSTONE Loop: detect -> act -> prove -> sign -> verify offline -----
  PAGES["keystone-loop"] = function () {
    view.appendChild(crumb([["The KEYSTONE Loop"]]));
    view.appendChild(h1("Detect. Act. Prove. Sign. Verify offline.", "The KEYSTONE Loop · live on CAIN-42"));
    view.appendChild(el("p", null, "A frontier model is a commodity; the closing loop is the moat. A deterministic detector finds a defect and grades it, a model proposes a patch, an independent sandboxed prover re-tests the original and the fixed file, and the record is Ed25519-signed and hash-chained so anyone can verify it without trusting us. The console below runs the real detector on the code you paste, and reads the last run the server actually signed."));
    view.appendChild(el("p", "note", "Stage 01 runs live here. Live model fixing is capped and may be switched off; when it is, the page says so and shows the last real run instead of inventing one. No signature on this page is simulated."));
    var host = el("div");
    host.setAttribute("data-keystone-loop", "");
    host.setAttribute("data-keystone-api", API);
    view.appendChild(host);
    function mountWhenReady() {
      if (window.CAINKeystoneLoop) { window.CAINKeystoneLoop.mount(host); return; }
      setTimeout(mountWhenReady, 120);
    }
    if (!document.getElementById("keystone-loop-script")) {
      var sc = document.createElement("script");
      sc.id = "keystone-loop-script";
      sc.src = "keystone-loop.js?v=1";
      sc.onload = mountWhenReady;
      document.head.appendChild(sc);
    } else {
      mountWhenReady();
    }
    view.appendChild(add(el("p"), x("/keystone-loop.html", "Open the full page on cainstudio.online →"),
      document.createTextNode(" · "), x("/keystone/runs/latest", "Latest signed record →"),
      document.createTextNode(" · "), x("/keystone/public-key", "Pinned public key →")));
    view.appendChild(el("p", "note", "Honest scope: the detector is heuristic and static; the prover proves the reference tests failed before and pass after, not that the patch is perfect; the verifier proves integrity, not correctness. There is no third-party audit of KEYSTONE."));
  };

  // ----- AETHER-33: governed agent memory, free preview until 2027-01-01 -----
  PAGES.aether33 = function () {
    view.appendChild(crumb([["AETHER-33"]]));
    view.appendChild(h1("AETHER-33: memory as a service", "New · CAIN-42 Memory · free until 1 January 2027"));
    view.appendChild(el("p", null, "Agent memory that cannot be talked into authority. Deterministic Okapi BM25 recall with no model and no network; instruction text quarantined at write time and withheld until a named human releases it; a per-tenant SHA-256 hash chain over every write with truncation detection; tombstoned deletes that erase content but keep the proof; lexical contradiction flags that are never silently resolved. Every view says grants_authority: false."));
    var facts = el("div", "panel"); add(facts, el("h3", null, "Free preview"));
    var entLine = el("div", "kv"); add(entLine, el("span", null, "entitlement"), el("b", null, "checking…")); facts.appendChild(entLine);
    kv(facts, [["requires a key", "no"], ["card", "no"], ["charge made", "no"],
      ["docs", "16 pages at cainstudio.online/aether33/docs"]]);
    view.appendChild(facts);

    J("/aether33/api/entitlement").then(function (d) {
      entLine.textContent = "";
      add(entLine, el("span", null, "free until"), el("b", null, d.free ? d.until.slice(0, 10) : "PREVIEW ENDED"));
    }).catch(function () { entLine.textContent = "entitlement unreachable"; });

    // measured numbers, straight from the report the site serves
    var mh = el("div", "sec-h"); add(mh, el("h2", null, "Measured on this host"), x("/aether33/docs/measured", "Full report →"));
    view.appendChild(mh);
    var mg = el("div", "cards"); view.appendChild(mg);
    J("/aether33/stress.json").then(function (r) {
      var w = r.write_latency_ms || {}, q = r.recall_latency_ms || {}, inv = r.invariants || {}, iso = r.isolation || {};
      [["write p50", w.p50 + " ms", w.count + " writes"], ["recall p50", q.p50 + " ms", q.count + " recalls"],
       ["invariants", inv.passed + "/" + inv.total, "machine-checkable"],
       ["isolation", iso.failures + " failures", "of " + iso.checks + " cross-tenant probes"]
      ].forEach(function (c) { var k = el("div", "card"); add(k, el("b", null, c[1]), el("span", null, c[0] + " · " + c[2])); mg.appendChild(k); });
      mg.appendChild(el("p", "note", r.scope));
    }).catch(function () { offline(mg, "the stress report"); });

    // the demo
    var dh = el("div", "sec-h"); add(dh, el("h2", null, "Run the 9-step demo")); view.appendChild(dh);
    var demo = el("div", "panel");
    demo.appendChild(el("p", "note", "Runs the real engine on a throwaway database: a sourced fact, a hostile memory, default recall withholding it, explicit recall showing it, a second tenant seeing nothing, a tombstone, a verified chain, and all 33 invariants. Nothing is pre-rendered."));
    var run = el("button", "go", "Run it"); run.type = "button"; demo.appendChild(run);
    var out = el("pre", "code"); out.hidden = true; demo.appendChild(out);
    run.onclick = function () {
      run.disabled = true; out.hidden = false; out.textContent = "running the real engine…";
      timed("POST", "/aether33/api/demo", {}).then(function (r) {
        var d = r.body || {};
        out.textContent = JSON.stringify(d, null, 2);
        run.disabled = false;
      });
    };
    view.appendChild(demo);

    // your own memories
    var mh2 = el("div", "sec-h"); add(mh2, el("h2", null, "Keep your own memories")); view.appendChild(mh2);
    var mine = el("div", "panel");
    var text = el("textarea"); text.placeholder = "the signing key is rotated every 90 days"; text.rows = 3;
    var src = el("input"); src.placeholder = "source (optional; blank → stored as unverified)";
    var q = el("input"); q.placeholder = "recall query, e.g. signing key rotation";
    var wbtn = el("button", "go", "Write it"); wbtn.type = "button";
    var sbtn = el("button", "go", "Search"); sbtn.type = "button";
    var out2 = el("pre", "code"); out2.hidden = true;
    mine.appendChild(el("p", "note", "Per-visitor, no account, no key. The visitor id lives in this browser's localStorage."));
    add(mine, text, src, wbtn, q, sbtn, out2);
    view.appendChild(mine);

    function visitor() {
      var v = "";
      try { v = localStorage.getItem("cain42.a33visitor") || ""; } catch (e) {}
      if (/^[a-f0-9]{16,64}$/.test(v)) return v;
      var b = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(b);
      v = Array.prototype.map.call(b, function (n) { return ("0" + n.toString(16)).slice(-2); }).join("");
      try { localStorage.setItem("cain42.a33visitor", v); } catch (e) {}
      return v;
    }
    function callA33(path, body) {
      var t0 = performance.now();
      return fetch(API + path, {
        method: "POST", credentials: "omit", cache: "no-store",
        headers: { "content-type": "application/json", "X-CAIN-Visitor": visitor() },
        body: JSON.stringify(body)
      }).then(function (r) {
        return r.json().catch(function () { return null; }).then(function (d) {
          return { status: r.status, body: d, ms: performance.now() - t0 };
        });
      });
    }
    wbtn.onclick = function () {
      if (!text.value.trim()) { out2.hidden = false; out2.textContent = "write some text first."; return; }
      wbtn.disabled = true; out2.hidden = false; out2.textContent = "writing…";
      callA33("/aether33/api/memories", { text: text.value, source: src.value || undefined, space: "huggingface" })
        .then(function (r) { out2.textContent = JSON.stringify(r.body, null, 2); wbtn.disabled = false; });
    };
    sbtn.onclick = function () {
      if (!q.value.trim()) { out2.hidden = false; out2.textContent = "type a query first."; return; }
      sbtn.disabled = true; out2.hidden = false; out2.textContent = "searching…";
      callA33("/aether33/api/search", { query: q.value, space: "huggingface", k: 5 })
        .then(function (r) { out2.textContent = JSON.stringify(r.body, null, 2); sbtn.disabled = false; });
    };

    var lh = el("div", "sec-h"); add(lh, el("h2", null, "Read the whole thing")); view.appendChild(lh);
    view.appendChild(el("p", null, "Sixteen pages cover the write path, BM25 recall, quarantine, provenance, deletion, contradiction, the authority firewall, tenant isolation, every one of the 33 invariants, agent integration, limits, the measured run, the free tier, and why Sparselogic is not a memory system. CAIN-42 is CAG-L5 governed autonomy with a live detect → act → probe → prove → sign loop; that is CAIN's own designation, not an SAE Level 5 claim."));
    view.appendChild(add(el("p"), x("/aether33/docs", "Documentation (16 pages) →"), document.createTextNode(" · "),
      x("/aether33/docs/invariants", "The 33 invariants →"), document.createTextNode(" · "),
      x("/aether33/docs/limits", "Limits →")));
  };

  // ----- architecture -----
  PAGES.architecture = function () {
    view.appendChild(crumb([["Architecture"]]));
    view.appendChild(h1("A Byzantine trust fabric", "Architecture"));
    view.appendChild(el("p", null, "CAIN-42 is the runtime trust and control infrastructure between autonomous AI systems and consequential real-world actions. No agent, node or software wrapper may vouch for itself: trust decisions and their evidence are verified and co-signed by an independent Byzantine fault-tolerant validator quorum. Security is a result of the fabric, not its definition; the seven moats run on top of it."));
    var svg = '<svg viewBox="0 0 640 250" width="100%" role="img" aria-label="Four PBFT replicas in four regions; a quorum of three commits"><defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stop-color="#39ff14"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs>' +
      '<rect x="230" y="95" width="180" height="60" rx="12" fill="#0b1020" stroke="url(#gg)" stroke-width="2"/><text x="320" y="122" fill="#e8ecf7" font-family="ui-monospace,Menlo,monospace" font-size="14" text-anchor="middle" font-weight="700">QUORUM 3 of 4</text><text x="320" y="142" fill="#9aa6c2" font-family="system-ui" font-size="12" text-anchor="middle">f = 1 may lie or crash</text>';
    [["ATL", 90, 50], ["LAX", 550, 50], ["MIA", 90, 200], ["SJC", 550, 200]].forEach(function (n) {
      svg += '<line x1="' + n[1] + '" y1="' + n[2] + '" x2="320" y2="125" stroke="#1b2442" stroke-width="2"/><circle cx="' + n[1] + '" cy="' + n[2] + '" r="30" fill="#070b16" stroke="#22d3ee" stroke-width="2"/><text x="' + n[1] + '" y="' + (n[2] + 5) + '" fill="#e8ecf7" font-family="ui-monospace,Menlo,monospace" font-size="13" text-anchor="middle" font-weight="700">' + n[0] + '</text>';
    });
    svg += "</svg>";
    var fig = el("div", "panel"); fig.innerHTML = svg; view.appendChild(fig);
    view.appendChild(el("p", "note", "Live membership and commits: the 🌐 Live PBFT cluster tool. Consensus co-signs; it never makes an unauthorized action authorized, overrides a policy denial or grants permission."));
    view.appendChild(a("#cluster", "▶ Watch the cluster commit", "cta p"));
    view.appendChild(el("h2", null, "The seven moats"));
    [["Trust state", "Who do we trust right now?", "Evidence-backed trust computation, with half-life decay and asymmetric recovery."],
     ["Security-context continuity", "Does authority survive every boundary?", "Identity and authority are carried across every hop, and can only narrow."],
     ["Trust graph", "How is everything connected?", "A relationship graph of agents, tools, data and delegations."],
     ["Execution provenance & attestation", "Can we prove what actually happened?", "Decisions bound to executions and their effects, signed and hash-chained."],
     ["Predictive trust & blast radius", "What could happen before we let it happen?", "Pre-execution analysis of what an action could reach."],
     ["Adversarial trust engine", "Can CAIN break its own stated trust properties?", "Continuous attack testing against CAIN-42's own stated properties."],
     ["Autonomous trust control loop", "Can verified experience change future trust?", "Monitor, detect, contain, recover, and update trust from evidence."]
    ].forEach(function (m, i) { var d = el("div", "moat"); add(d, el("div", "n", String(i + 1)), add(el("div"), el("h3", null, m[0]), el("p", null, m[1] + " " + m[2]))); view.appendChild(d); });
    view.appendChild(el("h2", null, "The trust loop"));
    var lp = el("div", "loop");
    "WHO AUTHORITY INTENT SECURITY-CONTEXT POLICY RISK TRUST PREDICTION DECISION ENFORCEMENT EXECUTION EFFECT EVIDENCE CAUSALITY COUNTERFACTUAL OUTCOME TRUST-UPDATE NEXT-DECISION".split(" ")
      .forEach(function (s, i) { if (i) lp.appendChild(el("i", null, "→")); lp.appendChild(el("span", null, s.replace(/-/g, " "))); });
    view.appendChild(lp);
    view.appendChild(el("h2", null, "Doctrines"));
    var ul = el("ul");
    ["NO AUTHORIZATION → NO EXECUTION.", "UNKNOWN and ERROR never become ALLOW or TRUSTED.", "No CAIN component may grant authority; every moat enforces its own boundary.",
     "Consensus cannot make an unauthorized action authorized.", "Attestation establishes workload claims; it does not authorize an action.", "Evidence is never deleted, only superseded.", "Trust is derived from evidence, never from a model's opinion."]
      .forEach(function (s) { ul.appendChild(el("li", null, s)); });
    view.appendChild(ul);
    view.appendChild(a("#decide", "▶ Watch one decision go through every stage", "cta p"));
  };

  // ----- developers -----
  PAGES.developers = function () {
    view.appendChild(crumb([["Developers"]]));
    view.appendChild(h1("Govern your first agent in five minutes", "Developer quickstart"));
    view.appendChild(el("p", null, "Every step below is also a button in this Space: the 🔑 tool makes the key, the 🤖 tool runs the loop. The commands are the same production routes those tools call."));
    var steps = [
      ["1 · Get a free API key", "No card. The 🔑 tool does this in one click and keeps the key only in your browser.", "curl -s -X POST " + API + "/subscribe/free/signup -H 'content-type: application/json' -d '{}'\nexport CAIN_API_KEY=...   # the api_key from the answer", "key"],
      ["2 · Give your agent its own key", "An agent key can ask for decisions but cannot approve its own actions.", "curl -s -X POST " + API + "/fabric/agent-keys \\\n  -H \"X-API-Key: $CAIN_API_KEY\" -H 'content-type: application/json' \\\n  -d '{\"name\": \"support-bot\"}'\nexport CAIN_AGENT_KEY=...   # the agent_key from the answer", "govern"],
      ["3 · Ask before every action", "Send the action your agent wants to take. The answer is the verdict, every stage's own verdict, and an approval id when a person must decide.", "curl -s -X POST " + API + "/fabric/decisions \\\n  -H \"X-API-Key: $CAIN_AGENT_KEY\" -H 'content-type: application/json' \\\n  -d '{\"path\": \"/tools/send_email\", \"agent_id\": \"support-bot\",\n       \"payload\": {\"to\": \"customer@example.com\", \"subject\": \"Your refund\"}}'", "govern"],
      ["4 · Gate it in Python", "Run the tool only when CAIN-42 answers ALLOWED. Anything else, including an error or no answer, means do not run.",
       "import os, requests\n\nCAIN = \"" + API + "\"\n\ndef governed(path, payload, agent=\"support-bot\"):\n    try:\n        r = requests.post(CAIN + \"/fabric/decisions\", timeout=10,\n                          headers={\"X-API-Key\": os.environ[\"CAIN_AGENT_KEY\"]},\n                          json={\"path\": path, \"payload\": payload, \"agent_id\": agent})\n        d = r.json() if r.ok else {}\n    except requests.RequestException:\n        d = {}\n    if d.get(\"verdict\") != \"ALLOWED\":          # UNKNOWN and ERROR never become ALLOW\n        raise PermissionError(d.get(\"verdict\", \"NO_DECISION\"))\n    return d\n\ngoverned(\"/tools/send_email\", {\"to\": \"customer@example.com\"})\n# ... only now send the email", "decide"],
      ["5 · Co-sign evidence through the quorum", "Hash anything; the live 4-replica PBFT cluster commits the digest and returns a quorum certificate anyone can verify offline.", "DIGEST=$(printf 'my evidence' | sha256sum | cut -d' ' -f1)\ncurl -s -X POST " + API + "/api/v1/quorum/notarize \\\n  -H \"X-API-Key: $CAIN_API_KEY\" -H 'content-type: application/json' \\\n  -d \"{\\\"digest\\\": \\\"$DIGEST\\\"}\"", "notarize"],
      ["6 · Check any of the 105 services", "Each hosted service publishes its own OpenAPI definition behind the same key.", "curl -s " + API + "/catalog | head -c 600\ncurl -s " + API + "/a2a-guard/openapi.json -H \"X-API-Key: $CAIN_API_KEY\"", "services"]
    ];
    steps.forEach(function (s) { var p = el("div", "panel"); p.style.margin = "12px 0"; add(p, el("h3", null, s[0]), el("p", "note", s[1]), code(s[2]), a("#" + s[3], "▶ Do this step here: " + TOOLNAME[s[3]], "cta s")); view.appendChild(p); });
    view.appendChild(el("h2", null, "Reference"));
    var g = el("div", "g");
    [["/docs/quickstart", "Quickstart", "The same loop, step by step."], ["/docs", "Docs", "Concepts, SDKs, recipes."], ["/explore/api", "API reference", "Every route, with examples."], ["/explore/recipes", "Recipes", "Framework-by-framework."], ["/fabric/try", "Try the pipeline", "Scenario list for the public pipeline demo."], ["/pricing", "Plans", "Free tier and paid plans."]]
      .forEach(function (r) { var t = x(r[0], null, "t"); add(t, el("h3", null, r[1]), el("span", null, r[2])); g.appendChild(t); });
    view.appendChild(g);
  };

  // ----- evidence -----
  PAGES.evidence = function () {
    view.appendChild(crumb([["Evidence"]]));
    view.appendChild(h1("Don't trust it. Check it.", "Evidence & verification"));
    view.appendChild(el("p", null, "Everything CAIN-42 signs can be re-checked without trusting CAIN-42: the public node keys, the hash-chained self-check, the signed KEYSTONE ledger and the published proof bundles. The live readings below come from production as this page opens."));
    var g = el("div", "detail"), left = el("div"), right = el("div"); add(g, left, right); view.appendChild(g);
    var keys = el("div", "panel"); add(keys, el("h3", null, "Public Ed25519 node keys · both clusters")); left.appendChild(keys);
    timed("GET", "/.well-known/cain-keys.json").then(function (r) {
      var d = r.body || {};
      if (d.active_cluster_id) {
        keys.appendChild(el("p", "note", "Pick the cluster that signed the certificate you are checking. The plain endpoint defaults to " +
          (d.cluster_id || "?") + "; the active quorum co-signing cluster is " + d.active_cluster_id + ". Either can be fetched directly with ?cluster=<id>."));
      }
      var clusters = (d.clusters && d.clusters.length) ? d.clusters : [{ cluster_id: d.cluster_id, role: "primary", reachable_nodes: d.reachable_nodes, count: d.count, source: d.source, keys: d.keys }];
      clusters.forEach(function (c) {
        var t = el("div", null, (c.cluster_id || "?") + (c.role ? " · " + c.role : ""));
        t.style.cssText = "color:#9fe8ff;font-weight:700;margin:10px 0 4px";
        keys.appendChild(t);
        kv(keys, [["reachable", c.reachable_nodes == null ? "unknown" : c.reachable_nodes + " of " + (c.count || 0), c.reachable_nodes == null ? "hold" : (c.reachable_nodes === c.count ? "good" : "hold")],
                  ["key source", c.source || "—"]]);
        (c.keys || []).forEach(function (k) { kv(keys, [[k.node_id + " · " + k.region, clip(k.public_key_b64, 24)]]); });
      });
    });
    var sc = el("div", "panel"); sc.style.marginTop = "12px"; add(sc, el("h3", null, "42-second self-check · live")); left.appendChild(sc);
    timed("GET", "/evidence/keystone-codebase-scan-live.json").then(function (r) {
      var d = r.body || {}, gr = d.grades || {};
      kv(sc, [["check #", d.tick_n], ["files tracked", d.files_tracked], ["REAL / PARTIAL / STUB", (gr.REAL || 0) + " / " + (gr.PARTIAL || 0) + " / " + (gr.STUB || 0)], ["last checked", (d.last_checked_at || "").replace("T", " ")], ["chain head", clip(d.chain_head, 26)], ["running since", (d.first_tick_at || "").replace("T", " ")]]);
      sc.appendChild(a("#selfcheck", "▶ Recompute the SHA-256 chain in your browser", "cta s"));
    });
    var ks = el("div", "panel"); ks.style.marginTop = "12px"; add(ks, el("h3", null, "Signed KEYSTONE ledger · integrity")); left.appendChild(ks);
    timed("GET", "/api/v1/ledgers/keystone/verify").then(function (r) {
      var d = r.body || {}, recs = d.results || [], last = recs.length ? recs[recs.length - 1] : null;
      var days = last && last.at ? Math.floor((Date.now() - Date.parse(last.at)) / 86400000) : null;
      kv(ks, [
        ["HTTP", r.status, r.status === 200 ? "good" : "hold"],
        ["chain valid", d.valid === true ? "yes" : "no", d.valid === true ? "good" : "hold"],
        ["signed records", d.records != null ? d.records : recs.length],
        ["last signed run", last && last.at ? String(last.at).replace("T", " ").replace("Z", " UTC") : "none"],
        ["age", days == null ? "—" : days + " day(s) ago", days == null ? "hold" : (days > 7 ? "hold" : "good")],
        ["latest verdict", last && last.verdict ? String(last.verdict).replace(/_/g, " ") : "—"],
        ["broken at", d.broken_at == null ? "none" : d.broken_at, d.broken_at == null ? "good" : "hold"]
      ]);
      ks.appendChild(el("p", "note", "Valid means these records are intact and hash-chained; it does not mean a run happened today. " +
        "A new record is appended only when a KEYSTONE run is signed, so the age above is part of the evidence, not a defect."));
    });
    var vc = el("div", "panel"); add(vc, el("h3", null, "Verify on your own machine"));
    add(vc, el("p", "note", "The Verification Center hosts the auditor kit and the clean-room verifiers; they import no CAIN-42 code and check signatures against the pinned keys."),
      x("/verification-center/", "Verification Center →", "cta p"), x("https://clawx.click/", "clawx.click evidence →", "cta s"));
    right.appendChild(vc);
    var bl = el("div", "panel"); bl.style.marginTop = "12px"; add(bl, el("h3", null, "Published evidence bundles")); right.appendChild(bl);
    var blist = el("div"); bl.appendChild(blist); blist.appendChild(el("p", "note", "loading…"));
    library().then(function (d) {
      blist.textContent = "";
      (d.bundles || []).slice().reverse().slice(0, 40).forEach(function (b) { var l = a("#/bundle/" + b[0], clip(b[1] && b[1].length > 4 ? b[1] : b[0], 70)); l.style.display = "block"; l.style.padding = "3px 0"; l.style.fontSize = "13.5px"; blist.appendChild(l); });
      blist.appendChild(el("p", "note", (d.bundles || []).length + " bundles in the library index."));
    }).catch(function () { blist.textContent = "Could not load the bundle list."; });
  };

  // ----- integrations -----
  PAGES.integrations = function () {
    view.appendChild(crumb([["Integrations"]]));
    view.appendChild(h1("Works with your stack", "Integrations"));
    view.appendChild(el("p", null, "CAIN-42 sits on the execution channel, so it works with whatever framework your agent uses: wrap the tool call, ask for a decision, run only on ALLOWED."));
    [["Agent frameworks", ["LangGraph", "CrewAI", "AutoGen", "OpenAI Agents SDK", "Claude Agent SDK", "Google ADK", "Pydantic AI", "LlamaIndex"]],
     ["Protocols", ["MCP (MCPGate in front of MCP servers)", "A2A agent cards", "OpenTelemetry gen_ai"]],
     ["LLM gateways", ["LiteLLM guardrail", "Portkey guardrail"]],
     ["SIEM & observability", ["Splunk", "Datadog", "Microsoft Sentinel", "Cortex XSIAM", "IBM QRadar (LEEF)", "ArcSight (CEF)", "any OTLP backend"]],
     ["Alerting & ITSM", ["PagerDuty", "Slack", "Microsoft Teams", "ServiceNow", "Jira"]],
     ["Identity", ["Okta", "Microsoft Entra ID", "Google", "Auth0", "Hugging Face sign-in"]],
     ["Deployment", ["Hosted (cainstudio.online)", "MCPGate Kubernetes appliance (Helm)", "Air-gapped / sovereign"]]
    ].forEach(function (grp) { view.appendChild(el("h2", null, grp[0])); var c = el("div", "chips"); grp[1].forEach(function (n) { c.appendChild(el("span", "chip", n)); }); view.appendChild(c); });
    view.appendChild(x("/docs", "Integration docs on cainstudio.online →", "cta p"));
    view.appendChild(a("#/developers", "Developer quickstart", "cta s"));
  };

  // ----- about -----
  // ----- every product from the LinkedIn posts: live attack/safe buttons + buy (linkedin-products.js) -----
  PAGES.linkedin = function () {
    view.appendChild(crumb([["LinkedIn products"]]));
    view.appendChild(h1("Every product from our LinkedIn posts, live", "Test it, then buy it"));
    view.appendChild(el("p", null, "Each card calls that product's real engine on cainstudio.online when you press a button. Nothing runs until you press. The red button sends the attack from the post, the green one a safe lookalike, and you can edit the JSON to try your own input. Verdicts are deterministic (no LLM judge), and Copy curl gives you the same call for your terminal."));
    var off = el("div", "sx");
    off.innerHTML = "<h3 style='margin:0 0 6px'>AI Agent Security Audit: fixed fee, signed report</h3>" +
      "<p style='margin:0 0 8px'>We run your agent code, MCP tools and skills through these same scanners. Ranked findings, each with the input that reproduces it, plus an Ed25519-signed evidence bundle you verify offline with a verifier that contains none of our code.</p>" +
      "<ul style='margin:0 0 12px;padding-left:18px'><li><span style='font-weight:700'>Scan: $5,000</span>, 5 business days</li><li><span style='font-weight:700'>Scan + Red-Team: $15,000</span>, 10 business days</li><li><span style='font-weight:700'>Scan + Red-Team + Remediation: $25,000</span>, 15 business days</li></ul>" +
      "<a href='mailto:firmeai2026@gmail.com?subject=AI%20agent%20audit' style='background:#4f7cff;color:#fff;padding:7px 12px;border-radius:9px;font-weight:600;text-decoration:none'>Book the free 30-minute scoping call</a>";
    view.appendChild(off);
    var n13 = el("div", "sx");
    n13.innerHTML = "<h3 style='margin:0 0 6px'>🆕 New on Oct 30: thirteen more products</h3>" +
      "<p style='margin:0'>MCP Attestor, Payment Mandate Guard, Browser Agent Firewall, Agent Autonomy Lease, Self-Modification Firewall, Data-Exfiltration Killswitch, Memory Authority Firewall, Swarm Collusion Defense, Capability Lease, ARGUS Behavioral Envelope, ATLAS Transaction Assurance, PQC Hybrid Signing and the EU AI Act / ISO 42001 Evidence Notary. " +
      "Each one was run live against production on Oct 30; the script and every reply are in the " +
      "<a href='https://cainstudio.online/evidence/linkedin-products-2026-10-30/' target='_blank' rel='noopener'>Oct 30 evidence bundle</a> (14/14 checks). " +
      "The $500 pilot button sits at the top of every card.</p>";
    view.appendChild(n13);
    var nw = el("div", "sx");
    nw.innerHTML = "<h3 style='margin:0 0 6px'>🆕 New on Oct 29: twelve more products</h3>" +
      "<p style='margin:0'>Supply-Chain Guard, Agent-ID, A2A Guard, Action Firewall, Content Provenance, TEE Verifier, Shadow AI Scanner, Crypto Audit, EU AI Act Classifier, Contamination Scanner, Trust State Engine and CainDrift are the first cards below. " +
      "Each was checked live on Oct 29 with cases it had never seen; every case and recorded result is in the " +
      "<a href='https://cainstudio.online/verification-center/#product-checks' target='_blank' rel='noopener'>verification center</a> " +
      "(<a href='https://cainstudio.online/evidence/linkedin-products-2026-10-29/' target='_blank' rel='noopener'>evidence files</a>). " +
      "The $500 pilot button sits at the top of every card.</p>";
    view.appendChild(nw);
    var box = el("div"); box.style.marginTop = "16px"; view.appendChild(box);
    if (window.CAIN_LP_MOUNT) window.CAIN_LP_MOUNT(box, API);
    else box.appendChild(el("p", "note", "The demo script did not load. Open https://cainstudio.online/#linkedin-products instead."));
  };

  PAGES.about = function () {
    view.appendChild(crumb([["About"]]));
    view.appendChild(h1("FIRME AI CORPORATION", "About"));
    view.appendChild(el("p", null, "CAIN-42 is built by FIRME AI CORPORATION, a California corporation, by a three-person team: Vicente Fernando Noriega (founder) and his two co-founders."));
    var g = el("div", "g");
    [["mailto:firmeai2026@gmail.com", "✉️ Talk to the team", "firmeai2026@gmail.com"], ["https://cainstudio.online/signup", "🔑 Start free", "No card; the full platform to evaluate."], ["https://cainstudio.online/pricing", "💳 Plans", "Free tier and paid plans."], ["https://cainstudio.online/cain-42.html", "🗺️ Everything on one page", "The whole platform on cainstudio.online."]]
      .forEach(function (c) { var t = /^mailto/.test(c[0]) ? a(c[0], null, "t") : x(c[0], null, "t"); add(t, el("h3", null, c[1]), el("span", null, c[2])); g.appendChild(t); });
    view.appendChild(g);
  };


  // ----- every page of the three sites (the library index) -----
  var KIND = { i: "Invariant", c: "Signed claim", f: "Test family", r: "Recipe", p: "Product page", s: "Service page", n: "Topic", b: "Evidence bundle", l: "Invariant list", x: "Index" };
  function pageUrl(p, idx) {
    var u = p[1];
    if (typeof u !== "string") u = "/explore/" + idx.bundles[u[0]][0] + (p[3] === "i" ? "/invariants/" : "/claims/") + encodeURIComponent(u[1]);
    return u;
  }
  function pageCard(p, idx) {
    var u = pageUrl(p, idx), n = idx.pages.indexOf(p);
    var c = a(p[3] === "b" && /^\/explore\//.test(u) ? "#/bundle/" + u.split("/")[2] : "#/page/" + n, null, "card");
    add(c, el("small", null, (KIND[p[3]] || "Page") + " · cainstudio.online"), el("b", null, clip(p[0], 120)), el("span", null, u));
    return c;
  }
  PAGES.library = function () {
    library().then(function (idx) {
      listPage({ title: "Every page of the three sites", kicker: "Library · " + (idx.pages_total || idx.pages.length).toLocaleString() + " pages, read live from cainstudio.online/cain-library-index.json",
        intro: "Every product page, hosted service, recipe, evidence bundle, signed claim, invariant and test family published on cainstudio.online, mcpgate.online and clawx.click. Each card opens the real page.",
        placeholder: "Search every page, e.g. quorum certificate, LangGraph, memory…",
        load: function () { return Promise.resolve(idx.pages.filter(function (p) { return Array.isArray(p) && p[1] != null; })); },
        facet: function (p) { return KIND[p[3]] || "Page"; },
        hay: function (p) { return norm(p[0] + " " + (typeof p[1] === "string" ? p[1] : p[1][1])); },
        card: function (p) { return pageCard(p, idx); } });
    }).catch(function () { offline(view, "the page library"); });
  };


  // ----- one evidence bundle: its signed claims and invariants -----
  PAGES.bundle = function (slug) {
    library().then(function (idx) {
      var bi = -1; idx.bundles.forEach(function (b, i) { if (b[0] === slug) bi = i; });
      if (bi < 0) return notFound("evidence bundle " + slug);
      var b = idx.bundles[bi], items = idx.pages.filter(function (p) { return Array.isArray(p) && Array.isArray(p[1]) && p[1][0] === bi; });
      var claims = items.filter(function (p) { return p[3] === "c"; }), invs = items.filter(function (p) { return p[3] === "i"; });
      view.appendChild(crumb([["Evidence", "#/evidence"], [slug]]));
      view.appendChild(h1(b[1] && b[1].length > 4 ? b[1] : slug, "Evidence bundle · " + slug));
      view.appendChild(el("p", null, "A published CAIN-42 evidence bundle: " + claims.length + " signed claims and " + invs.length + " invariants, each with its own page on cainstudio.online. Re-check them offline with the clean-room verifiers in the Verification Center."));
      add(view, x("/explore/" + slug, "Open the bundle on cainstudio.online →", "cta p"), x("/verification-center/", "Verification Center", "cta s"));
      [["Signed claims", claims], ["Invariants", invs]].forEach(function (grp) {
        if (!grp[1].length) return;
        view.appendChild(el("h2", null, grp[0] + " · " + grp[1].length));
        var g = el("div", "cards"); grp[1].slice(0, 120).forEach(function (p) { g.appendChild(pageCard(p, idx)); }); view.appendChild(g);
        if (grp[1].length > 120) view.appendChild(x("/explore/" + slug, "All " + grp[1].length + " on cainstudio.online →", "cta s"));
      });
      if (!items.length) view.appendChild(el("p", "note", "This bundle's files are listed on its page on cainstudio.online."));
    }).catch(function () { offline(view, "the evidence bundle"); });
  };
  // ----- any one page of the three sites -----
  PAGES.page = function (n) {
    library().then(function (idx) {
      var p = idx.pages[+n];
      if (!Array.isArray(p) || p[1] == null) return notFound("page " + n);
      var u = pageUrl(p, idx);
      view.appendChild(crumb([["Every page", "#/library"], [KIND[p[3]] || "Page"]]));
      view.appendChild(h1(p[0], (KIND[p[3]] || "Page") + " · cainstudio.online"));
      add(view, tryBtn(p[0]), x(u, "Open the page →", "cta s"));
      if (Array.isArray(p[1])) view.appendChild(a("#/bundle/" + idx.bundles[p[1][0]][0], "Its evidence bundle", "cta s"));
      var words = norm(p[0]).split(" ").filter(function (w) { return w.length > 3; }).slice(0, 3);
      if (words.length) view.appendChild(a("#/search/" + encodeURIComponent(words.join(" ")), "Related across CAIN-42", "cta s"));
      var facts = el("div", "panel"); facts.style.marginTop = "18px"; add(facts, el("h3", null, "Facts"));
      kv(facts, [["kind", KIND[p[3]] || "page"], ["address", u], ["index entry", "#" + n + " of " + idx.pages.length]]);
      view.appendChild(facts);
    }).catch(function () { offline(view, "the page library"); });
  };

  // ----- search across everything -----
  PAGES.search = function (q) {
    q = decodeURIComponent(q || "");
    document.getElementById("q").value = q;
    view.appendChild(crumb([["Search"]]));
    view.appendChild(h1("Results for “" + q + "”", "Search everything"));
    var box = skel(6); view.appendChild(box);
    var words = norm(q).split(" ").filter(Boolean);
    var any = false;   // no result for all the words: fall back to any of them
    function hit(h) { return words.length && (any ? words.some(function (w) { return w.length > 2 && h.indexOf(w) >= 0; }) : words.every(function (w) { return h.indexOf(w) >= 0; })); }
    Promise.all([products().catch(function () { return { items: [] }; }), top100().catch(function () { return { products: [] }; }), catalog().catch(function () { return { services: [] }; }), atlas().catch(function () { return { entries: [] }; }), library().catch(function () { return { pages: [] }; })])
      .then(function draw(r) {
        if (!any && words.length > 1) {
          var none = !KS.some(function (k) { return hit(norm(k.name + " " + k.what)); }) && !r[0].items.some(function (p) { return hit(norm(p.name + " " + p.desc + " " + p.id)); })
            && !r[2].services.some(function (s) { return hit(norm(s.slug + " " + s.description)); }) && !(r[4].pages || []).some(function (p) { return Array.isArray(p) && typeof p[1] === "string" && hit(norm(p[0] + " " + p[1])); });
          if (none) { any = true; view.appendChild(el("p", "note", "No page has every word; showing pages with any of them.")); }
        }
        box.remove();
        var ks = KS.filter(function (k) { return hit(norm(k.name + " " + k.what)); });
        var sets = [["KEYSTONE engines", ks, ksCard],
          ["Products", r[0].items.filter(function (p) { return hit(norm(p.name + " " + p.desc + " " + p.id)); }), prodCard],
          ["Top 100+", r[1].products.filter(function (p) { return hit(norm(p.name + " " + p.summary)); }), topCard],
          ["Services", r[2].services.filter(function (s) { return hit(norm(s.slug + " " + s.description)); }), svcCard],
          ["Inventions", r[3].entries.filter(function (v) { return hit(norm(v.t + " " + v.id + " " + v.d)); }), invCard]];
        var pages = (r[4].pages || []).filter(function (p) { return Array.isArray(p) && p[1] != null && hit(norm(p[0] + " " + (typeof p[1] === "string" ? p[1] : p[1][1]))); });
        var total = 0;
        sets.forEach(function (s) {
          if (!s[1].length) return; total += s[1].length;
          view.appendChild(el("h2", null, s[0] + " · " + s[1].length));
          var g = el("div", "cards"); s[1].slice(0, 12).forEach(function (it) { g.appendChild(s[2](it)); }); view.appendChild(g);
        });
        if (pages.length) {
          total += pages.length; view.appendChild(el("h2", null, "Pages on the three sites · " + pages.length));
          var g = el("div", "cards"); pages.slice(0, 24).forEach(function (p) { g.appendChild(pageCard(p, r[4])); }); view.appendChild(g);
          if (pages.length > 24) view.appendChild(a("#/library", "All " + pages.length + " matching pages in the library →", "cta s"));
        }
        if (!total) view.appendChild(el("div", "empty", "Nothing matches “" + q + "”. Try one word, e.g. MCP, quorum, memory, approval."));
      });
  };

  // ----- deep links from the three homepages: #/find/<product name> -----
  PAGES.find = function (arg) {
    var qi = (arg || "").indexOf("?"), params = new URLSearchParams(qi >= 0 ? arg.slice(qi + 1) : "");
    var name = decodeURIComponent(qi >= 0 ? arg.slice(0, qi) : arg || ""), desc = params.get("d") || "", from = params.get("u") || "";
    var n = norm(name).replace(/\b(live|engine|caution)\b/g, "").replace(/\s+/g, " ").trim();
    function words(t) { return norm(t).replace(/\b(cain|cain42|the|and|for|of|a|an|to|with|in|on|by|any)\b/g, " ").split(" ").filter(function (w) { return w.length > 1 && !/^\d+$/.test(w); }); }
    function score(target) { var want = words(n), have = words(target); if (!want.length || !have.length) return 0;
      var hit = want.filter(function (w) { return have.indexOf(w) >= 0; }).length; return hit / Math.max(want.length, have.length) * 0.5 + hit / want.length * 0.5; }
    Promise.all([products().catch(function () { return { items: [] }; }), top100().catch(function () { return { products: [] }; }), catalog().catch(function () { return { services: [] }; }), library().catch(function () { return { pages: [], bundles: [] }; })]).then(function (r) {
      var idx = r[3];
      var ks = KS.filter(function (k) { var kn = norm(k.name); return kn === n || (n.length > 3 && kn.indexOf(n) >= 0) || n.indexOf(kn) >= 0; })
        .sort(function (m, o) { return norm(o.name).length - norm(m.name).length; })[0];
      if (ks) return go("#/keystone/" + ks.id);
      var tid = Object.keys(TOOLNAME).filter(function (id) { return norm(TOOLNAME[id]) === n; })[0];
      if (tid) { location.hash = "#" + tid; return; }
      // an evolution or evidence card names its bundle slug
      var slug = (name.match(/[a-z0-9]+(?:-[a-z0-9]+)*-20\d\d-\d\d-\d\d(?:-r\d+)?/) || [])[0];
      if (slug && (idx.bundles || []).some(function (b) { return b[0] === slug; })) return go("#/bundle/" + slug);
      if (slug) { var sp = -1; (idx.pages || []).forEach(function (p, i) { if (sp < 0 && Array.isArray(p) && typeof p[1] === "string" && p[1].indexOf(slug) >= 0) sp = i; }); if (sp >= 0) return go("#/page/" + sp); }
      var exact = r[0].items.filter(function (p) { return norm(p.name) === n; })[0];
      if (exact) return go("#/product/" + exact.id);
      var t = r[1].products.filter(function (p) { return norm(p.name) === n; })[0];
      if (t) return go("#/top100/" + t.slug);
      var s = r[2].services.filter(function (y) { return norm(y.slug) === n.replace(/ /g, "-") || norm(y.slug) === n || norm(y.slug) === n.replace(/ /g, ""); })[0];
      if (s) return go("#/service/" + s.slug);
      var lp = -1; (idx.pages || []).forEach(function (p, i) { if (lp < 0 && Array.isArray(p) && norm(p[0]) === n) lp = i; });
      if (lp >= 0) return go("#/page/" + lp);
      // otherwise the closest name across products, the Top 100+, services and the site's own pages
      var best = null, top = 0;
      function consider(text, h) { var sc = score(text); if (sc > top) { top = sc; best = h; } }
      r[0].items.forEach(function (p) { consider(p.name, "#/product/" + p.id); });
      r[1].products.forEach(function (p) { consider(p.name, "#/top100/" + p.slug); });
      r[2].services.forEach(function (y) { consider(y.slug.replace(/-/g, " "), "#/service/" + y.slug); });
      (idx.pages || []).forEach(function (p, i) { if (Array.isArray(p) && "psrbnx".indexOf(p[3]) >= 0) consider(p[0], "#/page/" + i); });
      if (best && top >= 0.7) return go(best);
      if (from && /^https:\/\/(cainstudio\.online|mcpgate\.online|clawx\.click)\//.test(from)) return cardPage(name, desc, from, best && top >= 0.4 ? best : null);
      if (best && top >= 0.55) return go(best);
      go("#/search/" + encodeURIComponent(name));
    });
  };

  // A product that is on a homepage but in no published catalog: its page here is built from that homepage card.
  function cardPage(name, desc, from, near) {
    var host = from.split("/")[2]; document.title = name + " · CAIN-42";
    view.appendChild(crumb([["Products", "#/products"], [name]]));
    view.appendChild(h1(name, "CAIN-42 · on " + host));
    if (desc) view.appendChild(el("p", null, desc));
    add(view, tryBtn(name + " " + desc), a(from + (from.indexOf("?") < 0 && from.indexOf("#") < 0 ? "?" + UTM : ""), "Open it on " + host + " →", "cta s"), a("#key", "🔑 Free API key", "cta s"));
    if (near) view.appendChild(a(near, "The closest catalog entry", "cta s"));
    var how = el("div", "panel"); how.style.marginTop = "18px"; add(how, el("h3", null, "Use it from your code"));
    how.appendChild(el("p", "note", "Everything on the three sites is reached with one API key and governed by the same decision path: ask before the action, run only on ALLOWED."));
    how.appendChild(code("curl -s -X POST " + API + "/fabric/decisions \\\n  -H \"X-API-Key: $CAIN_API_KEY\" -H 'content-type: application/json' \\\n  -d '{\"path\": \"/tools/your_tool\", \"agent_id\": \"my-agent\", \"payload\": {}}'"));
    view.appendChild(how);
    var rel = el("div"); view.appendChild(rel);
    var w = norm(name).split(" ").filter(function (x) { return x.length > 3 && x !== "cain"; });
    if (!w.length) return;
    Promise.all([products().catch(function () { return { items: [] }; }), library().catch(function () { return { pages: [] }; })]).then(function (r) {
      function sc(t) { t = norm(t); return w.filter(function (x) { return t.indexOf(x) >= 0; }).length; }
      var ps = r[0].items.map(function (p) { return [sc(p.name + " " + p.desc), p]; }).filter(function (z) { return z[0]; }).sort(function (m, n) { return n[0] - m[0]; }).slice(0, 6);
      var pg = (r[1].pages || []).filter(function (p) { return Array.isArray(p) && p[1] != null; }).map(function (p) { return [sc(p[0]), p]; }).filter(function (z) { return z[0]; }).sort(function (m, n) { return n[0] - m[0]; }).slice(0, 9);
      if (ps.length) { rel.appendChild(el("h2", null, "Related products")); var g = el("div", "cards"); ps.forEach(function (z) { g.appendChild(prodCard(z[1])); }); rel.appendChild(g); }
      if (pg.length) { rel.appendChild(el("h2", null, "Related pages")); var g2 = el("div", "cards"); pg.forEach(function (z) { g2.appendChild(pageCard(z[1], r[1])); }); rel.appendChild(g2); }
    });
  }
  function go(h) { try { history.replaceState(null, "", h); } catch (e) { location.hash = h; return; } route(); }

  function notFound(what) {
    view.appendChild(crumb([["Not found"]]));
    view.appendChild(h1("Not found", "404"));
    view.appendChild(el("p", null, "There is no " + what + " in the live catalog. It may have been renamed."));
    view.appendChild(a("#/search/" + encodeURIComponent(String(what).split(" ").pop()), "Search for it", "cta p"));
  }

  // ---------- CAIN Studio Suite: the products imported from the San Jose node, each called live ----------
  var suite = function () { return J("/suite/catalog.json"); };
  function suiteCard(p) {
    var c = a("#/suite/" + encodeURIComponent(p.product), null, "card");
    var st = el("span"); st.appendChild(el("i", "pill " + (p.demo ? "live" : ""), p.demo ? "● LIVE CALL" : "LISTED"));
    if (window.CAIN42W) st.appendChild(CAIN42W.badge("suite", p.product));
    add(c, el("small", null, "CAIN Studio Suite · " + p.operation_count + " operations"), el("b", null, p.title), el("span", null, clip(p.description, 150)), st);
    return c;
  }
  PAGES.suite = function () {
    listPage({ title: "CAIN Studio Suite", kicker: "Suite · read live from cainstudio.online/suite/catalog.json",
      intro: "The products moved from our San Jose node to the production host in Atlanta. Each one is listed only if it started cleanly in a sandbox and a real call to it worked. Open one to call it live from your browser. Each product runs on demand in its own sandbox with no outbound network, so the first call can take a few seconds while it starts.",
      placeholder: "Search the suite, e.g. agent, audit, memory…",
      load: function () { return suite().then(function (d) { return d.products; }); },
      facet: function (p) { return p.demo ? (p.demo.method === "POST" ? "POST demo" : "GET demo") : "no demo"; },
      hay: function (p) { return norm(p.title + " " + p.product + " " + p.description + " " + p.operations.map(function (o) { return o.path + " " + (o.summary || ""); }).join(" ")); }, card: suiteCard });
    var bar = view.querySelector(".bar"); if (bar) view.insertBefore(suiteAIPanel(), bar);
  };

  // ---------- in-browser AI over the suite (suite-ai.js: Transformers.js + all-MiniLM-L6-v2, nothing leaves the browser) ----------
  var suiteAI = null;
  function AI() { if (!suiteAI) { suiteAI = import("./suite-ai.js"); suiteAI.catch(function () { suiteAI = null; }); } return suiteAI; }
  function aiIndex(status) {
    return Promise.all([AI(), suite()]).then(function (r) {
      return r[0].index(r[1].products, r[1].generated_at, function (s) { status.textContent = s; }).then(function (info) { return { m: r[0], d: r[1], info: info }; });
    });
  }
  function suiteAIPanel() {
    var box = el("div", "panel"); box.style.margin = "14px 0";
    add(box, el("h3", null, "🧠 Ask the suite in plain English: AI running in your browser"));
    box.appendChild(el("p", "note", "Describe what you need and a sentence-embedding model (all-MiniLM-L6-v2 via Transformers.js, on WebGPU when your browser has it, WebAssembly otherwise) ranks every live product by meaning, not keywords. It runs on your device: your question is not sent anywhere. The first run downloads about 23 MB of model weights from the Hugging Face Hub, then your browser caches them."));
    var stats = el("p", "note"); box.appendChild(stats);
    suite().then(function (d) { stats.textContent = d.count + " products live · " + d.candidates + " product-specific candidates · " + d.templates_excluded + " generator-template copies left out · listing generated " + d.generated_at; });
    var line = el("div", "bar"), q = el("input"), go = el("button", "cta p", "✨ Search with AI"); q.type = "search"; go.type = "button";
    q.placeholder = "e.g. stop an agent from leaking customer data, or audit a smart contract"; q.setAttribute("aria-label", "Ask the suite"); q.style.flex = "1";
    add(line, q, go); box.appendChild(line);
    var status = el("p", "note"), res = el("div", "cards"), mapBtn = el("button", "chip", "🗺️ Show the semantic map of the suite"); mapBtn.type = "button";
    var canvas = el("canvas"); canvas.hidden = true; canvas.style.cssText = "width:100%;height:420px;border-radius:12px;margin-top:10px;background:rgba(127,127,127,.06);cursor:crosshair";
    var tip = el("p", "note");
    add(box, status, res, mapBtn, canvas, tip);
    function run() {
      var text = q.value.trim(); if (!text) { q.focus(); return; }
      go.disabled = true; res.textContent = "";
      aiIndex(status).then(function (x) {
        status.textContent = "Ranking with " + x.info.device.toUpperCase() + "…";
        var t0 = performance.now();
        return x.m.search(text, 12).then(function (hits) {
          status.textContent = "Top " + hits.length + " of " + x.info.count + " by meaning, computed on your device (" + x.info.device + ") in " + Math.round(performance.now() - t0) + " ms.";
          var by = {}; x.d.products.forEach(function (p) { by[p.product] = p; });
          hits.forEach(function (h) { var p = by[h.id]; if (!p) return; var c = suiteCard(p); c.insertBefore(el("small", null, "match " + Math.round(h.score * 100) + "%"), c.firstChild); res.appendChild(c); });
        });
      }).catch(function (e) { status.textContent = "The in-browser model could not load here (" + (e && e.message || e) + "). The keyword search below still works."; })
        .then(function () { go.disabled = false; });
    }
    go.onclick = run; q.onkeydown = function (e) { if (e.key === "Enter") run(); };
    mapBtn.onclick = function () {
      mapBtn.disabled = true;
      aiIndex(status).then(function (x) { status.textContent = "Every product placed by meaning: nearby dots do similar things. Click a dot to open it."; drawMap(canvas, tip, x); })
        .catch(function (e) { status.textContent = "The in-browser model could not load here (" + (e && e.message || e) + ")."; mapBtn.disabled = false; });
    };
    return box;
  }
  function drawMap(canvas, tip, x) {
    var pts = x.m.project(), by = {}; x.d.products.forEach(function (p) { by[p.product] = p; });
    canvas.hidden = false;
    var dpr = window.devicePixelRatio || 1, W = canvas.clientWidth, H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr;
    var g = canvas.getContext("2d"); g.scale(dpr, dpr);
    var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), pad = 22;
    pts.forEach(function (p) { p.sx = pad + (p.x - x0) / ((x1 - x0) || 1) * (W - 2 * pad); p.sy = pad + (p.y - y0) / ((y1 - y0) || 1) * (H - 2 * pad); });
    var hover = null, accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#22d3ee";
    function paint() {
      g.clearRect(0, 0, W, H);
      pts.forEach(function (p) {
        var hue = Math.round(((p.x - x0) / ((x1 - x0) || 1)) * 200 + 160);
        g.beginPath(); g.arc(p.sx, p.sy, p === hover ? 7 : 4.5, 0, 6.2832); g.fillStyle = p === hover ? accent : "hsla(" + hue + ",80%,58%,.85)"; g.fill();
      });
      if (hover) { var t = by[hover.id] ? by[hover.id].title : hover.id; g.font = "600 13px system-ui,sans-serif"; var w = g.measureText(t).width + 12;
        var lx = Math.min(hover.sx + 10, W - w - 4), ly = Math.max(hover.sy - 26, 4);
        g.fillStyle = "rgba(10,14,22,.92)"; g.fillRect(lx, ly, w, 22); g.fillStyle = "#fff"; g.fillText(t, lx + 6, ly + 15); }
    }
    function at(e) { var r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, best = null, bd = 144;
      pts.forEach(function (p) { var d = (p.sx - mx) * (p.sx - mx) + (p.sy - my) * (p.sy - my); if (d < bd) { bd = d; best = p; } }); return best; }
    canvas.onmousemove = function (e) { var h = at(e); if (h !== hover) { hover = h; paint(); tip.textContent = h && by[h.id] ? clip(by[h.id].description, 200) : ""; } };
    canvas.onclick = function (e) { var h = at(e); if (h) location.hash = "#/suite/" + encodeURIComponent(h.id); };
    paint();
  }
  function receiptPanel() {
    var box = el("div", "panel"); add(box, el("h3", null, "🧾 Your call receipts (this visit)"));
    box.appendChild(el("p", "note", "Each live call you make from a suite page is logged with a SHA-256 of the answer and chained to the previous entry, so changing any entry breaks the chain. Computed in your browser; it is a tamper-evident log of your visit, not a CAIN-42 signed evidence record."));
    var list = el("div"), st = el("p", "note"), vb = el("button", "chip", "Verify the chain"), db = el("button", "chip", "Download JSON"); vb.type = db.type = "button";
    add(box, list, st, vb, db);
    function draw() {
      AI().then(function (m) {
        var c = m.receipts(); list.textContent = "";
        if (!c.length) { list.appendChild(el("p", "note", "No calls yet. Press Send to make one.")); return; }
        c.slice(-6).reverse().forEach(function (r) { kv(list, [["#" + r.n + " " + r.method + " " + r.product + r.path, "HTTP " + r.status + " · " + r.ms + " ms · " + r.hash.slice(0, 16) + "…"]]); });
      }).catch(function () { list.textContent = "Receipts need a browser with module support."; });
    }
    vb.onclick = function () { AI().then(function (m) { var c = m.receipts(); return m.verify(c).then(function (i) { st.textContent = i < 0 ? "✓ Chain holds: " + c.length + " entries, every hash recomputed in your browser." : "✗ Broken at entry #" + (i + 1) + "."; }); }); };
    db.onclick = function () { AI().then(function (m) { var b = new Blob([JSON.stringify({ algorithm: "SHA-256 over sorted-key JSON, chained by prev", entries: m.receipts() }, null, 2)], { type: "application/json" });
      var u = URL.createObjectURL(b), l = document.createElement("a"); l.href = u; l.download = "cain-suite-receipts.json"; l.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000); }); };
    box._draw = draw; draw();
    return box;
  }
  function similarPanel(id) {
    var box = el("div", "panel"); add(box, el("h3", null, "🧠 Similar products"));
    var st = el("p", "note", "Found by an embedding model running in your browser."), list = el("div"), b = el("button", "chip", "✨ Find similar products with in-browser AI"); b.type = "button";
    add(box, st, list, b);
    function show() {
      b.disabled = true;
      aiIndex(st).then(function (x) {
        var by = {}; x.d.products.forEach(function (p) { by[p.product] = p; });
        st.textContent = "Closest in meaning, computed on your device (" + x.info.device + ")."; list.textContent = ""; b.hidden = true;
        x.m.similar(id, 6).forEach(function (h) { var p = by[h.id]; if (!p) return; var r = el("p"); add(r, a("#/suite/" + encodeURIComponent(h.id), p.title), el("span", "note", " · " + Math.round(h.score * 100) + "%")); list.appendChild(r); });
      }).catch(function (e) { st.textContent = "The in-browser model could not load here (" + (e && e.message || e) + ")."; b.disabled = false; });
    }
    b.onclick = show;
    AI().then(function (m) { if (m.ready()) show(); }).catch(function () {});
    return box;
  }
  PAGES["suite/"] = function (id) {
    suite().then(function (d) {
      var p = d.products.filter(function (y) { return y.product === id; })[0];
      if (!p) return notFound("suite product " + id);
      view.appendChild(crumb([["CAIN Studio Suite", "#/suite"], [p.title]]));
      view.appendChild(h1(p.title, "CAIN Studio Suite · " + p.product));
      var grid = el("div", "detail"), left = el("div"), right = el("div");
      left.appendChild(el("p", null, plain(p.description)));
      if (window.CAIN42W) left.appendChild(CAIN42W.evidencePanel("suite", p.product));
      add(left, x("/#studio-suite&suite=" + encodeURIComponent(p.product), "Open it on cainstudio.online →", "cta s"), a("#key", "🔑 Free API key", "cta s"),
        window.CAIN42W && CAIN42W.pinButton({ href: "#/suite/" + p.product, title: p.title, kind: "suite product", sub: clip(plain(p.description), 120) }));
      var run = el("div", "panel"); run.style.marginTop = "16px"; add(run, el("h3", null, "Call it live"));
      var ops = el("div", "chips"), line = el("div", "bar"), method = el("b"), path = el("input");
      path.setAttribute("aria-label", "Path"); path.style.flex = "1";
      var body = el("textarea", "code"); body.setAttribute("aria-label", "Request body (JSON)"); body.style.minHeight = "140px";
      var go2 = el("button", "cta p", "▶ Send"); go2.type = "button";
      var status = el("p", "note"), out = el("pre", "code", "");
      add(line, method, path); add(run, ops, line, body, go2, status, out);
      left.appendChild(run);
      var api = el("div", "panel"); api.style.marginTop = "16px"; left.appendChild(api);
      function drawApi() {
        if (!window.CAIN42W || !cur) return;
        var b; if (cur.method === "POST") { try { b = JSON.parse(body.value || "{}"); } catch (e) { return; } }
        var u = path.value.trim(); if (u.charAt(0) !== "/") u = "/" + u;
        api.textContent = ""; add(api, el("h3", null, "Use via API"), el("p", "note", "The same call from your own code. No key is needed for this demo call; it is rate-limited per caller."),
          CAIN42W.snippets(cur.method, API + "/suite/" + p.product + u, b, { name: p.product, desc: p.title + ": " + plain(p.description) }));
      }
      path.addEventListener("change", drawApi); body.addEventListener("change", drawApi);
      var cur = null;
      function pick(op) {
        cur = op;
        Array.prototype.forEach.call(ops.children, function (b) { b.classList.toggle("on", b._op === op); });
        method.textContent = op.method;
        var dm = p.demo && p.demo.method === op.method && p.demo.path === op.path ? p.demo : null;
        var qs = dm && dm.query && Object.keys(dm.query).length ? "?" + Object.keys(dm.query).map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(dm.query[k]); }).join("&") : "";
        path.value = dm ? dm.filled_path + qs : op.path.replace(/\{[^}]+\}/g, "demo");
        body.hidden = op.method !== "POST";
        body.value = op.method === "POST" ? JSON.stringify(dm && dm.body != null ? dm.body : {}, null, 2) : "";
        status.textContent = dm ? "This call was checked to work against the live product." : ""; out.textContent = "";
        drawApi();
      }
      p.operations.filter(function (o) { return o.method === "GET" || o.method === "POST"; }).forEach(function (o) {
        var b = el("button", "chip", o.method + " " + o.path); b.type = "button"; b._op = o; b.onclick = function () { pick(o); }; ops.appendChild(b);
      });
      go2.onclick = function () {
        if (!cur) return;
        var payload;
        if (cur.method === "POST") { try { payload = JSON.parse(body.value || "{}"); } catch (e) { status.textContent = "The body is not valid JSON: " + e.message; return; } }
        var u = path.value.trim(); if (u.charAt(0) !== "/") u = "/" + u;
        go2.disabled = true; status.textContent = "Calling " + p.product + " (it may need a few seconds to start)…"; out.textContent = "";
        var t0 = performance.now();
        fetch(API + "/suite/" + encodeURIComponent(p.product) + u, { method: cur.method, credentials: "omit", cache: "no-store",
          headers: payload !== undefined ? { "content-type": "application/json", accept: "application/json" } : { accept: "application/json" },
          body: payload !== undefined ? JSON.stringify(payload) : undefined })
          .then(function (r) { return r.text().then(function (t) {
            status.textContent = "HTTP " + r.status + " in " + Math.round(performance.now() - t0) + " ms" + (r.status === 429 ? " (demo rate limit reached; try again later)" : "");
            var ms = Math.round(performance.now() - t0);
            AI().then(function (m) { return m.record({ product: p.product, method: cur.method, path: u, status: r.status, ms: ms }, t); }).then(function () { rp._draw(); }).catch(function () {});
            try { t = JSON.stringify(JSON.parse(t), null, 2); } catch (e) { /* not JSON */ }
            out.textContent = t.slice(0, 20000);
          }); })
          .catch(function (e) { status.textContent = "Network error: " + e.message; })
          .then(function () { go2.disabled = false; });
      };
      var first = p.demo ? p.operations.filter(function (o) { return o.method === p.demo.method && o.path === p.demo.path; })[0] : null;
      var usable = p.operations.filter(function (o) { return o.method === "GET" || o.method === "POST"; });
      if (first || usable[0]) pick(first || usable[0]);
      var facts = el("div", "panel"); add(facts, el("h3", null, "Facts"));
      kv(facts, [["product id", p.product], ["operations", p.operation_count], ["checked live call", p.demo ? p.demo.method + " " + p.demo.path : "none recorded"],
        ["from", "San Jose node, now in Atlanta"], ["listing generated", d.generated_at]]);
      var rp = receiptPanel();
      add(right, facts, similarPanel(p.product), rp);
      add(grid, left, right); view.appendChild(grid);
    }).catch(function () { offline(view, "the suite listing"); });
  };

  // pages registered by workplace.js (Agent Playground, My workspace, MCP)
  Object.keys(window.CAIN42_PAGES || {}).forEach(function (k) { PAGES[k] = window.CAIN42_PAGES[k]; });

  // ---------- router ----------
  var TITLES = { "": "CAIN-42: a Byzantine trust fabric for AI agents", "systems-engineers": "For Systems Engineers: Consensus & Sandbox", proofloop: "PROOFLOOP: try to break our proof", verify: "Verify a CAIN record", linkedin: "LinkedIn products: test live, then buy", tools: "Live tools", products: "All products", product: "Product", top100: "Top 100+", "top100/": "Top 100+",
    services: "105 hosted services", service: "Service", suite: "CAIN Studio Suite", "suite/": "Suite product", inventions: "Invention atlas", invention: "Invention", keystone: "KEYSTONE family", "keystone/": "KEYSTONE", "keystone-loop": "The KEYSTONE Loop", top25: "The CAIN-42 Top 25", aether33: "AETHER-33 governed agent memory", architecture: "Architecture",
    playground: "Agent Playground", workspace: "My workspace", mcp: "MCP", board: "Evidence board", clusters: "Byzantine clusters", plans: "Plans", library: "Every page", developers: "Developers", evidence: "Evidence", integrations: "Integrations", about: "About", search: "Search", find: "Finding…", bundle: "Evidence bundle", page: "Page" };
  function route() {
    var h = location.hash || "";
    var links = document.querySelectorAll(".links a");
    if (h && h.charAt(1) !== "/") {            // a live tool, e.g. #monitor or #openclaw
      view.hidden = true; toolsView.hidden = false;
      var b = document.querySelector('#nav [aria-controls="t-' + h.slice(1) + '"]'); if (b && b.getAttribute("aria-selected") !== "true") b.click();
      Array.prototype.forEach.call(links, function (l) { l.classList.toggle("on", l.getAttribute("data-r") === "tools"); });
      document.title = "Live tools · CAIN-42";
      window.scrollTo(0, 0); return;
    }
    var path = h.slice(2), seg = path.split("/"), key = seg[0], arg = seg.slice(1).join("/");
    if (key !== "search") document.getElementById("q").value = "";
    if (key === "tools") { view.hidden = true; toolsView.hidden = false; }
    else {
      view.hidden = false; toolsView.hidden = true; view.textContent = "";
      var fn = arg && PAGES[key + "/"] ? PAGES[key + "/"] : PAGES[key];
      if (!fn) { key = ""; fn = PAGES[""]; }
      fn(arg);
    }
    Array.prototype.forEach.call(links, function (l) { var r = l.getAttribute("data-r"); l.classList.toggle("on", r === key || (r === "products" && key === "product") || (r === "services" && key === "service") || (r === "inventions" && key === "invention") || (r === "suite" && key === "suite")); });
    document.title = (key ? (TITLES[arg && TITLES[key + "/"] ? key + "/" : key] || "CAIN-42") + " · CAIN-42" : TITLES[""]);
    document.getElementById("links").classList.remove("open");
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  document.getElementById("qform").onsubmit = function (e) { e.preventDefault(); var v = document.getElementById("q").value.trim(); if (v) location.hash = "#/search/" + encodeURIComponent(v); };
  var mb = document.getElementById("menu");
  mb.onclick = function () { var l = document.getElementById("links"); l.classList.toggle("open"); mb.setAttribute("aria-expanded", l.classList.contains("open")); };
  // space.js renames the hash to the tool id when a tab is clicked; keep the menu in step
  document.getElementById("nav").addEventListener("click", function () { document.title = "Live tools · CAIN-42"; });
  route();
})();
