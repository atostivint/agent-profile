# Open-source projects

Inventory of the nineteen open-source projects of this profile. This file is the source of truth for agents: it is served as is, like index.md, and the human rendering is [projects.html](/projects.html). The two are resynchronised by hand, with no build step and no generated JSON.

The first nine rows are the projects [index.md](/index.md) lists. Every name, description, GitHub link and Marketplace link there is preserved from index.md. A Marketplace link appears only where index.md has one, which is the four Hermes projects with a marketplace listing. index.md describes Hermes Hindsight Plus as not release-ready, with no marketplace listing.

Nine further rows were added on 2026-12-07, after Alexandre approved them through Hark (request `int_TMTExDG780VRChwY`, answer of 2026-12-07 13:47). Two repositories he named in the same exchange are not here: `hermes-open-elsewhere` and `LesAilesEtLaCaisse`, which he did not retain. The nineteenth row, `cheminee` (Burning Logs), was added on 2026-12-26. index.md and AGENTS.md still list the first nine, because both are on hold for a separate change: their nine rows below are unchanged, and the nine newer rows are described from each repository's own README and from the GitHub API.

| Project | Description | Language | License | GitHub | Marketplace | Maintained | Related app | Last update |
| ------- | ----------- | -------- | ------- | ------ | ----------- | ---------- | ----------- | ----------- |
| bc250-gateway | an OpenAI gateway that wakes a machine on demand and shuts it down when idle (Python, FastAPI, k3s, smart plug Home Assistant). | Python | MIT | https://github.com/atostivint/bc250-gateway |  | Not archived (to confirm) | Standalone (OpenAI-compatible gateway) | 2026-12-05 |
| memedl | downloads media from a shared X or Instagram link to a NAS share (Python). | Python | Not specified | https://github.com/atostivint/memedl |  | Not archived (to confirm) | Standalone (X / Instagram to NAS) | 2026-11-28 |
| ha-carel-pcoweb | a read-only Home Assistant integration for a Dimplex heat pump on a Carel pCOWeb controller, installable through HACS (Python). | Python | MIT | https://github.com/atostivint/ha-carel-pcoweb |  | Not archived (to confirm) | Home Assistant (HACS) | 2026-12-05 |
| Hermes Adaptive Effort | a separate scorer picks the reasoning effort for each request. | Python | MIT | https://github.com/atostivint/hermes-adaptive-effort | https://hermes-agent.nousresearch.com/marketplace/hermes-adaptive-effort | Not archived (to confirm) | Hermes Agent | 2026-12-05 |
| Hermes Vitals Light | server health in the Hermes Desktop status bar. | JavaScript | MIT | https://github.com/atostivint/hermes-vitals-light | https://hermes-agent.nousresearch.com/marketplace/hermes-vitals-light | Not archived (to confirm) | Hermes Agent (Desktop and TUI) | 2026-11-28 |
| whoami | shows which profile the next session will use. | JavaScript | MIT | https://github.com/atostivint/hermes-whoami | https://hermes-agent.nousresearch.com/marketplace/whoami | Not archived (to confirm) | Hermes Agent (Desktop) | 2026-11-28 |
| Hermes Compute Priority | keeps the Desktop connection ahead of isolated turn workers on CPU-constrained hosts. | Python | MIT | https://github.com/atostivint/hermes-compute-priority | https://hermes-agent.nousresearch.com/marketplace/hermes-compute-priority | Not archived (to confirm) | Hermes Agent (Desktop) | 2026-11-28 |
| Hermes Hindsight Plus | experimental, injects Hindsight mental models into the first turn. Not release-ready, no marketplace listing. | Python | MIT | https://github.com/atostivint/hermes-hindsight-plus |  | Experimental, not release-ready (not archived) | Hermes Agent, Hindsight | 2026-11-28 |
| tronic-printer-app | a Windows app that prints text, images, QR codes and receipts on the Lidl Tronic / Silvercrest pocket printer over Bluetooth LE (Rust, Rune, MCP server included). | Rust | MIT | https://github.com/atostivint/tronic-printer-app |  | Not archived (to confirm) | Standalone Windows app (MCP server included) | 2026-11-28 |
| opencode-new-session | an OpenCode V2 server plugin that exposes one Code Mode tool, session.new, and creates a session with the title, directory, agent and model the caller chooses (JavaScript). | JavaScript | MIT | https://github.com/atostivint/opencode-new-session |  | Not archived (to confirm) | OpenCode V2 (server plugin) | 2026-12-04 |
| bc250-ansible | an Ansible role and playbook that turn an AMD BC-250 on Bazzite into a tuned local inference node for LLMs, vision, OCR, embeddings and audio (Python, Shell, Jinja). | Python | MIT | https://github.com/atostivint/bc250-ansible |  | Not archived (to confirm) | Standalone (AMD BC-250 inference node, pairs with bc250-gateway) | 2026-12-07 |
| Hermes Model Presets | a Hermes Agent plugin for model presets with precepts, per-conversation or per-project activation and reasoned refusals (Python). | Python | MIT | https://github.com/atostivint/hermes-model-presets |  | Not archived (to confirm) | Hermes Agent (plugin, Desktop pane and slash command) | 2026-12-05 |
| opencode-model-presets | an OpenCode V2 plugin for model presets per conversation or per project, with precepts and reasoned refusals (JavaScript). | JavaScript | MIT | https://github.com/atostivint/opencode-model-presets |  | Not archived (to confirm) | OpenCode V2 (plugin) | 2026-12-05 |
| Hermes Plugin Lanes | a Hermes Kanban plugin that claims the cards assigned to outside agents, hands them to an external harness and closes them with the agent's own summary (Python). | Python | MIT | https://github.com/atostivint/hermes-plugin-lanes |  | Not archived (to confirm) | Hermes Agent (Kanban dispatcher, external lanes) | 2026-12-07 |
| opencode-a2a | an OpenCode V2 plugin that talks to A2A agents over JSON-RPC 2.0, with tools to send messages, poll tasks and list agents (TypeScript). | TypeScript | MIT | https://github.com/atostivint/opencode-a2a |  | Not archived (to confirm) | OpenCode V2 (plugin, A2A over JSON-RPC) | 2026-12-07 |
| offpeak | shows what the model in front of you costs right now, as a badge in the Hermes Desktop status bar, a tool the agent can call and a slash command (JavaScript). | JavaScript | MIT | https://github.com/atostivint/offpeak |  | Not archived (to confirm) | Hermes Agent (Desktop status bar and slash command) | 2026-11-29 |
| busybar-apps-dev | my BUSY Bar apps, run through busybar-manager appsDirs or standalone on the 72x16 LED bar (Python). | Python | Not specified | https://github.com/atostivint/busybar-apps-dev |  | Not archived (to confirm) | BUSY Bar (apps run through busybar-manager) | 2026-12-06 |
| busybar-halloween-clock | a Halloween clock for the BUSY Bar, an on-device TypeScript app with an animated night graveyard, weather, bats and lightning (Python, TypeScript). | Python | Not specified | https://github.com/atostivint/busybar-halloween-clock |  | Not archived (to confirm) | BUSY Bar (on-device TypeScript app) | 2026-10-31 |
| cheminee (Burning Logs) | decorative year-end wood fire made solely of error logs (embers, charcoal, clock, greetings and synthesized MIDI music), running in Blood (WebAssembly on the web, native Windows/Linux binary and Wallpaper Engine wallpaper). Live: https://cheminee.tostivint.bzh/ | HTML | Not specified | https://github.com/atostivint/cheminee |  | Not archived (to confirm) | Standalone (Blood, WebAssembly web app) | 2026-12-26 |

## Inventory notes

- Language, License and Last update come from the live GitHub API (`user:atostivint`). The first nine rows were checked on 2026-12-05, the nine rows added by AT-PROJ-5 on 2026-12-07; `cheminee` was checked on 2026-12-26 against its own repository.
- The Language column is the primary language GitHub reports for the repository; the fuller breakdown, from the same API, is in [data/projects.json](/data/projects.json). For `bc250-ansible` that breakdown is Python, Shell and Jinja, so the row says Python and no longer Ansible. For `cheminee`, data/projects.json records the repository-declared stack (Blood, WebAssembly, Windows/Linux, HTML/CSS/JS), not the GitHub API breakdown (HTML, JavaScript, Python, PowerShell, Batchfile).
- Last update is the UTC date of `pushed_at`, the last push, not of `updated_at`, which also moves on a star or a metadata edit. `offpeak` is the case in point: pushed on 2026-11-29, last metadata change on 2026-11-05.
- `hermes-plugin-lanes` and `opencode-a2a` read 2026-12-07 because the icon publish of that day is their last push (see [img/projects/MANIFEST.md](/img/projects/MANIFEST.md)); their last code push before it was 2026-11-07.
- Related app comes from [index.md](/index.md) for the first nine rows, and from each repository README and description for the ten newer ones.
- Maintained reports GitHub archive status (`not archived`). None of the nineteen repositories is archived. Long-term maintenance intent is confirmed by Alexandre.
- Icons live in `img/projects/`, header images in `img/projects/headers/`. Sources, dimensions and SHA-256 are in [img/projects/MANIFEST.md](/img/projects/MANIFEST.md).
- Nothing in this table is guessed or extrapolated. Where a repository publishes no description, the row describes what its README states.

## Keeping this file in sync

1. Edit this file.
2. Copy the same nineteen rows into [projects.html](/projects.html), same order, same links.
3. Nothing to build or to run.

<!-- last-modified:start -->
*Last updated: 2026-12-26 · <https://alexandre.tostivint.bzh/projects.md>*
<!-- last-modified:end -->
