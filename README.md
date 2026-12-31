# Monuments of India: a selection of twenty-five

**Live site: https://indian-monuments-delta.vercel.app**

Twenty-five landmarks from [Monuments of India](https://github.com/amananandrai/monuments-of-india), a set of 250 Indian monuments built in interactive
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
| 1 | [Meenakshi Temple](https://indian-monuments-delta.vercel.app/#meenakshi-temple) | Tamil Nadu | 599,270 | 17 |
| 2 | [Victoria Memorial](https://indian-monuments-delta.vercel.app/#victoria-memorial) | West Bengal | 577,708 | 14 |
| 3 | [Konark Sun Temple](https://indian-monuments-delta.vercel.app/#konark-sun-temple) | Odisha | 551,210 | 13 |
| 4 | [Vittala Temple, Hampi](https://indian-monuments-delta.vercel.app/#vittala-temple-hampi) | Karnataka | 492,946 | 16 |
| 5 | [Nageshwar Temple](https://indian-monuments-delta.vercel.app/#nageshwar-temple) | Gujarat | 437,210 | 18 |
| 6 | [Lepakshi Temple](https://indian-monuments-delta.vercel.app/#lepakshi-temple) | Andhra Pradesh | 437,000 | 21 |
| 7 | [Adiyogi Shiva Statue](https://indian-monuments-delta.vercel.app/#adiyogi) | Tamil Nadu | 392,113 | 3 |
| 8 | [La Martinière College](https://indian-monuments-delta.vercel.app/#la-martiniere-lucknow) | Uttar Pradesh | 379,582 | 10 |
| 9 | [Lingaraja Temple](https://indian-monuments-delta.vercel.app/#lingaraja-temple) | Odisha | 378,789 | 17 |
| 10 | [Mumbai Airport Terminal 2](https://indian-monuments-delta.vercel.app/#mumbai-airport-t2) | Maharashtra | 358,178 | 5 |

All 250 models were built at the desktop level and ranked by the triangles in the building itself,
as `tools/check-detail.mjs` counts them: trees, terrain, water and other surroundings are left out.

## The ten with the most labelled parts

| # | Monument | State | Labelled parts | Pieces labelled |
| ---: | --- | --- | ---: | ---: |
| 1 | [Chittorgarh Fort](https://indian-monuments-delta.vercel.app/#chittorgarh-fort) | Rajasthan | 29 | 471 |
| 2 | [Kumbhalgarh Fort](https://indian-monuments-delta.vercel.app/#kumbhalgarh-fort) | Rajasthan | 29 | 170 |
| 3 | [Kashi Vishwanath Temple](https://indian-monuments-delta.vercel.app/#kashi-vishwanath-temple) | Uttar Pradesh | 25 | 249 |
| 4 | [Virupaksha Temple, Hampi](https://indian-monuments-delta.vercel.app/#virupaksha-temple-hampi) | Karnataka | 23 | 218 |
| 5 | [Trimbakeshwar Temple](https://indian-monuments-delta.vercel.app/#trimbakeshwar-temple) | Maharashtra | 23 | 103 |
| 6 | [Taj Mahal](https://indian-monuments-delta.vercel.app/#taj-mahal) | Uttar Pradesh | 23 | 94 |
| 7 | [Dwarkadhish Temple](https://indian-monuments-delta.vercel.app/#dwarkadhish-temple) | Gujarat | 22 | 555 |
| 8 | [Pattadakal Temples](https://indian-monuments-delta.vercel.app/#pattadakal-temples) | Karnataka | 22 | 195 |
| 9 | [Bhimashankar Temple](https://indian-monuments-delta.vercel.app/#bhimashankar-temple) | Maharashtra | 22 | 64 |
| 10 | [Red Fort](https://indian-monuments-delta.vercel.app/#red-fort) | Delhi | 21 | 795 |

The other 240 were ranked by the number of different components their Anatomy view names, counted by
`tools/check-anatomy.mjs`. Ties go to the monument with more pieces labelled in all (a fort's every
bastion counts as a piece). Links open the model on the live site.

## The lifelike redesign

Konark, the Taj Mahal, the Red Fort, the Meenakshi Temple, the Victoria Memorial, the Vittala and
Virupaksha temples at Hampi, Lepakshi, Pattadakal, the Lingaraja, Trimbakeshwar, Kashi Vishwanath,
Dwarkadhish, Bhimashankar and Nageshwar, the forts of Chittorgarh and Kumbhalgarh, La Martinière and Mumbai's Terminal 2, are rebuilt in the new
manner, and the Gateway of India, India Gate, Charminar, the Sanchi Stupa and the Ram Mandir were added in it;
Adiyogi alone has the new light and sky and still its plainer model.

- **Carving:** friezes, wheels, animals and dancers are sculpted as fields and baked to maps and
  compact meshes (`tools/bake`), then laid on masonry that weathers by position: crust, lichen, damp.
- **Mughal stone:** polished marble and red sandstone laid in slabs (`js/real/dressed.js`), with inlay, screens,
  net vaults and the inscription drawn and baked by `tools/bake/bake-mughal.mjs`; arches, half-domed recesses,
  onion domes and kiosks come from one kit (`js/real/mughal.js`). The inscription is the opening of Surah
  Ya-Sin in a modern type (Amiri), not a copy of Amanat Khan's hand.
- **Painted stucco:** seven gods, guardians and musicians and a horned mask are sculpted as fields, each part
  naming its paint (`tools/bake/deities.js`), thinned to three weights and set on the gopurams by the thousand,
  every copy in its own colours (`js/real/stucco.js`).
- **Classical work:** columns, entablatures, balustrades and windows for the Victoria Memorial (`js/real/classical.js`).
- **Vijayanagara halls:** composite pillars, yalis with their riders, curved granite eaves and boulder country
  (`js/real/southern.js`, beasts sculpted in `tools/bake/hampi.js`).
- **Chalukya temples:** walls of niches and pierced windows, porches, and the storeyed and curved towers of
  Pattadakal (`js/real/chalukya.js`).
- **Northern towers:** the Odishan curved tower and stepped hall, their miniature towers and niches, and the
  star-shaped Bhumija tower and stepped domes of the Deccan (`js/real/kalinga.js`).
- **The great Shiva of Nageshwar:** sculpted and painted from photographs of the statue
  (`tools/bake/shiva.js`, `js/real/statue.js`).
- **Painted walls, lettering and pierced screens** (`js/real/house.js`), used for Charminar, India Gate and the Gateway.
- **Terminal 2's ceiling:** thirty columns whose lattice opens into some nine thousand coffers, laid out from the architects'
  drawing of one bay (`js/real/coffers.js`), with glass walls, panels and pavements to match (`js/real/modern.js`), and plain
  aircraft and cars (`js/real/vehicles.js`).
- **Towns:** monuments that stand in a town have plain houses round them, not trees (`js/real/city.js`).
- **Light:** the sun stands where it does at the monument's latitude at the hour chosen on the arc, and
  the sky, its clouds, the haze and the exposure follow from it.
- **Setting:** trees with photographed leaves, coconut palms built leaflet by leaflet, turf in blades.
- Phones load lighter sculptures and fewer leaves. A slow computer sheds sharpness, then occlusion,
  then grass.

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
js/data.js                  the twenty-five monuments: facts, and how to load each
js/real/                    the lifelike kit: weathered carved stone, sky and sun, trees, turf
js/monuments/<id>.js        one file per monument: the masses
js/details/<id>.js          one file per monument: finer architecture and the setting
js/helpers.js, js/parts/    the shared kit the monuments are built from
assets/                     views, thumbnails and photo textures
assets/real/                carvings, sculptures and trees baked by tools/bake
assets/hero/                the home page's pictures (tools/shoot-hero.mjs)
monuments.md                the twenty-five by state (generated)
tools/                      headless checks and picture tools
```

The [guides](https://github.com/amananandrai/monuments-of-india/tree/main/docs) to the shared parts, the camera and Anatomy views, and how the
models are drawn are in the full repository.

## Deploy

Hosted on Vercel as a static site. Every push to `main` deploys to production.

## Checks

```bash
cd tools
npm install
npm run check     # registry, heights, triangle budgets and flicker
npm run detail    # how finely each monument is modelled
npm run anatomy   # the parts each monument has labelled
```

## Credits

- **Photo textures** in `assets/textures` are from [Poly Haven](https://polyhaven.com) (CC0).
- **Map data:** [Natural Earth](https://www.naturalearthdata.com) (public domain), simplified into
  `js/india-map.js`.
- **Trees:** grown with [EZ-Tree](https://github.com/dgreenheck/ez-tree) by Daniel Greenheck (MIT), with its leaf, turf
  and soil pictures; bark by [ambientCG](https://ambientcg.com) (CC0).
- **Font:** Anek, by Ek Type (SIL Open Font License).

## License

The code is [MIT](LICENSE). Textures, map data and fonts keep the licenses named above.
