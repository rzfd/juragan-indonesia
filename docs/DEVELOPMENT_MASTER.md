# Juragan Indonesia — master development plan
Status baseline: working source for Three.js world, procedural geometry, isometric and first-person view, building placement, economy integration, weather and decorative traffic. Latest changes also add acceleration/deceleration for player, upright Ferris wheel cabins, adaptive pixel ratio and avoid hidden dashboard rebuilds while exploring. JavaScript parse checks are not browser tests. All milestones below remain open until independently verified.

## A — Stabilize the real game
- Run existing npm test and build from a clean checkout. Fix any failures, do not weaken tests. Add browser automation (Playwright or equivalent), WebGL context/fallback checks and screenshot baselines for mobile/desktop.
- Test 3D construction exactly once per confirmation, cash/energy, locked region, invalid tile, reload and saved data. Test repeated 3D mount/unmount, pause/resume, visibility, context loss, resize, no input leakage.
- Fix existing dashboard closed-business -100% and capacity semantics, local detail tabs, mobile image crop and text readability if still present.
- Separate render and economy loop; use fixed economic ticks, delta-time visual interpolation, visibility-aware workload, resource cleanup and measurable performance.
- Pin Three.js and bundle or serve it locally. Maintain offline 2D fallback and support old dist until migration has parity.

## B — Production asset pipeline
- Use Blender or scripted mesh generation for editable models; export actual GLB/glTF with shared scale, origins and material palette. Produce individually distinct Indonesian gerobak tahu bulat, warung, kopi, kiosk, restaurant, minimarket, game center, Ferris wheel, chicken/cow farms, factory, warehouse and home.
- Add angkot, motor, delivery bike, pickup and truck; banana/palm trees, roads, drainage, street props and Indonesian signage. Use original or properly licensed textures, no ripped game assets.
- Add a rigged humanoid with idle/walk/run/work/carry/sit clips and reusable animation mixer, body/clothing variations. Use proper transition blending and grounded feet. Keep procedural fallback if GLB unavailable.
- Asset registry, preloading, lazy loading, validation, LOD meshes and thumbnails; keep sources/licenses. No final quality claim without visual review.

## C — Living world and interaction
- Smooth camera orbit/pan/zoom, first-person acceleration/deceleration, touch controls and settings. Add collision and accessible door/interior transitions.
- Implement one complete warung vertical slice: enter, view shelves, interact with cashier, restock using actual inventory, customer purchase through existing economy, staff work and upgrade visuals.
- NPC state machine: spawn, walk on navigation graph, queue, buy, leave, rest; animation speed follows motion. Use bounded populations and deterministic economy effects; prevent duplicate sales.
- Traffic lane graph, yielding and routing, motor couriers tied to actual deliveries and fleet capacity. Weather/day-night affects demand through existing rules, not duplicated modifiers. Add ambient sound with mute and reduced-motion options.

## D — Tycoon depth
- 3D construction preview by actual model footprint, blocked tile validation, move/rotate/sell, upgrade stages; same shared transaction and save.
- Expand supply-chain visibility: agriculture -> processing -> warehouse -> transport -> retail. Price, staff, competition, demand, maintenance, reputation and macro events influence one ledger. Explain profit/cashflow/stock changes in UI.
- AFK income: preserve documented caps and deterministic simulation; clear offline report. Don't invent cash while rendering. Test 1/7/30/90/180/365 in-game days and tune progression using measured results rather than arbitrarily cutting prices.
- Expand interior activities only after warung slice works. Starter tutorial integrates with actual actions and can be skipped.

## E — Visual polish and performance
- Soft palette: background #F7F4EE, cream #FDFBF7, sage #8DA88A, dusty blue #A6B9CC, sand #DCC397, terracotta #D49B92, text #343A36. Clean dashboards, few overlays, 14–16 px primary text. Preserve Indonesian labels.
- Instancing for static props, merged meshes where appropriate, texture compression, LOD/culling, bounded shadows, quality settings, load budget and disposal. FPS readout uses real unclamped wall time; report frame-time percentiles, draw calls, memory and actual device specs. Targets: mobile 60, desktop 120 where supported, graceful degradation.
- Test mobile landscape/portrait, desktop 60/120 Hz, device pixel ratio, low-end WebGL, saved/resumed world. Do not guarantee performance on untested hardware.

## F — Online and release
- Keep local saves first. Replace artifact-only cloud/leaderboard with authenticated backend only after choosing hosting and security model; sync version/conflict strategy, server-side validation, recovery/export and tests.
- Build release checklist: full regression, balance scenarios, existing-save migration, asset licenses, visual evidence, performance budget, keyboard/touch, accessibility, no uncaught errors and changelog.

## Delivery
Implement A then a complete B/C warung vertical slice before multiplying content. Continue D/E iteratively; treat F as a separate infrastructure milestone. Parallelize independent assets, tests and sim tasks with worktrees, integrate through reviewed merges. Update this document with actual commit and evidence per task. Do not mark whole roadmap complete based on presence of placeholder models or untested source.
