# PHC home page demo

A coded version of the Pure House Cleaning home page (v2) from the brand canvas, for review with MG. Plain HTML, CSS and JavaScript: no build step, no npm.

## View it

Double-click index.html, or serve the folder (for example `python3 -m http.server 8000`).

## Deploy to Vercel

Import the repo in Vercel and pick Framework preset **Other**. Leave the build command empty and the output directory as the root. Or run `npx vercel` in this folder. The page has `noindex` while it is a demo.

## Files

```
index.html   the page
css/main.css all styles (BEM blocks, Bootstrap 5 breakpoints 576/768/992/1200/1400)
js/main.js   one plain script (works on double-click): header (dropdowns, mobile menu), reveal, price check, slider, accordion, compare, tilt, sticky CTA
img/         photos (webp), team, before/after, brand logos, office maps (svg), logos
```

Reduced motion (`prefers-reduced-motion`) turns all animation off.

## Content notes

- Photos are free Unsplash stand-ins until PHC has its own shoot. Before/after photos are from PHC jobs.
- Review cards are placeholders: use real Google reviews only.
- Anything marked `[confirm]` still needs MG's sign-off. Prices are the live price page averages (March 2022).
