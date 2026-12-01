# proto/ : globe prototype (test page only)

`globe2.js` is a prototype of a replacement homepage globe built on MapLibre GL JS (BSD licence) with tiled imagery.
It is used only on the staging test page `/globe-test`. The production globe is `vv-globe.js` in the repository root.

- Far view: `tiles/far` (our own tiles, cut from the repository's NASA Blue Marble image) and `tiles/clouds` (cut from the repository's cloud image).
- Middle view: NASA Blue Marble, served by NASA GIBS.
- Close view: Sentinel-2 cloudless 2016 by EOX IT Services GmbH (CC BY 4.0). Only the 2016 layer is used.
- `places.json`: state, province and city names from Natural Earth (public domain).
- `fonts/`: Jost (SIL Open Font License, see `fonts/OFL-LICENSE.txt`), used to draw map labels without a hosted label service.
- `still-2000.webp`, `still-1000.webp`: the still picture shown before the live globe takes over.
- Add `?debug` to the page address to see load timings, slow frames and tile counts. Tuning by eye: `?s2in=`, `?s2c=`, `?s2s=`, `?s2b=`, `?bmc=`, `?bms=`, `?bmb=`, `?clouds=`, `?rim=`, `?glow=`, `?farout=`, `?hd`.
