# Open-source projects

Inventory of the nine open-source projects listed in [index.md](/index.md). This file is the source of truth for agents: it is served as is, like index.md, and the human rendering is [projects.html](/projects.html). The two are resynchronised by hand, with no build step and no generated JSON.

Every name, description, GitHub link and Marketplace link below is preserved from [index.md](/index.md). A Marketplace link appears only where index.md has one, which is the four Hermes projects with a marketplace listing. index.md describes Hermes Hindsight Plus as not release-ready, with no marketplace listing.

| Project | Description | Language | License | GitHub | Marketplace | Maintained | Related app | Last update |
| ------- | ----------- | -------- | ------- | ------ | ----------- | ---------- | ----------- | ----------- |
| bc250-gateway | an OpenAI gateway that wakes a machine on demand and shuts it down when idle (Python, FastAPI, Kubernetes, wake-on-LAN). | Python | MIT | https://github.com/atostivint/bc250-gateway |  | Not archived (to confirm) | Standalone (OpenAI-compatible gateway) | 2026-12-05 |
| memedl | downloads media from a shared X or Instagram link to a NAS share (Python). | Python | Not specified | https://github.com/atostivint/memedl |  | Not archived (to confirm) | Standalone (X / Instagram to NAS) | 2026-11-28 |
| ha-carel-pcoweb | a read-only Home Assistant integration for a Dimplex heat pump on a Carel pCOWeb controller, installable through HACS (Python). | Python | MIT | https://github.com/atostivint/ha-carel-pcoweb |  | Not archived (to confirm) | Home Assistant (HACS) | 2026-12-05 |
| Hermes Adaptive Effort | a separate scorer picks the reasoning effort for each request. | Python | MIT | https://github.com/atostivint/hermes-adaptive-effort | https://hermes-agent.nousresearch.com/marketplace/hermes-adaptive-effort | Not archived (to confirm) | Hermes Agent | 2026-12-05 |
| Hermes Vitals Light | server health in the Hermes Desktop status bar. | JavaScript | MIT | https://github.com/atostivint/hermes-vitals-light | https://hermes-agent.nousresearch.com/marketplace/hermes-vitals-light | Not archived (to confirm) | Hermes Agent (Desktop and TUI) | 2026-11-28 |
| whoami | shows which profile the next session will use. | JavaScript | MIT | https://github.com/atostivint/hermes-whoami | https://hermes-agent.nousresearch.com/marketplace/whoami | Not archived (to confirm) | Hermes Agent (Desktop) | 2026-11-28 |
| Hermes Compute Priority | keeps the Desktop connection ahead of isolated turn workers on CPU-constrained hosts. | Python | MIT | https://github.com/atostivint/hermes-compute-priority | https://hermes-agent.nousresearch.com/marketplace/hermes-compute-priority | Not archived (to confirm) | Hermes Agent (Desktop) | 2026-11-28 |
| Hermes Hindsight Plus | experimental, injects Hindsight mental models into the first turn. Not release-ready, no marketplace listing. | Python | MIT | https://github.com/atostivint/hermes-hindsight-plus |  | Experimental, not release-ready (not archived) | Hermes Agent, Hindsight | 2026-11-28 |
| tronic-printer-app | a Windows app that prints text, images, QR codes and receipts on the Lidl Tronic / Silvercrest pocket printer over Bluetooth LE (Rust, Rune, MCP server included). | Rust | MIT | https://github.com/atostivint/tronic-printer-app |  | Not archived (to confirm) | Standalone Windows app (MCP server included) | 2026-11-28 |

## Inventory notes

- Language, License and Last update (UTC `pushed_at` date) come from the live GitHub API (`user:atostivint`) checked on 2026-12-05.
- Related app comes from [index.md](/index.md) and each repository description.
- Maintained reports GitHub archive status (`not archived`) and [index.md](/index.md) notes; long-term maintenance intent is confirmed by Alexandre.
- Nothing in this table is guessed or extrapolated.

## Keeping this file in sync

1. Edit this file.
2. Copy the same nine rows into [projects.html](/projects.html), same order, same links.
3. Nothing to build or to run.

<!-- last-modified:start -->
*Last updated: 2026-12-05 · <https://alexandre.tostivint.bzh/projects.md>*
<!-- last-modified:end -->
