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

## Round 3 (1 Dec 2026)
- The map now starts as soon as the engine has loaded, with only our own far-view tiles and clouds. The outside imagery is added afterwards, and which outside address answered is remembered for a week.
- Sentinel-2 blends in from zoom 5 and is full by 6 (`?s2in=` moves it).
- `towns/mid.json`: towns of 15,000+ people; `towns/c_<lat>_<lng>.json`: towns of 1,000 to 15,000 in 10-degree squares, fetched only for the area in view. Source: GeoNames (CC BY 4.0), via the npm package all-the-cities. Towns already in `places.json` are left out.
- Label levels are whole numbers, because the map applies them per tile level.

## globe3.js (1 Dec 2026): the replacement for the Home globe
- `proto/globe3.js` is built by `python3 tools/build_globe3.py` from `vv-globe.js` (the interface: cards, emergency card, views, region chips, countdown and checklist, recent-changes strip, search, analytics, `data-vv` hooks, `?c=` links) and `tools/globe3_src.js` (the MapLibre map engine from `globe2.js`). Do not edit `globe3.js` by hand.
- The interface code is taken from `vv-globe.js` unchanged apart from three small patches listed in the build script, so both globes behave the same.
- `globe2.js` is kept for regenerating the still pictures (`?still=1`).

## 2 Dec 2026: space look and tightening (scripts 0.9.0)
- Tunables in the page address: `stars` (0 hides, 1 default), `stard` (how many stars), `starb` (how bright), `sun` (lit-side shading, 0 off),
  `space` (how dark the backdrop goes, 0 = flat navy), `edge` (how far the backdrop and stars fade into the page around the box; 0 = hard box), `glow` and `rim` (atmosphere), `clouds`. Defaults from 2 Dec: stard 1.4, starb 1.2, sun 0.6.
- The still pictures now have a transparent background so the space gradient shows behind them (captured with globe2.js `?still=1`, then cut to the disc).
- The engine draws the globe larger away from the equator (1/cos latitude); all size sums (rim, stars, fit, chips, tour) now include it.

## 2 Dec 2026 (later): opening sequence and load (scripts 0.11.0)
- Opening: the live globe is first shown as a bare planet identical to the still, so the crossfade is invisible; shading, borders and names then
  fade in, and a slow idle turn eases in from rest. The spotlight tour makes its first move only after `tour` seconds of turning.
- Tunables: `spin` (degrees a second, default 2.5, 0 = no turn), `tour` (seconds before the tour's first move, default 8, `tour=off` = no automatic tour),
  `fly` (milliseconds for a tour flight, default 3200; chip and card flights take at least 45% of it), `hold` (minimum milliseconds the still shows
  before the crossfade, default 650), `warm=1` (fetch the first-view tiles early; off by default).
- Load: shading and names are prepared while the first tiles arrive; cloud tiles are a quarter of their old size in bytes for the first view;
  the engine's worker file is preloaded from the page header; stars are drawn after the first paint.
- Selecting a country no longer makes the map rebuild its border layer (a per-country flag is used instead).
- `?debug` now also lists long tasks (script work over 50 ms) with the time each happened.

## 2 Dec 2026 (evening): calmer turn, work-free handover (scripts 0.12.0)
- Idle turn default 1.7 degrees a second (`spin`), easing in over a few seconds. Tour first move after 10 s (`tour`).
- Tour order now runs Honduras, Costa Rica, Mexico, Peru, Morocco, Portugal, Iceland, Italy, Greece, Kenya, South Africa, India, Thailand, Cambodia, Japan, New Zealand,
  so early moves are short. Flights take longer the further they go (up to 1.9 times `fly`).
- Handover: the live globe draws underneath the still from the start; the still then fades out (compositor only). No style changes run at the handover.

## 2 Dec 2026 (night): motion matched to the previous globe (scripts 0.13.0)
Reference: `vv-globe.js` (globe.gl 2.46.2). Values read from it and reproduced:
- No idle turn (`autoRotate=false`). `spin` stays as a tunable, default 0.
- Tour: first move 4.2 s after the globe appears; each move 2.3 s (`fly`), cubic ease in and out, latitude/longitude/distance interpolated
  directly with the longitude taking the shortest way; 6.5 s on a country with a note, 4.3 s otherwise; 9 s of no interaction before it resumes.
  Order unchanged: Honduras, Italy, Japan, Kenya, Peru, Cambodia, Greece, Costa Rica, Morocco, Thailand, Iceland, South Africa, Mexico, New Zealand, India, Portugal.
- Gold line on every tour move after the first: faint full line rgba(212,185,124,0.30), 0.25 degrees wide; bright dash rgba(255,236,190, up to 0.95),
  0.55 degrees wide, 35% of the line long, starting 30% along and moving one line-length per 2.4 s; both removed when the move ends.
Differences that remain: the line lies on the surface (the old one arched above it); the tour frames the whole disc inside the box
(the old one, at altitude 1.3, was slightly larger than its box); the opening is the still picture, not the old fly-in from far away.
`?arct=0.2` holds the dash at one moment, for checking only.

## 2 Dec 2026 (late): raised gold line (scripts 0.14.0)
- The tour's gold line now arches above the globe (same height rule as the previous globe: half the distance times 0.38), drawn on a transparent
  layer over the map and re-placed every frame; its soft shadow lies on the surface. Gold base line, brighter and wider dash with a glowing head.
- Tunables: `arcw` (width, default 1), `arcb` (brightness, default 1), `arch` (height of the arch, default 1; 0 = flat). `arct` holds the dash for checking.
- Tour timing and the no-idle-turn default are unchanged.

## 2 Dec 2026 (Robert's decision): continuous turn, no tour (scripts 0.15.0)
- The automatic country-to-country tour is off. The globe loads, then turns slowly and continuously in one direction (`spin`, default 3 degrees a second).
  Touching it, searching or opening a country stops the turn; it eases back in after `idle` seconds (default 6) of no activity.
- `lines=1` adds one decorative gold arc at a time between two destinations, a few seconds apart (off by default; `lines=2` doubles how often).
- `tour=4.2` brings the old tour back for comparison.

## 2 Dec 2026 (fix): the turn now resumes (scripts 0.15.1)
- Fault 1: opening a country by clicking it could start the camera move a fraction of a frame "before zero", which gave the map an invalid
  value and left it frozen for the rest of the visit. The move is now clamped to start at zero.
- Fault 2: the view buttons, the search box and "I'm there now" stopped the turn without scheduling its return. Every touch now schedules it.
- Fault 3: the turn was only allowed at the far view, so it never came back after a region chip or zooming in. It now resumes at any distance,
  slower the closer in you are (same pace across the screen). It still never turns while a country card is open.

## 2 Dec 2026 (fix): atmosphere glow no longer cut in a straight line (scripts 0.15.3)
- Fault: the glow is drawn wider than the planet (planet diameter / 0.8), so on a small zoom-in it reached the box edge before the planet did
  and the box cut it in a straight vertical line. The soft box-edge fade meant for this never reached the glow: the glow's own lit-side mask,
  set from script, overrode it, and the fade was measured against the glow's size instead of the box.
- Fix: the glow's mask now combines the lit-side shading with a fade towards each box edge, measured in the box's frame and recomputed on every
  zoom step and window resize. At the far view the fade is 2% of the box (no visible change); it grows to 7% as the planet nears the box edge.
- 0.15.2 carried this change with a slip (the lit-side mask was reset before use, so the fade never applied); 0.15.3 is the working version.

## 2 Dec 2026 (Robert's request): the turn drifts back out to the far view (scripts 0.15.4)
- When the idle turn resumes after a country, a chip or a hand zoom, the globe now also eases back out to the opening distance and the opening
  latitude while it turns, starting gently. `out` sets how quickly (seconds, default 3.5; `out=0` keeps the zoom it was left at).
  It never moves while a country card is open, and any touch stops it.

## 2 Dec 2026 (Robert's request): shorter pause after a card is closed (scripts 0.15.5)
- After a country card is closed, the turn and the drift back out now start after `shut` seconds (default 2; 0.15.6) instead of `idle` (6). The turn eases in, so movement is first visible about a second later.
  `idle` still applies after a drag, a zoom or any other touch on the globe.
- 0.15.7: the pause after a card closes is now held by the map engine itself (`shut`, default 2.5 s), so it is the same whether the country was opened by a click, the search box or a page button. Before this, a country opened from a page button resumed the turn at once.

## 2 Dec 2026 (header and top review): headline (scripts 0.16.0)
- Desktop headline up from 62 px to 68 px at most (4.6vw), the largest that still fits the text column beside the globe.
- "Stay Safe." is set in italic, in the lighter gold, as the live site sets it in italic. The italic face of Cormorant Garamond 600 is now loaded.

## 6 Dec 2026: "Email me these dates" sends for real (scripts 0.17.0)
- The form on the country card now posts to the `vv-email-dates` Cloudflare Worker (`CFG.mailUrl` overrides the address). Success shows "Sent."; a second country for the same address shows the approved members message with a "See membership" link (`CFG.plans`, default `#plans`, falling back to the page's plans heading); a resend or daily cap shows "We've already sent these dates."
- The Worker sends from dates@vital-voyager.com, limits each address to one country, and accepts requests only from the site and staging addresses. Its source is kept in `worker/vv-email-dates.js`.

## 7 Dec 2026: members skip the one-country rule on "Email me these dates" (branch globe3-0.18.0-member-bypass)

Robert chose "checked by server". On vital-voyager.com only, when the site reports a signed-in Voyager or Elite
account, the form sends that visitor's own sign-in token with the request. The Worker (worker/vv-email-dates.js)
asks the membership database who the token belongs to and what plan the account is on; nothing the page claims is
trusted. A confirmed member skips the one-country rule and is limited to 20 emails a day per account. Any failure
(no token, expired sign-in, database unreachable, Explorer account) falls back to the ordinary rule.

Worker settings: SUPABASE_ANON_KEY (required; the check is off until it is set), MEMBER_BYPASS=off (switch),
PAID_TIERS and SUPABASE_URL (optional). The staging address cannot see a sign-in, so the member path only runs on
the live domain. Not yet confirmed against the real database: that profiles is keyed by `id` and that a signed-in
account can read its own row.
