# Indian Monuments

Twenty-five Indian landmarks in interactive 3D, made entirely in code with [three.js](https://threejs.org/):
no model files, no scans. Walk round each one, move the sun, name its parts.

**[Open the live site](https://indian-monuments-delta.vercel.app)** · [All twenty-five, with pictures and facts](monuments.md)

| ![Meenakshi Temple](assets/views/meenakshi-temple.png) | ![Adiyogi Shiva Statue](assets/views/adiyogi.png) | ![Konark Sun Temple](assets/views/konark-sun-temple.png) |
| :---: | :---: | :---: |
| Meenakshi Temple | Adiyogi Shiva Statue | Konark Sun Temple |

- **Lifelike:** weathered carved stone, trees, turf and towns, under a sun that stands where it does at the monument's latitude.
- **Anatomy view:** labels the parts of each building.
- **Phones** load lighter models; slow computers shed detail by themselves.

## Run locally

No build step; three.js loads from a CDN.

```bash
npx serve .
```

## Structure

```text
js/main.js             the app            js/data.js             facts for each monument
js/monuments/<id>.js   the building       js/details/<id>.js     its finer parts and setting
js/real/, js/parts/    shared kits        assets/                pictures, textures, baked carvings
tools/                 checks, picture tools and the carving bakery
```

Checks: `cd tools && npm ci --legacy-peer-deps && npm run check` (registry, heights, triangle budgets, flicker).
Every push to `main` deploys to Vercel.

## Credits

Chosen from the 250 of [Monuments of India](https://github.com/amananandrai/monuments-of-india), whose
[guides](https://github.com/amananandrai/monuments-of-india/tree/main/docs) explain how the models are drawn.
Textures: [Poly Haven](https://polyhaven.com) and [ambientCG](https://ambientcg.com) (CC0). Trees:
[EZ-Tree](https://github.com/dgreenheck/ez-tree) by Daniel Greenheck (MIT). Map: [Natural Earth](https://www.naturalearthdata.com)
(public domain). Fonts: Anek by Ek Type (SIL OFL), and Amiri for the Taj Mahal's inscription, which is set in modern type, not copied from
Amanat Khan's hand.

Code: [MIT](LICENSE). Textures, map and fonts keep their own licences.
