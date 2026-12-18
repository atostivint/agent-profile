# agent-profile

An agent-facing profile of Alexandre Tostivint, published as raw Markdown on
GitHub Pages: <https://alexandre.tostivint.bzh/>. The canonical,
authoritative file is [`index.md`](index.md); everything else here is support.

## Files

| File | Role |
| ---- | ---- |
| `index.md` | Single source of truth: the agent-facing profile. Edit this one. |
| `AGENTS.md` | Local copy of `index.md`. Resynchronise by hand when the source changes. |
| `index.html` | Static bilingual page for humans, Pro skin, served at the site root `/`. English layer rendered from `index.md`, French layer translated by hand; no build. |
| `legacy/index.html` | The same profile as a Windows XP desktop (retro skin), served at `/legacy/` since the routing migration (at-agent-profile#152). |
| `legacy/stats.html` | System Properties snapshot, Windows XP dialog skin (moved under `/legacy/` by at-agent-profile#152). |
| `legacy/projects.html` | Human rendering of `projects.md`, Windows XP explorer skin (moved under `/legacy/` by at-agent-profile#152). |
| `pro/` | Assets of the Pro skin (pro.css, css/, js/, fonts/, visuels/, img/) and `pro/ia.html`; `pro/index.html` is only a fallback that redirects to `/`. |
| `projects.md` | Open-source projects inventory for agents (source of truth for projects). |
| `llms.txt` | Routing index for AI agents and automated tools. |
| `robots.txt` | Crawler rules and sitemap pointer (including explicit AI search bots). |
| `sitemap.xml` | XML sitemap with per-page `lastmod` dates. |
| `humans.txt` | Credits and site stack information for human visitors. |
| `tests.html` | In-browser test harness (run via CDP headless or local server). |
| `img/` | Local icons, flags, logos, portrait, OG card and spritesheet (no external asset requests). |
| `.nojekyll` | Tells GitHub Pages to serve `index.md` and `projects.md` raw as `text/markdown`. |
| `README.md` | This file. |

## Publish

Push to `main`. The deploy workflow (`.github/workflows/deploy-pages.yml`,
AT-BUILD-INFO-3) stages the site and publishes it as the GitHub Pages
artifact; there is still no build step for the pages themselves and no
generated page to keep in sync.

Manual actions left to the repository owner, in the repo settings
(Settings > Pages); none of them can be done from git:

1. Switch the source from "Deploy from a branch" (branch `main`, / root) to
   "GitHub Actions". Until this switch the workflow runs but publishes
   nothing, and the branch source keeps serving the last push.
2. Once switched, two consequences to accept: `.nojekyll` becomes inert (an
   Actions deployment never runs Jekyll; keep the file, a branch source would
   still need it), and a CI outage now blocks publication, where the branch
   source kept serving the last push.

## Build stamp (data/build-info.json)

The build hash is never written by hand in a commit any more. At deploy time
the workflow runs `tools/update-build-info.sh`, which writes
`data/build-info.json` from the checked-out HEAD, the deployed commit, so
build = $GITHUB_SHA; it also derives the no-JavaScript fallback of the
watermark in `legacy/index.html` (the `0000000` placeholder of the `.dv-build`
span, which lives on the retro page since at-agent-profile#152) to the same
short hash, in the staged copy only. A page read without
JavaScript therefore announces the deployed build, not an old frozen one, and
`js/watermark.js` refines the hash and adds the date from
`data/build-info.json` when the page is served over http. The repository
files are never modified by the deploy.

The script lives in `tools/` because `.orchestrator/` is gitignored and
invisible to the CI. Locally, from anywhere inside the repository:

    bash tools/update-build-info.sh            # write the file from HEAD
    bash tools/update-build-info.sh --check    # exit 1 when it is stale
    bash tools/update-build-info.sh --print    # print the JSON, write nothing

`--check` ignores CR bytes, so it holds on a CRLF checkout
(core.autocrlf=true). A commit cannot contain its own hash, so the committed
file names the commit before it; that is harmless now that the deployed stamp
is regenerated at deploy time and never read from the commit.

## Model gate

`data/content-model.json` gets an automatic gate of its own, next to the browser
harness of `tests.html`. It runs locally, in one command, with no network, no
browser and no build step:

    node tests/model-gate.mjs            # exit 0 when the model holds, 1 when it lies
    node tests/model-gate.mjs --mutants  # proves that every rule can fail

The gate reads the model and never writes it. It checks, in order: the JSON and
its root keys; the fr/en pairs, exactly the two declared languages and both non
empty; the nine forbidden characters; the source paths of `meta.sources` with
the usage of each; the counts the model announces about itself, plus the
inventory of the four blocks that announce none; the block to source map; the
ids cited by `todoHumain`; and the `copieDepuis` holes against that table.

Two tables in the gate are deliberate edits, not conventions to work around.
`SCALAIRES` lists every technical scalar of the model by path, by admitted form
and by number of occurrences, and it is read in both directions: a scalar met in
an unexpected shape fails, and a declared path that stops appearing fails too,
which is how a deleted field or a pair laid over a scalar path is caught.
`PAIRES_PAR_BLOC` gives the floor of pairs per block, and is read the same way. A
new technical field, a new block or a removed pair fails the gate until one line
of the test changes, and that is the point: the alternative is a gate that admits
any shape, and a model nobody has a reason to believe. `--mutants` builds a broken copy of
the model for each rule in a temporary directory, reads every one back from
disk, and demands a red gate with a message naming the fault, so the gate itself
cannot rot into a decoration. Exit codes: 0 the model holds, 1 it does not, 2
the command line is wrong. When a CI exists, it runs those two commands and
nothing else is needed.

## Verify by hand

Automatic gates cover the content model only, as above: everything else is a
human responsibility again. Before and after each edit:

1. Compare the two copies: `git diff --no-index index.md AGENTS.md` (no output
   means they match).
2. Re-read every fact in `index.md` against the CV at
   <https://cv.alexandre.tostivint.bzh/resume.pdf>.
3. Check that the links still resolve.
4. Check both language layers of `index.html`: the FR/EN switch, every section anchor, and the six certification logos in each layer.

## Rules the profile carries

Do not invent facts; quote numbers with their timeframe; state no rate or phone
number; AWS is the primary cloud, not Azure. When in doubt, say you do not know
and point to the Contact section.
