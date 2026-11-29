# Juragan Indonesia — master development plan
## Warung and neighborhood art pass

The in-repository art board guided the warmer facade colors, plantings, storefront signage, and food presentation. Warung Nasi has an original textured GLB with a glass food display, an awning, and hanging sachets. The model retains its four attachment anchors and the existing shop floor plan.

The town renderer now adds varied street-facing houses, paved sidewalks, drainage, painted crossings, utility lines and distant hills. It batches solid scenery by geometry and applies the palette per instance. Contact shadows remain visible in Eco. The first-person camera and compact controls give the scene more room. Other business types still use the earlier models.

Chromium 156 on the four-vCPU SwiftShader cloud runner measured 9.76 FPS at 1280 × 800 desktop and 13.94 FPS at 390 × 844 emulated mobile, with 242 draw calls in both views. The earlier build on the same runner measured 18.50 and 24.50 FPS. The art pass increased software-rendering cost. Physical GPU performance is unverified.

The full Chromium suite captures the isometric town, the street and the staffed warung. Set `JURAGAN_BROWSER_OUTPUT=build/reference-pass/final` to keep this evidence separate from earlier runs.

## Stabilization and Warung Nasi milestone

| Area | Implemented and checked | Remaining |
| --- | --- | --- |
| A · Stabilization | Bundled and pinned Three.js and fonts, fixed 3D initialization, corrected dashboard metrics and keyboard tabs, and added desktop and mobile-emulated Chromium regressions. WebGL-disabled and lost-context flows return to 2D. | Run more visibility, keyboard accessibility, and existing-save fixtures. |
| B · Production assets | Warung, skinned shopkeeper, courier motor and delivery pickup GLBs have editable Blender sources. Khronos validation reported zero errors and warnings. Inspected their renders and tested the integrated warung in Chromium. | Fill out the remaining town catalog. Add LODs, more characters and clothing variations. |
| C · Living city | Build and enter a warung, see shelves and staff, buy stock, inspect sales, and upgrade through the existing ledger. Ambient traffic and pedestrians yield at a shared junction. Actual warehouse transfers trigger a bounded courier animation. | Expand collision, destinations and NPC behavior. The displayed customer visits represent committed hourly sales. |
| D · Tycoon systems | 3D construction, move and rotate share lot validation and persistence with the 2D map. Sell uses the existing confirmation. Chromium exercised save/reload and the capped 24-hour AFK claim. All three balance strategies ran to 365 days with deterministic results, no negative stock, and reconciled cash. | Expand supply-chain reporting and tutorial steps, then add more interiors. |
| E · Performance | Static scenery uses instance batches, shadow refresh is bounded, and Eco mode reduces resolution and disables shadows under frame pressure. Browser tests record frame percentiles and draw calls. | Measure 120 FPS targets on physical desktop and mobile hardware. Review wider device classes and scenes with more businesses. |
| F · Online and release | Local saves and the existing artifact integration remain available. | Choose hosting and an authentication model for a real backend. Add authoritative leaderboard validation, save conflict recovery, and release testing. |

Run `npm test` for smoke, balance, traffic and delivery regressions. Run `JURAGAN_BENCHMARK=1 npm run test:browser` for desktop, mobile-emulated and WebGL-disabled Chromium validation. The harness writes screenshots, browser logs and `benchmark.json` to `build/browser/`. Set `JURAGAN_BROWSER_NO_SANDBOX=1` on managed instances where Chromium cannot launch its sandbox.

The integrated Chromium 156 run on a four-vCPU Intel Xeon Platinum 8573C cloud instance used SwiftShader software rendering. It measured the starting city in Isometric with Eco active.

| Viewport | Average FPS | p95 frame time | Reported draw calls |
| --- | ---: | ---: | ---: |
| 1280 × 800 desktop, DPR 1 | 18.50 | 83.3 ms | 240 |
| 390 × 844 emulated mobile, DPR 2 | 24.50 | 66.7 ms | 240 |

Chromium reported no uncaught page exceptions. The fallback case intentionally disables WebGL. The benchmark is a cloud software-rendering measurement. It leaves physical-device performance open.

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
- Instancing for static props, merged meshes where appropriate, texture compression, LOD/culling, bounded shadows, quality settings, load budget and disposal. FPS readout uses real unclamped wall time; report frame-time percentiles, draw calls, memory and actual device specs. Target 120 FPS desktop and mobile on hardware that supports it, with graceful degradation.
- Test mobile landscape/portrait, desktop 60/120 Hz, device pixel ratio, low-end WebGL, saved/resumed world. Do not guarantee performance on untested hardware.

## F — Online and release
- Keep local saves first. Replace artifact-only cloud/leaderboard with authenticated backend only after choosing hosting and security model; sync version/conflict strategy, server-side validation, recovery/export and tests.
- Build release checklist: full regression, balance scenarios, existing-save migration, asset licenses, visual evidence, performance budget, keyboard/touch, accessibility, no uncaught errors and changelog.

## Delivery
Implement A then a complete B/C warung vertical slice before multiplying content. Continue D/E iteratively; treat F as a separate infrastructure milestone. Parallelize independent assets, tests and sim tasks with worktrees, integrate through reviewed merges. Update this document with actual commit and evidence per task. Do not mark whole roadmap complete based on presence of placeholder models or untested source.
