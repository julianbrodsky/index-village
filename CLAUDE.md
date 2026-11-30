# Index Village

A top down pixel village for an S&P 500 index fund. You enter the dollars you
hold, all 500 index companies each get a house, and inside each house
machines stamp out the slice of that company's real products your dollars
account for. Forked from share-village, which asks for per-stock share counts.
Ownership is dollars / INDEX_MARKET_CAP for every company. Plain static files, no build, no deps.

Run locally (ES modules need http, not file://):

    python3 -m http.server 8321

Bump the port if the browser pane serves stale modules.

## Map of the code

| File | Owns |
| --- | --- |
| `js/config.js` | Every tunable number and colour. Change feel here first. |
| `js/data/companies.js` | Joins the index list with the line batches. Formats documented here. |
| `js/data/sp500.js` | Generated list: ticker, name, sector, market cap for all 500. |
| `js/data/financials.js` | Generated: real net income, dividend and buyback yields, FCF, ROIC. |
| `js/data/lines/batch-*.js` | Hand written product lines, keyed by ticker. Batches 1 to 11 cover all 500. |
| `tools/fetch_sp500.py` | Refreshes sp500.js from stockanalysis.com and Wikipedia. |
| `tools/fetch_financials.py` | Refreshes financials.js by scraping stockanalysis.com. |
| `tools/export_json.js` | Writes data/companies.json for the iOS app to read. |
| `tools/check_data.js` | Sanity check: sprite keys, field types, label lengths, coverage. |
| `js/data/berkshire.js` | Berkshire's lines (subsidiaries plus look-through stakes). |
| `js/econ.js` | Pure math and formatting: ownership, attributable units, profit. No DOM. |
| `js/gate.js` | Password screen. A speed bump only, the hash ships to the browser. |
| `js/setup.js` | The fund dollars screen, and localStorage for the amount. |
| `js/input.js` | WASD / arrows / pointer into one direction vector. |
| `js/art/sprites.js` | Product icons as character grids plus a palette. |
| `js/art/draw.js` | Procedural pixel art: grass, paths, trees, houses, machines, player. |
| `js/world/village.js` | Builds the outdoor scene from the summaries. |
| `js/world/factory.js` | Builds one house interior with a machine per product line. |
| `js/world/world.js` | Wires village doors to factory scenes and back. |
| `js/game.js` | Loop, camera, collision, triggers, fade, labels, HUD text. |
| `js/main.js` | Boot: setup screen, then build the world and run the game. |

## The scene contract

Every scene builder returns the same shape, and `game.js` knows nothing else:

    { id, title, w, h, spawn: {x, y},
      ground(ctx, view),          // draws floor under everything
      props: [{ sortY, draw?(ctx, t), update?(dt), labels?, bounds? }],
      solids: [{x, y, w, h}],     // collision, world px
      triggers: [{x, y, w, h, to: {scene, spawn}}] }

`labels` is `[{x, y, lines: [{text, color}]}]`, anchored bottom centre in world px. They are
drawn in screen space after the world so text stays crisp at any zoom.

`bounds` is the rect the prop draws inside. Props with bounds off screen are
skipped, which is what keeps a 500 house village smooth. Factories are built
lazily by `world.scene(id)` on first entry.

Positions are world pixels, `TILE` (16) per tile. A prop's `sortY` is the y of
its feet; props and the player are drawn in `sortY` order, which is what lets
you walk behind a roof.

## Common changes

- **Add companies:** write `js/data/lines/batch-NN.js` keyed by ticker, then
  import and spread it in `js/data/companies.js`. Anything in `sp500.js` without
  lines simply has no house yet.
- **Add a product line:** add an entry to that company's `lines`. If it needs a
  new icon, add a grid to `SPRITES` in `js/art/sprites.js`. `X` pixels take the
  line's `tint`, which defaults to the company colour.
- **Resize buildings:** `HOUSE` and `MACHINE` in `js/config.js`. Sizes grow with
  log10 of attributable profit (houses) and units (machines).

## Where the numbers come from

- Company list, sectors and market caps: `tools/fetch_sp500.py`.
- Earnings, dividends and buybacks: `tools/fetch_financials.py`. A house's
  profit is reported net income times your fraction, never an estimate, for the
  498 companies that scraped. The two that did not fall back to estimates and
  say "(est.)" on the label.
- Units per year and profit per unit are hand written guesses. The guesses are
  scaled by `lineScale` so a company's machines add up to its real earnings,
  which keeps the mix without inventing the total.
- The years lever compounds only what the filings already show: dividends
  reinvested at today's price and buybacks shrinking the share count. No
  growth is assumed, and share issuers dilute you.

## Rules

- No em dashes or en dashes anywhere.
- Production figures are deliberately rough. Money figures are real and sourced.
