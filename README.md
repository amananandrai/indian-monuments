# Monuments of India: a selection of twenty

Twenty landmarks from [Monuments of India](https://github.com/amananandrai/monuments-of-india), a set of 250 Indian monuments built in interactive
3D with [three.js](https://threejs.org/): the ten most finely modelled, and the ten with the most
labelled parts among the rest. Every model is made in code: there are no model files or scans to
download.

| ![Meenakshi Temple](assets/views/meenakshi-temple.png) | ![Victoria Memorial](assets/views/victoria-memorial.png) | ![Konark Sun Temple](assets/views/konark-sun-temple.png) |
| :---: | :---: | :---: |
| Meenakshi Temple | Victoria Memorial | Konark Sun Temple |

A picture and the facts for each: **[States and monuments](monuments.md)**.

## The ten most finely modelled

| # | Monument | State | Triangles in the building | Labelled parts |
| ---: | --- | --- | ---: | ---: |
| 1 | [Meenakshi Temple](https://monuments-of-india-nu.vercel.app/#meenakshi-temple) | Tamil Nadu | 599,270 | 17 |
| 2 | [Victoria Memorial](https://monuments-of-india-nu.vercel.app/#victoria-memorial) | West Bengal | 577,708 | 14 |
| 3 | [Konark Sun Temple](https://monuments-of-india-nu.vercel.app/#konark-sun-temple) | Odisha | 551,210 | 13 |
| 4 | [Vittala Temple, Hampi](https://monuments-of-india-nu.vercel.app/#vittala-temple-hampi) | Karnataka | 492,946 | 16 |
| 5 | [Nageshwar Temple](https://monuments-of-india-nu.vercel.app/#nageshwar-temple) | Gujarat | 437,210 | 18 |
| 6 | [Lepakshi Temple](https://monuments-of-india-nu.vercel.app/#lepakshi-temple) | Andhra Pradesh | 437,000 | 21 |
| 7 | [Adiyogi Shiva Statue](https://monuments-of-india-nu.vercel.app/#adiyogi) | Tamil Nadu | 392,113 | 3 |
| 8 | [La Martinière College](https://monuments-of-india-nu.vercel.app/#la-martiniere-lucknow) | Uttar Pradesh | 379,582 | 10 |
| 9 | [Lingaraja Temple](https://monuments-of-india-nu.vercel.app/#lingaraja-temple) | Odisha | 378,789 | 17 |
| 10 | [Mumbai Airport Terminal 2](https://monuments-of-india-nu.vercel.app/#mumbai-airport-t2) | Maharashtra | 358,178 | 5 |

All 250 models were built at the desktop level and ranked by the triangles in the building itself,
as `tools/check-detail.mjs` counts them: trees, terrain, water and other surroundings are left out.

## The ten with the most labelled parts

| # | Monument | State | Labelled parts | Pieces labelled |
| ---: | --- | --- | ---: | ---: |
| 1 | [Chittorgarh Fort](https://monuments-of-india-nu.vercel.app/#chittorgarh-fort) | Rajasthan | 29 | 471 |
| 2 | [Kumbhalgarh Fort](https://monuments-of-india-nu.vercel.app/#kumbhalgarh-fort) | Rajasthan | 29 | 170 |
| 3 | [Kashi Vishwanath Temple](https://monuments-of-india-nu.vercel.app/#kashi-vishwanath-temple) | Uttar Pradesh | 25 | 249 |
| 4 | [Virupaksha Temple, Hampi](https://monuments-of-india-nu.vercel.app/#virupaksha-temple-hampi) | Karnataka | 23 | 218 |
| 5 | [Trimbakeshwar Temple](https://monuments-of-india-nu.vercel.app/#trimbakeshwar-temple) | Maharashtra | 23 | 103 |
| 6 | [Taj Mahal](https://monuments-of-india-nu.vercel.app/#taj-mahal) | Uttar Pradesh | 23 | 94 |
| 7 | [Dwarkadhish Temple](https://monuments-of-india-nu.vercel.app/#dwarkadhish-temple) | Gujarat | 22 | 555 |
| 8 | [Pattadakal Temples](https://monuments-of-india-nu.vercel.app/#pattadakal-temples) | Karnataka | 22 | 195 |
| 9 | [Bhimashankar Temple](https://monuments-of-india-nu.vercel.app/#bhimashankar-temple) | Maharashtra | 22 | 64 |
| 10 | [Red Fort](https://monuments-of-india-nu.vercel.app/#red-fort) | Delhi | 21 | 795 |

The other 240 were ranked by the number of different components their Anatomy view names, counted by
`tools/check-anatomy.mjs`. Ties go to the monument with more pieces labelled in all (a fort's every
bastion counts as a piece). Links open the model on the full site.

## Run locally

A static site with no build step. three.js 0.160 loads from a CDN. Serve the folder with any
static server:

```bash
npx serve .
```

## Structure

```text
index.html, css/style.css   the page and its styling
js/main.js                  the app: scene, loading, camera, list, plaque
js/data.js                  the twenty monuments: facts, and how to load each
js/monuments/<id>.js        one file per monument: the masses
js/details/<id>.js          one file per monument: finer architecture and the setting
js/helpers.js, js/parts/    the shared kit the monuments are built from
assets/                     views, thumbnails and photo textures
monuments.md                the twenty by state (generated)
tools/                      headless checks and picture tools
```

The [guides](https://github.com/amananandrai/monuments-of-india/tree/main/docs) to the shared parts, the camera and Anatomy views, and how the
models are drawn are in the full repository.

## Checks

```bash
cd tools
npm install
npm run check     # registry, filters, heights, triangle budgets and flicker
npm run detail    # how finely each monument is modelled
npm run anatomy   # the parts each monument has labelled
```

## Credits

- **Photo textures** in `assets/textures` are from [Poly Haven](https://polyhaven.com) (CC0).
- **Map data:** [Natural Earth](https://www.naturalearthdata.com) (public domain), simplified into
  `js/india-map.js`.
- **Fonts:** Rozha One and Hind (SIL Open Font License).

## License

The code is [MIT](LICENSE). Textures, map data and fonts keep the licenses named above.
