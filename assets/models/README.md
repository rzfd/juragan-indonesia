# Juragan Indonesia 3D models

These models were created for Juragan Indonesia with a Blender Python script. The script produces the meshes, material colors, skeleton, and animation curves. The models contain no third-party meshes, textures, motion capture, logos, or fonts. They ship under the project's terms and have no separate license grant.

To regenerate both assets with Blender 4.3, run this from the repository root.

```sh
blender --background --threads 2 --python-exit-code 1 --python tools/build_models.py
```

The models use the game world's units, with Y up, +Z facing the street, and the origin at ground level.

| File | Contents |
| --- | --- |
| `warung.glb` | Open-front warung with a genteng roof, striped awning, shelving, packaged goods, and a cashier counter. The scene includes `Doorway`, `Shelf`, `Cashier`, and `Sign` attachment nodes. |
| `warung-staff.glb` | Aproned shopkeeper with a 13-joint skeleton. The in-place animation clips are `Idle`, `Walk`, `Run`, `Work`, `Carry`, and `Sit`. |

The building's floor is at Y = 0.08. Its walls occupy X = ±1.37 and extend from Z = −1.32 to the posts near Z = +1.25. The threshold and awning overhang the front. The main entrance is centered at X = 0. The signboard has room for the business name at its `Sign` attachment.
