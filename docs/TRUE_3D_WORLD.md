# Living 3D city

Open Buka Kota 3D from the dashboard. Isometric: drag to rotate, wheel or +/- to zoom; tap a business to manage. Jelajah: WASD/arrows or touch directions, drag to look. Bangun: choose business type, tap tile, confirm. The same transaction, cash, energy, region unlock, tile rules and save are used by 2D and 3D. Existing 2D map remains available for moving/rotating/selling.

Three.js r170 loads from jsDelivr (Internet and WebGL2 required). The environment is procedural geometry with open storefronts, shelves, lights, animated actors, curved traffic route, rain, and day/night. Shop interiors are visual only; collision prevents entry. Traffic is decorative, not an economic simulation. No final GLB art, skeletal rigs or browser benchmark yet. Existing local/cloud save behavior unchanged.

Performance changes: player velocity is damped, Ferris wheel cabins remain upright, DPR adjusts after sustained slow frames, FPS uses wall-clock time, underlying dashboard refresh pauses during 3D. Actual performance gain is unmeasured. See DEVELOPMENT_MASTER.md for next implementation milestones.
