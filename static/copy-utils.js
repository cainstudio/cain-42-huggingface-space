/* Clipboard with an in-page fallback.
   navigator.clipboard is denied in many embedding iframes (including some
   huggingface.co Space frames), and window.prompt is blocked there too, so a
   failed copy can otherwise look like nothing happened. This shows the text in
   a selected, read-only textarea the visitor can copy with Ctrl/Cmd+C. */
(function () {
  "use strict";

  function showFallback(text) {
    var old = document.getElementById("cain-copy-fallback");
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var wrap = document.createElement("div");
    wrap.id = "cain-copy-fallback";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", "Copy to clipboard");
    wrap.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(2,6,16,.82);" +
      "display:flex;align-items:center;justify-content:center;padding:18px";

    var box = document.createElement("div");
    box.style.cssText = "width:100%;max-width:760px;background:#0a0f20;color:#e6edf7;" +
      "border:1px solid #2a3a66;border-radius:12px;padding:16px;box-shadow:0 24px 70px rgba(0,0,0,.65);" +
      "font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif";

    var title = document.createElement("div");
    title.textContent = "Copy this command";
    title.style.cssText = "font-weight:700;font-size:15px;margin-bottom:6px";

    var note = document.createElement("p");
    note.style.cssText = "margin:0 0 10px;color:#9fb0cc;font-size:13px";
    note.textContent = "This page blocked direct clipboard access, so the command below is selected. " +
      "Press Ctrl+C (Windows/Linux) or Cmd+C (Mac) to copy it.";

    var ta = document.createElement("textarea");
    ta.value = text;
    ta.readOnly = true;
    ta.spellcheck = false;
    ta.setAttribute("aria-label", "Command to copy");
    ta.style.cssText = "width:100%;min-height:150px;box-sizing:border-box;resize:vertical;padding:10px;" +
      "border-radius:8px;border:1px solid #2a3a66;background:#050810;color:#d8e2f5;" +
      "font:12.5px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre;overflow:auto";

    var row = document.createElement("div");
    row.style.cssText = "display:flex;gap:8px;justify-content:flex-end;margin-top:12px";

    var again = document.createElement("button");
    again.type = "button";
    again.textContent = "Try copy again";
    again.style.cssText = "cursor:pointer;border:1px solid #33477a;background:#101a33;color:#dbe6ff;" +
      "border-radius:8px;padding:7px 12px;font:600 13px system-ui,sans-serif";

    var close = document.createElement("button");
    close.type = "button";
    close.textContent = "Close";
    close.style.cssText = "cursor:pointer;border:1px solid #2a3a66;background:#0a0f20;color:#b9c7e2;" +
      "border-radius:8px;padding:7px 12px;font:600 13px system-ui,sans-serif";

    function selectIt() {
      try { ta.focus(); ta.select(); ta.setSelectionRange(0, text.length); } catch (e) { /* ignore */ }
    }
    function tryNative() {
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      note.textContent = ok
        ? "Copied. The command is also selected below if you want to copy it again."
        : "This page blocked direct clipboard access, so the command below is selected. " +
          "Press Ctrl+C (Windows/Linux) or Cmd+C (Mac) to copy it.";
      selectIt();
      return ok;
    }
    function dismiss() {
      document.removeEventListener("keydown", onKey, true);
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
    }
    function onKey(e) { if (e.key === "Escape") { e.preventDefault(); dismiss(); } }

    again.onclick = tryNative;
    close.onclick = dismiss;
    wrap.onclick = function (e) { if (e.target === wrap) dismiss(); };
    document.addEventListener("keydown", onKey, true);

    row.appendChild(again); row.appendChild(close);
    box.appendChild(title); box.appendChild(note); box.appendChild(ta); box.appendChild(row);
    wrap.appendChild(box); document.body.appendChild(wrap);
    var copied = tryNative();
    return copied;
  }

  // Resolves true when copied, false when the fallback panel is showing the
  // selected text (the visitor still has a working path to copy it).
  window.cainCopy = function (text) {
    text = String(text == null ? "" : text);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () {
        return showFallback(text);
      });
    }
    return Promise.resolve(showFallback(text));
  };
})();
