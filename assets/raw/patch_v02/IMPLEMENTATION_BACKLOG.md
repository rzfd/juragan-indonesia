# Juragan Indonesia v0.2 — implementation backlog

## P0 — Correctness / responsive
- Closed business: display status Tutup and em dash for growth when no comparable operating period. Capacity: 0 / configured capacity, not fallback 1; unknown is dash.
- Detail Business tabs change content within same screen and preserve selected business. Implement Operational, Upgrade, Menu, Harga, Laporan.
- Desktop at 1672×941: prioritize summary and primary action above fold; secondary info may scroll. Don't scale entire UI down. Body 14–16px, secondary 12–13px, touch target ~44px. Mobile restaurant illustration object-fit: contain or appropriate aspect-ratio; no clipping.

## P1 — Visual consistency
- Use chicken-specific farm sprite, retain cattle sprite for cattle business. Integrate SVGs as temporary scalable visual assets. Recreate UI controls as live components, not screenshots: plus HUD, notification cards, profile, speed controls, weather. Use existing unused kiosk, motorcycle, courier and two warung HD renders in meaningful views.
- Add contextual full city panorama or rendered scene; don't bake labels or stats into art. Keep sage/oatmeal palette.

## P2 — Gameplay
- Grid placement: select building, preview, validate tile occupancy and funds, confirm transaction atomically; support cancel, move, rotate if supported, and save coordinates. Branch opening still accessible from menu.
- City animation: visual-only NPC and vehicle movement; reuse paths, limit counts, pause rendering when hidden.
- Simulated clock and weather: deterministic game time; rain affects demand, logistics; day/night changes visual lighting. Economy advances consistently in live, fast-forward and offline modes without double count.
- Motorcycle courier: small payload, short routes, lower cost; model fuel, driver, trip capacity and stock transfers.
- Tutorial: first business, stock, worker, price, AFK claim, first expansion. Skippable.
- Audio: separate ambient, music and SFX sliders, mute; use legally licensed assets.
- Offline: simulate capped elapsed time, consume stock, pay operating costs from reserve; pause/degrade safely when stock/cash unavailable. Persist last settled timestamp and prevent duplicate claims.

## P3 — Online / progression / balancing
- Cloud save: authenticated player, versioned save schema, local migration, conflict handling, server validation; avoid overwriting newer saves.
- Leaderboard: label existing competitors NPC; real player ranking requires backend and server-validated economy.
- Franchise unlock: evaluate level 30 against desired session-based progression; do not change blindly. Provide preview and clear requirements.
- Ferris wheel Rp220m vs Rp185m starting cash: gap Rp35m; not automatically a bug. Confirm intended early target and time-to-afford from actual net income. Consider cheaper first attraction rather than inflating cash.
- Test 1, 7, 30, 90, 180 simulated days with multiple strategies and shocks; monitor profit, liquidity, stockouts, debt, time-to-upgrade and offline claims. Include deterministic seeded tests, no negative stock, no duplicate transactions, no money creation from internal transfers.

This is a proposed backlog based on the review, not verified against the repository.
