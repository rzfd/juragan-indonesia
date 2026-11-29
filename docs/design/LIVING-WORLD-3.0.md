# Juragan Indonesia 3.0 — Living Business World

Approved direction: fullscreen browser city, soft stylized isometric buildings, pastel sage/cream/dusty blue/terracotta. Reference composition: top player HUD, left feature rail, bottom construction controls, right weather and regional map. The supplied concept image is not a runtime background. Buildings must remain individual interactive assets.

## Implementation in this branch
Persistent SVG world, existing feature panels over the world, clickable businesses, drag and zoom, fullscreen, existing delta-time JS motion engine. Existing economy retained. Login/register uses optional Supabase Auth REST with email confirmation; guest mode remains available. Authenticated saves are browser-local and keyed by account ID; no cloud synchronization for Supabase accounts yet.

## Configure auth
Before the game script, set window.JURAGAN_AUTH = {url: 'https://YOUR_PROJECT.supabase.co', anonKey: 'YOUR_PUBLIC_ANON_KEY'}. Enable email authentication and configure confirmation redirects in Supabase. Never use a service-role key. No credentials are committed. Session is in memory; reload returns to guest gate. Production session refresh, password reset, RLS-backed cloud saves and server-authoritative economy remain follow-up work.

## Next phase
PixiJS renderer, sprite atlas walk cycles, camera inertia, pinch zoom, responsive QA, full visual parity, 60/120 FPS profiling. This branch is an incremental SVG implementation, not a completed PixiJS migration. Test all feature panels and account isolation before merging.
