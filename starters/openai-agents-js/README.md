# CAIN-42 + OpenAI Agents SDK (JS) starter

Every tool call your OpenAI Agents SDK (JS) agent makes that does something real is a CAIN-42 decision first. The tool runs only
when CAIN-42 answers `ALLOWED`; a denial, a hold (`REQUIRE_APPROVAL`) or any error means it does not run, and the
agent is told why. A held action is approved by a person in your CAIN-42 workspace
(https://cainstudio.online/console#/approvals), never by the agent.

## Run it

```bash
npm install
cp .env.example .env        # put your CAIN_API_KEY (free: https://cainstudio.online) and model key in it
export $(grep -v '^#' .env | xargs)
npm run smoke           # no model needed: invokes the tool the way the SDK does, and prints CAIN-42's answer
npm start           # the full agent (needs your model provider key)
```

A brand-new agent starts with unknown trust, so its first actions are held for your approval or blocked by policy
(for payments: add the payee to your egress allow-list in the workspace). That is the point: nothing runs on
the agent's say-so.

## Files

- `cain-gate.ts`: the gate (one function, fail-closed)
- `agent.ts`: the agent, with the governed tool
- `smoke-test.ts`: calls the tool through the framework without a model

Verified 2026-10-24: the smoke test ran against live CAIN-42 and the payment was not run (CAIN-42 BLOCKED; the model sees the reason).
