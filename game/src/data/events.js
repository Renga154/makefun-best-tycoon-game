// The almanac's events. Each is drawn by weight, printed `notice` days ahead (so a flood is a bad moon
// you could have avoided) and lasts `days`. Effects multiply or add to the day's numbers:
//   surge: metres added to every high water; boats, crowd, catch, salt: multipliers on arrivals and work;
//   board: multipliers on the Exchange's prices; spoil: multiplier on spoilage; ban: a ware nobody may sell;
//   cash: a one-off sum on the first day. {place}, {ship} and {name} are filled from the name tables.

export const EVENTS = [
  { id: 'king', title: 'King Tide', weight: 5, notice: 4, days: 2, tone: 'bad', minMoonDay: 0,
    fx: { surge: 1.7, boats: 0.8 }, text: 'Moon and gale pull together: high water runs 1.7 m above the almanac.' },
  { id: 'surge', title: 'Storm Surge', weight: 6, notice: 2, days: 1, tone: 'bad',
    fx: { surge: 1.1, boats: 0.3, crowd: 0.6 }, text: 'A northerly piles the sea against the cliff. Ferries stay in {place}.' },
  { id: 'fog', title: 'Sea Fog', weight: 7, notice: 1, days: 2, tone: 'bad',
    fx: { boats: 0.25, crowd: 0.85 }, text: 'A white wall rolls in. Only a lighthouse brings the ferries through.' },
  { id: 'mackerel', title: 'Mackerel Run', weight: 7, notice: 1, days: 3, tone: 'mixed',
    fx: { catch: 2.1, board: { fish: 0.6 } }, text: 'The bay boils silver. Nets fill twice over, and the Exchange pays half.' },
  { id: 'lanterns', title: 'Lantern Night', weight: 5, notice: 5, days: 1, tone: 'good',
    fx: { crowd: 1.9, boats: 1.4 }, text: 'Saltmark floats its paper lanterns. The whole coast comes to the tideline.' },
  { id: 'saltfair', title: 'Salt Fair at {place}', weight: 5, notice: 3, days: 3, tone: 'good',
    fx: { board: { salt: 1.9, smoked: 1.3 } }, text: 'Curers from {place} pay nearly double for sacks and sides.' },
  { id: 'redtide', title: 'Red Tide', weight: 4, notice: 0, days: 3, tone: 'bad',
    fx: { ban: 'oyster', board: { oyster: 0.2 } }, text: 'The water turns rust-red. The harbour master bans oysters.' },
  { id: 'whale', title: 'Whale in the Bay', weight: 5, notice: 0, days: 2, tone: 'good',
    fx: { boats: 1.8 }, text: 'A grey whale lingers off the Mudline. Ferries from {place} are packed.' },
  { id: 'gulls', title: 'Gull Raid', weight: 5, notice: 0, days: 1, tone: 'bad',
    fx: { spoil: 3.5 }, text: 'A thousand gulls work the stores. Fresh stock goes fast unless iced.' },
  { id: 'heat', title: 'Heatwave', weight: 5, notice: 2, days: 3, tone: 'mixed',
    fx: { salt: 1.7, spoil: 1.8, crowd: 1.2 }, text: 'The pans crust white by noon. So does the fish.' },
  { id: 'rain', title: 'Rain Week', weight: 6, notice: 2, days: 4, tone: 'bad',
    fx: { salt: 0.1, crowd: 0.75 }, text: 'Steady rain off the moor. The salt pans will not dry.' },
  { id: 'cog', title: 'The {ship} in Port', weight: 6, notice: 2, days: 2, tone: 'good',
    fx: { sailors: 2.4, board: { smoked: 1.35 } }, text: 'The trading cog {ship} ties up. Her crew wants chowder and smoked sides.' },
  { id: 'inspector', title: 'Guild Inspector', weight: 4, notice: 1, days: 2, tone: 'mixed',
    fx: { inspector: 2 }, text: '{name} of the Fishmongers\' Guild will fine any counter priced over 130 %.' },
  { id: 'wreck', title: 'Salvage from a Wreck', weight: 3, notice: 0, days: 1, tone: 'good',
    fx: { cash: 260 }, text: 'Barrels wash up on the Mudline. The salvage court awards you {cash} mk.' },
  { id: 'rival', title: 'Rival Market at {place}', weight: 4, notice: 3, days: 4, tone: 'bad',
    fx: { crowd: 0.7 }, text: '{place} undercuts Saltmark with a free-fish market day.' },
  { id: 'packet', title: 'Pleasure Packet', weight: 4, notice: 3, days: 1, tone: 'good',
    fx: { boats: 2.6, beds: 1.5 }, text: 'A paddle-packet of holidaymakers steams in from {place}.' },
  { id: 'shoal', title: 'Empty Bay', weight: 4, notice: 1, days: 3, tone: 'bad',
    fx: { catch: 0.35, board: { fish: 1.5 } }, text: 'The fish go deep. Nets come up light, and fish fetches a premium.' },
  { id: 'spat', title: 'Oyster Spatfall', weight: 4, notice: 0, days: 3, tone: 'good',
    fx: { grow: 2.0 }, text: 'Warm water and a big spatfall. The oyster beds thicken overnight.' },
  { id: 'dues', title: 'Harbour Dues Raised', weight: 3, notice: 4, days: 7, tone: 'bad',
    fx: { upkeep: 1.5 }, text: 'The Harbour Board raises dues by half for a week.' },
  { id: 'feast', title: 'Feast of St. Brine', weight: 3, notice: 6, days: 1, tone: 'good',
    fx: { crowd: 1.6, chowder: 1.6 }, text: 'Saltmark\'s saint\'s day. Everyone eats chowder on the steps.' },
];

/** Event chance per day, before weights; the almanac never stacks more than three at once. */
export const EVENT_DAILY_CHANCE = 0.3;
export const MAX_ACTIVE_EVENTS = 3;
