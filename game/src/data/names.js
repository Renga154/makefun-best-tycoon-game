// Name tables for the world of Saltmark: the moons of the year, hands for hire, ships, and the other
// ports of the Brinewick coast. All invented for this game.

export const MOONS = [
  'Herring Moon', 'Gull Moon', 'Kelp Moon', 'Salt Moon', 'Lantern Moon', 'Mackerel Moon',
  'Crab Moon', 'Fog Moon', 'Ember Moon', 'Wreck Moon', 'Frost Moon', 'Candle Moon',
];

export const FIRST_NAMES = [
  'Ada', 'Bram', 'Cora', 'Dunstan', 'Edie', 'Fenn', 'Greer', 'Hob', 'Ines', 'Jory', 'Kit', 'Lowen',
  'Merryn', 'Nell', 'Osric', 'Pasco', 'Quenna', 'Ruan', 'Sib', 'Tamsin', 'Ulla', 'Vane', 'Wenna', 'Yestin',
  'Zillah', 'Agnes', 'Bryok', 'Clemo', 'Demelza', 'Elowen', 'Gwithian', 'Hedra', 'Jago', 'Kerra', 'Locryn', 'Morwen',
];
export const LAST_NAMES = [
  'Brine', 'Cobb', 'Dory', 'Gurnard', 'Hake', 'Kettle', 'Limpet', 'Mussel', 'Nettlefold', 'Oakum',
  'Pilchard', 'Quay', 'Rudd', 'Shingle', 'Tarry', 'Undertow', 'Wrack', 'Yarrow', 'Bladder', 'Capstan',
];
/** Traits a hand may carry: each nudges skill or wage, shown on the roster. */
export const TRAITS = [
  { name: 'quick', skill: 0.15, wage: 0.1 },
  { name: 'steady', skill: 0.05, wage: 0 },
  { name: 'green', skill: -0.15, wage: -0.2 },
  { name: 'old salt', skill: 0.2, wage: 0.25 },
  { name: 'cheerful', skill: 0.05, wage: 0.05 },
  { name: 'tide-wise', skill: 0.12, wage: 0.12 },
];

export const SHIPS = ['Grey Bess', 'Merry Gannet', 'Saint Petroc', 'Lark of Penhallow', 'Wrackwind', 'Good Intent', 'Silver Dory'];
export const PLACES = ['Penhallow', 'Gullhaven', 'Carrow Sands', 'Tresk', 'Mawgan Cove', 'Polwhele'];

/** Weather, drawn each day: effects on salt drying, crowd size and ferries. */
export const WEATHER = [
  { id: 'fair', name: 'Fair', weight: 5, salt: 1.0, crowd: 1.0, boats: 1.0 },
  { id: 'sun', name: 'Sunny', weight: 4, salt: 1.4, crowd: 1.15, boats: 1.1 },
  { id: 'cloud', name: 'Overcast', weight: 4, salt: 0.7, crowd: 0.95, boats: 1.0 },
  { id: 'rain', name: 'Showers', weight: 3, salt: 0.2, crowd: 0.75, boats: 0.85 },
  { id: 'gale', name: 'Gale', weight: 1, salt: 0.5, crowd: 0.6, boats: 0.45 },
];
