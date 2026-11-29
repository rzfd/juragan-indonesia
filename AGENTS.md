# AGENTS.md — Juragan Indonesia

## Product intent (owner-approved direction)
A browser-first Indonesian business/idle tycoon in a true 3D stylized living town. First-person exploration and isometric management share one world and economy. Keep AFK earning, meaningful economic tradeoffs, local Indonesian identity, soft cream/sage/dusty blue/terracotta art, and uncluttered readable UI. Warung Life Simulator is a quality/experience reference, not permission to copy assets. Target 60 FPS on representative mobile hardware and 120 FPS on capable desktop hardware; do not claim this without measurements.

## Work rules
- Read README.md, docs/TRUE_3D_WORLD.md and docs/DEVELOPMENT_MASTER.md before code changes.
- Existing src/game.js and src/v2.js are the source of truth for simulation, save, unlocks, transactions and progression. Do not create a second economy. src/world3d.js owns rendering.
- Preserve existing saves, deterministic RNG, business/supply-chain rules and 2D fallback. Version and migrate saves if schema changes. No destructive reset.
- Do not stop at mockups or proposals: deliver working vertical slices, build, run tests, capture visual evidence, fix failures, document remaining limitations.
- Do not claim PNG or procedural primitives are final GLB models. Record asset authorship/license and keep editable source where possible. No unauthorized asset copying.
- Use scoped modules; avoid expanding one giant JS file. Prefer pinned, locally served dependencies over runtime CDN reliance. Keep current dist build functional until a tested replacement exists.
- Use worktrees/feature branches for parallel tasks; do not force-push or merge failing changes into main. Review diffs and avoid overwriting concurrent owner changes.
- Never add credentials to git. Cloud save/auth/leaderboard need real backend validation; do not present simulated competitors as real players.

## Baseline setup
Python 3, Node 18+ (use supported LTS), npm. From repository root:
```sh
python3 -m pip install -r requirements.txt
npm ci
npm run build
npm test
python3 -m http.server 8000
```
If lockfile is absent use npm install and commit a lockfile. Open http://localhost:8000/dist/. Build is currently Python-based, output dist/index.html. Install browser test dependencies as part of milestone A. If a tool is missing, report exact blocker rather than marking tests passed.

## Acceptance
Run existing smoke and balance tests; add real browser tests for 3D open/close, view switching, touch input, shop interactions, construction transaction, save/reload, AFK, WebGL fallback. Record screenshot(s), console errors, reproducible FPS benchmark on stated hardware/resolution, known gaps and next milestone. Update DEVELOPMENT_MASTER.md statuses with evidence. Dist must match source.
