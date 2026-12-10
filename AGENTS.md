# AGENTS.md

Operating notes for AI coding agents (Claude Code, Codex, Cursor, Copilot and others) working in this repository. Everything here is derived from the files in the tree, so trust it over guesses and update it when the facts change.

## What this repository is

hood-oracle is an autonomous launch trader for Robinhood Chain (chain id 4663, an Arbitrum Orbit L2). It watches the sequencer feed for new tokens on NOXA and The Odyssey, scores each with a conviction oracle that re-fits itself from realized outcomes, and trades through hard guardrails for the strategies ("arms") an operator has armed. One Node process runs the trading loop, the Hono HTTP API, the dashboard and the MCP endpoint.

- Source: https://github.com/nirholas/hood-oracle
- Language: TypeScript (strict), Node 24 or newer, Postgres via Drizzle, Foundry for `contracts/`
- License: Apache License 2.0 (see LICENSE)
- Overview, knobs, guardrails and API: README.md. Deeper notes: `docs/` (arming, guardrails, oracle, mcp, sdk, x402, deploy, contracts).

## Layout

| Path | What lives there |
|---|---|
| `src/chain/` | RPC client, sequencer feed, launchpad registry (`launchpads.ts`), Uniswap v3 and v4 routing, price reads, tx submission |
| `src/oracle/` | Feature extraction, conviction scoring, calibration, fitting and refit jobs, the bundled bootstrap model |
| `src/engine/` | Intake, arms, gate, executor, exits, positions, journal, bus, alerts |
| `src/guards/` | Risk limits, firewall, autonomy, optimizer, kill switches |
| `src/accounts/` | Non-custodial `HoodArmAccount` support: sign-in with Ethereum, sessions, spend policy |
| `src/api/` | Hono app, routes, request schemas, auth, metrics, static site serving |
| `src/mcp/` | MCP server (`server.ts`, Streamable HTTP) and the stdio entry (`stdio.ts`) |
| `src/db/` | Drizzle schema, client and the migrator |
| `packages/sdk/` | `@hood-oracle/sdk`, the typed client (workspace package, not yet on npm) |
| `contracts/` | Solidity (Foundry) |
| `web/` | Dashboard and landing page (Vite) |
| `plugins/hood-oracle/` | Claude Code plugin and skill |
| `scripts/` | Backfill and fit jobs, docs build, SDK contract sync, `check-rules.mjs` |
| `tests/` | Vitest suites, one per area (oracle, engine, guards, api, mcp, sdk, chain, accounts, docs) |

## Setup and commands

```bash
npm install
cp .env.example .env     # see README "What it does with funds and keys"
```

| Task | Command |
|---|---|
| dev server (watch) | `npm run dev` |
| dashboard dev server | `npm run dev:web` |
| build everything | `npm run build` |
| start built server | `npm start` |
| tests | `npm test` (Vitest) |
| typecheck | `npm run typecheck` |
| house rules | `npm run check:rules` |
| apply migrations | `npm run db:migrate` (applies immediately; read `npm run db:status` first) |
| MCP over stdio | `npm run --silent mcp` (the `--silent` is required, see below) |
| contract tests | `npm run contracts:test` (needs Foundry) |
| refit the oracle | `npm run oracle:fit`, backfill with `npm run oracle:backfill` |

Run `npm test`, `npm run typecheck` and `npm run check:rules` before you consider a change finished. If a command fails on code you did not touch, say so in your report.

## Safety rules for this codebase

- This engine can spend real funds. Simulate is the default mode. Live trading needs a `TRADER_PRIVATE_KEY` and the arm set to mode `live`. Never change a default toward live, and never weaken a guardrail, a kill switch or a spend cap to make a test pass.
- Never run a live arm, send a transaction or fund a wallet from an automated session. Do not point a test at mainnet with a live key.
- Never commit `.env`, keys or database dumps. `data/` and `KILL` are gitignored on purpose.
- The stdio MCP server speaks JSON-RPC on stdout. Anything else written to stdout breaks the client, so write diagnostics to stderr (as `src/mcp/stdio.ts` does) and keep `--silent` on every `npm run mcp` command in docs and configs.
- `hood-oracle` and `@hood-oracle/sdk` are not published to npm. Do not write `npx hood-oracle-mcp` or `npm install @hood-oracle/sdk` in docs; `tests/docs-install.test.ts` fails if you do.
- `packages/sdk/src` carries copies of `src/api/contract.ts` and `src/types.ts`. After changing either, run `npm run sync:sdk-contract` (`node scripts/sync-sdk-contract.mjs --check` fails when the copies are stale).

## Conventions

- `npm run check:rules` forbids em and en dash characters, to-do markers in comments, "not implemented" throws and hardcoded sample arrays. Use a period, comma, colon or parentheses instead of a dash.
- Match the surrounding code's naming and error handling. Add or update a test in `tests/` next to the behaviour you change.
- Fix bugs test-first: write the failing test, confirm it fails for the stated reason, then fix.
- Commit messages follow `type(scope): what changed and why`. Stage explicit paths only.
- Keep README.md and the matching `docs/` page accurate when behaviour, commands or configuration change. `llms-full.txt` is the README inlined (without the badge and growth blocks); regenerate it when the README changes.

## Where to raise things

- Bugs and feature requests: https://github.com/nirholas/hood-oracle/issues
- Questions and ideas: https://github.com/nirholas/hood-oracle/discussions
- Security issues: report privately at https://github.com/nirholas/hood-oracle/security/advisories/new, never in a public issue.
