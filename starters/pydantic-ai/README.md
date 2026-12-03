# CAIN-42 + Pydantic AI starter

Every tool call your Pydantic AI agent makes that does something real is a CAIN-42 decision first. The tool runs only
when CAIN-42 answers `ALLOWED`; a denial, a hold (`REQUIRE_APPROVAL`) or any error means it does not run, and the
agent is told why. A held action is approved by a person in your CAIN-42 workspace
(https://cainstudio.online/console#/approvals), never by the agent.

## Run it

```bash
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # put your CAIN_API_KEY (free: https://cainstudio.online) and model key in it
export $(grep -v '^#' .env | xargs)
python smoke_test.py           # no model needed: runs the agent with TestModel (no LLM), which calls the tool, and prints CAIN-42's answer
python agent.py           # the full agent (needs your model provider key)
```

A brand-new agent starts with unknown trust, so its first actions are held for your approval or blocked by policy
(for payments: add the payee to your egress allow-list in the workspace). That is the point: nothing runs on
the agent's say-so.

## Files

- `cain_gate.py`: the gate (one function, fail-closed)
- `agent.py`: the agent, with the governed tool
- `smoke_test.py`: calls the tool through the framework without a model

Verified 2026-10-24: the smoke test ran against live CAIN-42 and the payment was not run (CAIN-42 BLOCKED; returned to the model as the tool result).
