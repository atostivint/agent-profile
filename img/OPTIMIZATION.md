# Image optimization log (`ext/perf-images`)

All three assets below are existing local repository files documented in `.orchestrator/decisions.md`. Dimensions and visual appearance are preserved; no external assets were added.

| File | Dimensions | Method | Before (bytes) | After (bytes) | Savings | Before SHA256 | After SHA256 |
| ---- | ---------- | ------ | -------------- | ------------- | ------- | ------------- | ------------ |
| `img/minos/spritesheet.png` | 576x936 | 256-color RGBA palette (`FASTOCTREE`, `optimize=True`) | 542958 | 110376 | 432582 (-79.7%) | `356b6d37e587674cedd23623645f767cd5808784321e65fcb9ba3d5726385b6e` | `0bcc2d54c6f88bb6d765dd3a6cd39a00a1d016a4f8bc0e782add7f4fe6bb45e4` |
| `img/azure_logo.png` | 384x384 | Lossless PNG (`optimize=True, compress_level=9`) | 30594 | 19433 | 11161 (-36.5%) | `292d126a36f5d251d28a5a9971d07b0b35e6806a834c289a865cf1d91c29e898` | `a7be74652dc879b9c1bc09d4d9774b170374478f372459adcbe4e3f67d697fb0` |
| `img/aws_logo.png` | 512x307 | Lossless PNG (`optimize=True, compress_level=9`) | 22960 | 22339 | 621 (-2.7%) | `fe2c7d902afd5c3ff7935136b8b418007caa4aa01b5ff5b95773e973bba565a2` | `e89db0abe327ef87eab203aa7f30edbc2deb7e5d5866d3a83673920fef422200` |

Total saved across the three images: 444,364 bytes (~433.9 KB).

Note for orchestrator at merge: `tests.html` does not hardcode the SHA256 of `spritesheet.png` (it checks `backgroundImage.indexOf('spritesheet.png') >= 0` and image decoding). Verified visually via headless Chromium screenshot at `1370x900`.
