# Optional Gradio demo

The deployed CAIN-42 Space is **static**. `app.py` is an optional interactive demo; it is not the source of truth and it is not required for the evidence surfaces.

Rules if the Gradio app is ever re-enabled:

- It must show `AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL`.
- It must not cache or invent evidence values.
- Its results must link to the canonical bundle and offline verifier.
- A failed upstream call must show an error, not a fabricated success.
- The static observatory remains the canonical public surface.
