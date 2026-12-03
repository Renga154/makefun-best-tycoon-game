# SALTMARK — design notes

## Concept huddle (2026-12-03 22:40 JST)
Two designer sub-agents pitched three concepts each, one from a market-rule angle and one from a
spatial angle (Echo Bazaar, Murmur Market, Gnomon Row, Kitewind Fair, and two tidal markets). Both picked a
tidal market on their own, for the same reason: a waterline across a building plot reads at a glance in a
still image, and the rule is visible without any text. We commit to it.

## The one rule (banner)
**The tide is the high street.** Shoppers land wherever the water stops, and every stall below it shuts.

A crowd forms along the *tideline*, the first dry terrace above the water. Low water brings frugal
mud-larks onto the flats. High water brings boats and rich ferry folk to the upper quays. Spring tides
push the street up the cliff, and neap tides hold it in the middle. A dry-goods building whose floor goes
under water closes, and if the water goes deep it is swamped and loses stock and condition.

## World
Saltmark is a trading town cut into six stone terraces above the tide-flats of the Brinewick coast.
Money is counted in marks (mk). There are 12 moons of 28 days, and spring tides fall on day 8 and day 22
of each moon. A charter opens at neaps, so the first week is gentle. The Harbour Almanac prints high-water times and heights ahead.

## Terraces (rows, from the sea up)
A Mudline 0.6 m · B Low Quay 1.6 m · C Net Row 2.6 m · D Market Steps 3.6 m · E High Quay 4.6 m · F Cliff Walk 5.8 m.
Each row has 8 slots. Land costs more the higher you build (×0.7 … ×2.2).

## Tide
Two tides a day (12.42 h period), and high water comes about 50 minutes later each day. The amplitude follows
the moon: about 2.6 m at springs and 0.6 m at neaps, around a mean of 2.7 m. Surges from events add up to +1.8 m
(King Tide, Storm Surge), and the almanac prints them days ahead, so a flood is a bad month you could have avoided.

## Buildings (11) — water-workers love the flood, dry trades fear it
| Building | Job |
|---|---|
| Net Shed | catches fish while the water laps its row |
| Oyster Bed | grows while submerged, harvested when the tide drops |
| Salt Pan | fills with brine underwater, dries to salt when exposed |
| Ferry Pier | docks boats (rich customers) when the water reaches it |
| Fish Stall | sells fresh fish to passers-by |
| Oyster Bar | sells oysters |
| Smokehouse | 2 fish + 1 salt → 2 smoked fish (never spoils) |
| Chowder House | meals from fish + oysters, the best margin |
| Ice House | slows spoilage, raises stock cap |
| Tide Inn | lodges boat folk overnight |
| Lighthouse | more boats all day |

Upgrades: building levels 1–3, and **stilts** (+1.2 m floor) for any dry trade. Hands (staff) are hired
per building and paid a daily wage. Each retail good has a price dial from −30 % to +50 %.

## Economy loop (hourly tick)
Production → spoilage → crowd spawn on the tideline → walkers buy from open shops in their row
(chance = appetite × (fair/price)^1.6, capped by purse) → 18:00 the Exchange cog buys surplus at the
board price → midnight wages, upkeep → moon end harbour dues and the Moon Ledger (profit screen).

## Screens / screenshots
1. cover: empire peak at mid-afternoon high water, crowds on the Market Steps, build panel with costs
2. title: SALTMARK logo over an attract-mode early town
3. crisis: a King Tide swamps the low quays, with the event card and the Hands roster
4. profit: the Moon Ledger, with revenue by building, wages, dues, flood losses and a chart of cash vs tide
