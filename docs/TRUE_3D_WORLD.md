# True 3D world prototype

- Open **Jelajah 3D** on the dashboard or city page.
- Isometric: drag to rotate, mouse wheel to zoom. Explore: WASD/arrows or on-screen direction buttons, drag to look. Escape/Tutup closes.
- Three.js r170 is lazy-loaded from jsDelivr; requires Internet and WebGL2. Existing offline 2D game remains available.
- Models are procedural primitives, not final art assets. No new economic rules, interior gameplay, 3D placement, collision with moving actors, rain particles, or GLB assets yet.
- Existing business tile locations and city clock drive the 3D scene. Scene is a snapshot at opening; re-open to see structural changes. Visual actors follow decorative routes only.
- Serve dist with python3 -m http.server 8000 and open /dist/. Validate both modes, close/reopen, mobile input, pause, lighting, WebGL fallback, and FPS before merging.
