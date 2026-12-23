# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Mala Paris 麻辣巴黎: a browser game. Pick a real Paris malatang restaurant, fill a bowl without seeing its weight, guess the price, choose the broth, then get the bill. Plain HTML, CSS and Canvas 2D with no dependencies, build step, linter or test suite.

## Running

Open `index.html` directly, or `python3 -m http.server 8000`. Scripts are classic `<script>` tags, not ES modules, so that `file://` works. Google Fonts is the only network request, and system fonts are the fallback.

## Architecture

Scripts load in order (`data → sprites → audio → scene → game`) and share globals: `SHOPS`, `ITEMS`, `BROTHS`, `bill()`, `Sprites`, `Sound`, `Scene`.

- `game.js` owns state, rules and the DOM. `go(screen)` moves through title → shops → pick → till → broth → bill, and `enter[screen]` runs setup.
- `scene.js` owns everything on canvas and knows no rules. `game.js` calls only the methods in its final `return`. Bowl pieces exist in both files, linked by `uid`, so add and remove them in both.
- There are two canvases: `#stage` behind the DOM, and `#fx` above it, for tongs flying out of the trays.
- `place()` in `scene.js` positions the bowl per screen. Its 820px breakpoint must match the one in `style.css`.
- A new ingredient needs an entry in `CATEGORIES` (`data.js`) and a painter with the same id in `sprites.js`. Painters draw flat shapes in a 100×100 box; the paper edge and shadow are added automatically.

## Restaurant data

- Every price in `SHOPS` needs a source and URL. Restaurants without a published price per 100 g go in `UNPRICED`; never estimate one.
- `min` is set only where a source states a minimum weight, and is billed as a floor.
- Ingredient weights (`g`) are game estimates, not restaurant data.
