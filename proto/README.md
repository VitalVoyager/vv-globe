# proto/ : globe prototype (test page only)

`globe2.js` is a prototype of a replacement homepage globe built on MapLibre GL JS (BSD licence) with tiled imagery.
It is used only on the staging test page `/globe-test`. The production globe is `vv-globe.js` in the repository root.

- Far view: NASA Blue Marble, served by NASA GIBS.
- Closer view: Sentinel-2 cloudless 2016 by EOX IT Services GmbH (CC BY 4.0). Only the 2016 layer is used.
- `still-2000.webp`, `still-1000.webp`: the still picture shown before the live globe takes over (made from NASA Blue Marble).
- Add `?debug` to the page address to see load timings, slow frames and tile counts on your own machine.
