/* CAIN-42 workforce Space view + in-browser evidence verifier. Read-only; no uploads. */
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = (n) => (n == null ? '—' : Number(n).toLocaleString());
  const BASE = '/workforce-evidence';

  function canon(v) {
    if (v === null) return 'null';
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) throw new Error('non-finite');
      return Number.isInteger(v) ? String(v) : String(v);
    }
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'string') {
      return JSON.stringify(v).replace(/[\u007f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
    }
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
    return JSON.stringify(v);
  }
  const b64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const hex = (buf) => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  const enc = (s) => new TextEncoder().encode(s);
  async function sha256(buf) { return hex(await crypto.subtle.digest('SHA-256', buf)); }

  async function verify() {
    const out = $('wf-verify-out');
    const lines = [];
    try {
      const base = BASE + '/demo-100';
      const man = await (await fetch(base + '/manifest.json', {cache: 'no-store'})).json();
      lines.push('schema: ' + man.schema);
      lines.push('mission: ' + man.mission_id + ' · determination: ' + man.determination + ' · tasks: ' + man.task_count + ' · verified: ' + man.verified_count);
      const body = Object.assign({}, man); delete body.signature;
      let sigOk = false, why = '';
      try {
        const key = await crypto.subtle.importKey('raw', b64(man.authority_pub), {name: 'Ed25519'}, false, ['verify']);
        sigOk = await crypto.subtle.verify({name: 'Ed25519'}, key, b64(man.signature), enc('cain68.evidence.bundle.v5\0' + canon(body)));
      } catch (e) { why = ' (browser lacks Ed25519 WebCrypto: ' + e.name + ')'; }
      lines.push('manifest signature: ' + (sigOk ? 'VALID' : 'NOT VERIFIED' + why));
      let bad = 0, checked = 0;
      for (const [name, entry] of Object.entries(man.files || {})) {
        if (name === 'artifacts') {
          for (const [a, meta] of Object.entries(entry || {})) {
            const r = await fetch(base + '/artifacts/' + a, {cache: 'no-store'});
            const buf = await r.arrayBuffer();
            checked++;
            if (await sha256(buf) !== meta.sha256) { bad++; lines.push('artifact digest mismatch: ' + a); }
          }
          continue;
        }
        const r = await fetch(base + '/' + name, {cache: 'no-store'});
        if (!r.ok) { bad++; lines.push('missing file: ' + name); continue; }
        const buf = await r.arrayBuffer();
        checked++;
        if (await sha256(buf) !== entry.sha256) { bad++; lines.push('file digest mismatch: ' + name); }
      }
      lines.push('file digests: ' + checked + ' checked, ' + bad + ' mismatches');
      // event chain
      const ev = await (await fetch(base + '/events.json', {cache: 'no-store'})).json();
      let prev = ev.entry_prev || '0'.repeat(64), chainOk = true;
      for (const e of ev.events || []) {
        const want = await sha256(enc(canon({at: e.at, tenant: e.tenant, mission_id: e.mission_id, type: e.type, actor: e.actor, body: e.body, prev})));
        if (e.prev !== prev || e.digest !== want) { chainOk = false; lines.push('event chain broken at ' + e.seq); break; }
        prev = e.digest;
      }
      lines.push('event chain: ' + (chainOk ? 'VALID (' + (ev.events || []).length + ' events)' : 'BROKEN'));
      // verification independence
      const ver = await (await fetch(base + '/verifications.json', {cache: 'no-store'})).json();
      const vs = ver.verifications || [];
      const self = vs.filter(v => v.producer_id === v.verifier_id).length;
      const failed = vs.filter(v => !v.passed).length;
      lines.push('independent verification: ' + vs.length + ' records · self-verified: ' + self + ' · failed: ' + failed);
      const ok = sigOk && bad === 0 && chainOk && self === 0 && failed === 0;
      lines.push('RESULT: ' + (ok ? 'VERIFIED' : 'NOT VERIFIED'));
    } catch (e) {
      lines.push('ERROR: ' + e.name + ': ' + e.message);
      lines.push('RESULT: NOT VERIFIED');
    }
    out.textContent = lines.join('\n');
  }

  function cards(o) {
    const a = o.agents || {}, t = o.tasks || {}, mc = o.model_calls || {}, en = o.endurance || {}, mem = o.memory || {};
    $('wf-cards').innerHTML = [
      ['Missions', fmt(o.mission_count), 'durable, tenant-scoped'],
      ['Agent identities', fmt(a.total), fmt(a.live) + ' live'],
      ['Verified tasks', fmt(t.verified), fmt(t.total) + ' total'],
      ['Cross-field verified', fmt(o.cross_field_verified), 'different fields'],
      ['Model calls', fmt(mc.calls), fmt(mc.real_provider_calls) + ' real provider'],
      ['Tokens', fmt((mc.tokens_in || 0) + (mc.tokens_out || 0)), '$' + Number(mc.cost_usd || 0).toFixed(4)],
      ['AETHER-33 events', fmt(mem.events), fmt(mem.reads) + ' reads · ' + fmt(mem.writes) + ' writes'],
      ['Agent-hours', fmt(en.aggregate_worker_hours), fmt(en.runs) + ' recorded runs'],
    ].map(([k, v, s]) => `<div class="card"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div><div class="s">${esc(s)}</div></div>`).join('');
    const fields = a.by_field || [];
    $('wf-fields').innerHTML = fields.length ? `<table><thead><tr><th>Field</th><th>Agents</th><th></th></tr></thead><tbody>` +
      fields.map(f => `<tr><td>${esc(f.field)}</td><td>${fmt(f.agents)}</td><td><div class="bar"><i style="width:${Math.min(100, (f.agents / Math.max(1, fields[0].agents)) * 100)}%"></i></div></td></tr>`).join('') + '</tbody></table>' : '<p class="wf-muted">No field records.</p>';
    const dec = o.decisions || {};
    $('wf-gov').innerHTML = `<table><thead><tr><th>Outcome</th><th>Decisions</th></tr></thead><tbody>` +
      (Object.keys(dec).length ? Object.keys(dec).sort().map(k => `<tr><td><span class="pill ${k === 'ALLOW' ? 'ok' : 'warn'}">${esc(k)}</span></td><td>${fmt(dec[k])}</td></tr>`).join('') : '<tr><td colspan="2" class="wf-muted">No decisions.</td></tr>') + '</tbody></table><p class="wf-muted">Only ALLOW produces a ticket.</p>';
    const ms = o.missions || [];
    $('wf-missions').innerHTML = ms.length ? `<table><thead><tr><th>Mission</th><th>State</th><th>Fields</th><th>Tasks</th><th>Verified</th><th>Bundle</th></tr></thead><tbody>` +
      ms.map(m => `<tr><td><code>${esc(m.mission_id)}</code></td><td>${esc(m.state)}</td><td>${esc((m.fields || []).join(', '))}</td><td>${fmt(m.tasks)}</td><td>${fmt(m.verified_tasks)}</td><td>${m.verified ? '<span class="pill ok">verified</span>' : '<span class="pill warn">unverified</span>'}</td></tr>`).join('') + '</tbody></table>' : '<p class="wf-muted">No missions.</p>';
  }

  async function load() {
    let o = null, live = false;
    try {
      const r = await fetch('https://clawx.click/api/workforce/public/overview', {cache: 'no-store'});
      if (r.ok) { o = await r.json(); live = true; }
    } catch (e) {}
    if (!o) {
      try { o = await (await fetch(BASE + '/overview.json', {cache: 'no-store'})).json(); } catch (e) {}
    }
    if (o) {
      cards(o);
      $('wf-status').textContent = live ? 'Live ClawX workforce API · read-only' : 'Bundled evidence projection (static Space)';
    } else {
      $('wf-status').textContent = 'Evidence projection unavailable';
    }
    try {
      const b = await (await fetch(BASE + '/benchmarks.json', {cache: 'no-store'})).json();
      const rows = Object.keys(b).sort((x, y) => Number(x) - Number(y));
      $('wf-bench').innerHTML = `<table><thead><tr><th>Workers</th><th>Fields</th><th>Verified tasks</th><th>Startup</th><th>Wall</th><th>PSS</th><th>Mission</th><th>Offline verify</th></tr></thead><tbody>` +
        rows.map(n => { const d = b[n]; return `<tr><td><b>${fmt(d.workers_registered)}</b></td><td>${(d.fields || []).length}</td><td>${fmt(d.verified_tasks)}</td><td>${d.spawn_s}s</td><td>${d.wall_s}s</td><td>${fmt(d.pss_mb)} MB</td><td><span class="pill ${d.determination === 'COMPLETED' ? 'ok' : 'warn'}">${esc(d.determination)}</span></td><td>${d.offline_verified ? '<span class="pill ok">verified</span>' : '<span class="pill warn">unverified</span>'}</td></tr>`; }).join('') + '</tbody></table>';
    } catch (e) { $('wf-bench').innerHTML = '<p class="wf-muted">Benchmark record unavailable.</p>'; }
  }

  $('wf-verify').addEventListener('click', verify);
  load();
})();
