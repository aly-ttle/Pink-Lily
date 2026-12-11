# Lily Bouquet 🌸

A birthday card drawn entirely with code. Three pink lilies and a bud grow under a night
sky, then sway in the wind while pollen floats up and loose petals drift down.
No images are used: every petal, hair and speckle is painted with JavaScript on `<canvas>`.

Nothing to tap: it grows by itself as soon as the page loads, each lily blooms with a burst of light and sparks, and then everything keeps swaying. Reload the page for a new bouquet.

## Project structure

```
lily-bouquet/
├── index.html      page markup and the birthday heading
├── css/
│   └── style.css   layout, heading style, layer styling
└── js/
    └── lily.js     all the drawing and animation
```

## Run it locally

Open `index.html` in any modern browser. No build step or install is needed.
(An internet connection is only used to load the Google Fonts for the text.)

## Deploy on GitHub Pages

1. Create a new repository on GitHub.
2. Upload the contents of this folder, keeping `css/` and `js/` as folders.
3. Go to **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then save.
5. After a minute, it's live at `https://<your-username>.github.io/<repo-name>/`.

## Customize

| What | Where |
| --- | --- |
| Heading text | `<h1 class="title">` in `index.html` |
| Heading font, color, size, glow | `.title` in `css/style.css` |
| Flower positions, sizes and rotation | `L.F` array in `size()` in `js/lily.js` (each entry is `[x, y, scale, rotation]`) |
| Petal colors | `petalCol()` in `js/lily.js` (hue 336 is the pink) |
| Sway strength and speed | `frame()` in `js/lily.js` (the `.028` and `.009` numbers, and the `f` values in `size()`) |
| Number of pollen specks / falling petals | `init()` in `js/lily.js` (`40` and `7`) |
| Growth speed | each `t0` and `dur` value in `build()` |
| Same bouquet every visit | `var seed` near the bottom of `js/lily.js` (set it to a fixed number like `7`) |
| Sky, haze, stars, moon | `drawBg()` in `js/lily.js` |
| Grass | `drawFg()` in `js/lily.js` |
| Shooting star timing | `nextShoot` in `js/lily.js` |

## How it works

- Each petal, leaf and stem is a curve with a width. The painting is made by dropping
  thousands of tiny brush strokes along it, which gives the fuzzy, hand-painted look.
- Each lily (with its stem and leaves) and the bud is drawn on its **own canvas layer**.
  JavaScript skews each layer with a CSS transform, so they sway independently on the GPU
  without redrawing anything. A slow "wind" value makes the sway swell and fade.
- Pollen and falling petals are drawn on a separate overlay canvas.
- The night sky (gradient, pink haze, stars, crescent moon) is painted once behind everything, and the grass once in front. The grass sways slightly with the wind.
- Three butterflies (violet, gold and blue) flutter around the bouquet once it has grown. Their wings flap and their paths loop in slow figure-eights. Change `bf` in `init()` to move them, recolor them or add more.
- Twinkling stars, a shooting star every so often, and the bloom bursts are drawn on the overlay canvas.
- If a visitor has "reduce motion" turned on, the bouquet is drawn instantly and the
  swaying, pollen, falling petals, twinkles and bursts are skipped.

## Browser support

Any current version of Chrome, Edge, Firefox or Safari.
