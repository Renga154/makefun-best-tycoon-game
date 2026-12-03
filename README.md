[![make.fun · best-tycoon-game-20261203-0400](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/Renga154/makefun-best-tycoon-game/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/Renga154/makefun-best-tycoon-game/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)

# SALTMARK: the tide is the high street

A tide-flat trading-town tycoon. Saltmark is cut into six stone terraces above the sea, and twice a day
the tide climbs them and falls back. **Shoppers land wherever the water stops, and every stall below it
shuts.** The crowd forms on the tideline, the lowest dry terrace. Low water brings mud-larks onto the
flats, high water brings ferries and rich passengers to the upper quays, and spring tides push the high
street up the cliff. Every building, wave and walker is drawn in code on a canvas, with no image files
and no libraries.

![cover](screenshots/1-cover.jpg)

## Run it

No build step and no dependencies: run `node serve.ts`, then open http://localhost:8080 in desktop Chrome.

- `?seed=N` fixes the tides, the almanac's events and the crowds.
- `?shot=cover|title|crisis|ledger` shows a staged screenshot scene. Each one is real play driven forward by the autopilot.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` builds the dossier.

## How to play

- **Build** on the 48 plots, 6 terraces of 8. There are 11 buildings, and land costs more higher up the cliff.
  - *Water-workers* earn from the flood. The Net Shed fishes where the water laps its row. The Oyster Bed grows underwater and is harvested at low water. The Salt Pan fills at high water and dries to salt at low. The Ferry Pier docks ferries when the water reaches it.
  - *Dry trades* shut when the water reaches their floor, and are swamped if it climbs 0.7 m higher: the Fish Stall, Oyster Bar, Smokehouse, Chowder House, Ice House, Tide Inn and Lighthouse. Stilts raise one by 1.2 m.
- **Hands** work every building. Output scales with their skill, and their wages fall due at midnight.
- **Prices**: each ware has a dial from 70 % to 150 % of the fair price. Dear counters make walkers cross, and cheap ones build renown, which brings bigger crowds.
- **The Exchange** cog buys anything over your reserve at 18:00, at a board price that follows the tide. Fish is cheap at springs, when every net on the coast fills.
- **The Harbour Almanac** prints the next week's high waters and its events days ahead: King Tides, storm surges, fog, mackerel runs, Lantern Night, Red Tide and 14 more. A flood that swamps you was printed ahead.
- **The Moon Ledger** closes every 28 days with takings by ware, costs by line, a day-by-day chart, the best earners and the tide's verdict on what you could have avoided.
- **The charter**: 200,000 mk net worth by the end of the sixth moon, the Mackerel Moon.

Keys: `1`–`0` and `-` pick a building · click a green plot to build · click a building to inspect it ·
`U` upgrade · `S` stilts · `H` hire · `F` let go · `X` demolish · `Space` pause · `[` `]` speed ·
`Tab` next panel · `?` help · `Esc` cancel.

## Code

`game/src/sim/` is the simulation: `tide.js`, `almanac.js`, `crowd.js`, `works.js`, `market.js`, `staff.js`,
`ledger.js`, `actions.js` and `world.js`. `game/src/data/` holds the tables for buildings, goods, folk,
events and names. `game/src/render/` is the canvas drawing, `game/src/ui/` is input and commands, and
`autopilot.js` / `shots.js` play the attract mode and the screenshot scenes.

`tools/simcheck.mjs` plays the autopilot headless for balance checks, and `tools/capture.py` takes the
screenshots.

## Licence

MIT
