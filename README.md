# Factory Twin

[Open the simulation](https://biomathcode.github.io/factory-twin/)

![Factory Twin 3D Fire Safety Training](docs/preview.png)

Factory Twin is a browser-based 3D factory digital twin for rehearsing workplace fire safety decisions, the PASS extinguisher technique, and emergency evacuation routes.

## Training modules

| Module | Scenario | Steps |
| --- | --- | --- |
| **Fire extinguisher** | Respond to a contained Class A fire in the assembly cell, raise the alarm, collect the ABC extinguisher, rehearse the PASS steps (Pull, Aim, Squeeze, Sweep), and evacuate to Exit A. | Raise the alarm, Assess the scene, Collect the extinguisher, Practice the PASS method, Evacuate to Exit A |
| **Emergency evacuation** | Respond to spreading smoke in the assembly cell, raise the alarm, choose evacuation over fighting the fire, and follow the marked route to Exit A. | Raise the alarm, Assess the scene, Evacuate to Exit A |

Completed modules are saved locally in `localStorage` under `factory-twin:pass` and `factory-twin:evac`.

## Exploring the factory floor

- **Views:** Switch between the interactive **3D view** and the top-down **Floor plan** view, zoom in/out, reset the camera, or enter fullscreen.
- **Equipment inspection:** Click pins in the viewport or cards in **Floor equipment** (`EQ-01` Industrial installation, `EQ-02` Conveyor line, `EQ-03` Robotic cell, `EQ-04` Staging area) to focus the camera on that asset.
- **Navigation and rendering:** Toggle **Route** to show or hide the NavCat navigation mesh path between stations, and toggle **Auto quality / Eco quality** to switch between distance-based LOD (`high` / `medium` / `low` Meshopt-compressed GLBs) and low-detail mode.
- **Safety guide:** Open the **Safety guide** dialog for OSHA fight-or-flee criteria and U.S. Fire Administration PASS guidance.

## Development

Requires Node.js 22.12 or later (CI uses Node.js 24).

```sh
npm ci
npm run dev
npm run build
```

Use `npm run preview` to serve the production bundle from `dist/`.

To generate canonical metadata, Open Graph URLs, `sitemap.xml`, and `robots.txt` for a hosted origin, pass `SITE_URL`:

```sh
SITE_URL=https://biomathcode.github.io/factory-twin/ npm run build
```

To rebuild the multi-tier Meshopt/WebP `.glb` assets in `public/assets/` from source models, run:

```sh
npm run assets -- /path/to/original-glbs
```

The [GitHub Pages workflow](.github/workflows/pages.yml) installs dependencies, builds `dist/` with `SITE_URL` from `actions/configure-pages`, and deploys to GitHub Pages on pushes to `main`.

## Model credits

The equipment models in `public/assets/` are distributed as resized, simplified, and compressed derivatives under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/):

- [Factory, industrial installation](https://sketchfab.com/3d-models/factory-industrial-installation-75d740943eee423c859e043a047ecfae) by Metazeon
- [Factory Conveyer](https://sketchfab.com/3d-models/factory-conveyer-9d847828d58d4fdaa4a94f9f02f53216) by Vova Truskov
- [Factory Robot](https://sketchfab.com/3d-models/factory-robot-1ac1b7a4e6b3468696dfaf3484cc1180) by Anch0r
- [Factory Props](https://sketchfab.com/3d-models/factory-props-ee08d29bc6cd411e845e50903e4060ca) by Thomas_Crozelon
