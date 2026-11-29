# Living 3D city

Open **Buka Kota 3D** from the dashboard. The HTML bundles Three.js r170 and the GLB files. The 3D view requires WebGL2. Closing it or losing the WebGL context returns you to the 2D game.

- **Peta** opens the isometric view. Drag to orbit, use the wheel or +/− to zoom, or tap a building to manage, move, or rotate it. Selling opens the existing confirmation on the business page.
- **Jelajah** supports WASD, arrows, or touch directions, with drag to look. The collision boundary allows walking around lots. Approach the front of an owned Warung Nasi to enter it.
- **Bangun** previews the footprint before confirmation. Both maps use the same lot, road, region, cash, energy, and save checks.
- **Jeda** pauses the shared simulation while leaving the camera controls available.

## Warung Nasi

Build a warung, select it in Peta, and choose **Masuk warung**. You can walk inside, see the shelves, check the latest cashier sales, and buy reserve stock. The supplier purchase uses the existing cash and materials ledger. Hourly sales draw from the reserve first, then use the existing automatic supplier contract. The customer animation observes those hourly sales. The shared business upgrade transaction adds an exterior display. Staff assignment uses the existing business management page.

Pedestrians and ambient traffic share the junction and yield before crossing. Warehouse transfers use the existing fleet rules, and the 3D city shows a bounded sample of those transfers as courier arrivals. An overnight or offline catch-up goes through the same economy without replaying its transactions in 3D.

Fixed scenery uses instancing. The neighborhood includes original ground and paving textures, verge drainage, painted crossings, power lines, banana plants, and street-facing houses. The warung uses dedicated warm lighting when entered. The renderer limits shadow refresh and can reduce pixel ratio and remove shadows under sustained frame pressure. The HUD shows measured FPS and quality mode. Use the browser benchmark to measure the current build on a specific device.
