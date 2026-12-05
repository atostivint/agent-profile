# Open-source projects

Inventory of the nine open-source projects listed in [index.md](/index.md). This file is the source of truth for agents: it is served as is, like index.md, and the human rendering is [projects.html](/projects.html). The two are resynchronised by hand, with no build step and no generated JSON.

Every name, description and link below is copied from [index.md](/index.md). A Marketplace link appears only where index.md has one, which is the four Hermes projects with a marketplace listing. index.md describes Hermes Hindsight Plus as not release-ready, with no marketplace listing.

The last three columns are an inventory Alexandre fills in. They are present and empty on purpose: maintained, related app, last update. Nothing in this file is guessed.

| Project | Description | GitHub | Marketplace | Maintained | Related app | Last update |
| ------- | ----------- | ------ | ----------- | ---------- | ----------- | ----------- |
| bc250-gateway | an OpenAI gateway that wakes a machine on demand and shuts it down when idle (Python, FastAPI, Kubernetes, wake-on-LAN). | https://github.com/atostivint/bc250-gateway |  |  |  |  |
| memedl | downloads media from a shared X or Instagram link to a NAS share (Python). | https://github.com/atostivint/memedl |  |  |  |  |
| ha-carel-pcoweb | a read-only Home Assistant integration for a Dimplex heat pump on a Carel pCOWeb controller, installable through HACS (Python). | https://github.com/atostivint/ha-carel-pcoweb |  |  |  |  |
| Hermes Adaptive Effort | a separate scorer picks the reasoning effort for each request. | https://github.com/atostivint/hermes-adaptive-effort | https://hermes-agent.nousresearch.com/marketplace/hermes-adaptive-effort |  |  |  |
| Hermes Vitals Light | server health in the Hermes Desktop status bar. | https://github.com/atostivint/hermes-vitals-light | https://hermes-agent.nousresearch.com/marketplace/hermes-vitals-light |  |  |  |
| whoami | shows which profile the next session will use. | https://github.com/atostivint/hermes-whoami | https://hermes-agent.nousresearch.com/marketplace/whoami |  |  |  |
| Hermes Compute Priority | keeps the Desktop connection ahead of isolated turn workers on CPU-constrained hosts. | https://github.com/atostivint/hermes-compute-priority | https://hermes-agent.nousresearch.com/marketplace/hermes-compute-priority |  |  |  |
| Hermes Hindsight Plus | experimental, injects Hindsight mental models into the first turn. Not release-ready, no marketplace listing. | https://github.com/atostivint/hermes-hindsight-plus |  |  |  |  |
| tronic-printer-app | a Windows app that prints text, images, QR codes and receipts on the Lidl Tronic / Silvercrest pocket printer over Bluetooth LE (Rust, Rune, MCP server included). | https://github.com/atostivint/tronic-printer-app |  |  |  |  |

## Empty cells

- Maintained: empty for all nine, to be filled by Alexandre.
- Related app: empty for all nine, to be filled by Alexandre.
- Last update: empty for all nine, to be filled by Alexandre.

An empty cell means unknown here, not "no". Do not fill these columns from guesswork, from a repository page or from a commit date.

## Keeping this file in sync

1. Edit this file.
2. Copy the same nine rows into [projects.html](/projects.html), same order, same links.
3. Nothing to build or to run.

<!-- last-modified:start -->
*Last updated: 2026-12-05 · <https://alexandre.tostivint.bzh/projects.md>*
<!-- last-modified:end -->
