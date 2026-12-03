// The goods of Saltmark: what is caught, grown, boiled and smoked, what each sells for over a counter
// (retail) and what the Exchange cog pays for surplus at 18:00 (board). Fresh goods spoil by the hour.

export const GOODS = {
  fish: { name: 'Fresh fish', short: 'Fish', unit: 'crate', retail: 7, board: 3.0, spoil: 0.04, colour: '#8fb8c9' },
  oyster: { name: 'Oysters', short: 'Oyster', unit: 'dozen', retail: 11, board: 4.6, spoil: 0.018, colour: '#d9cdb0' },
  salt: { name: 'Sea salt', short: 'Salt', unit: 'sack', retail: 6, board: 3.4, spoil: 0, colour: '#f2efe6' },
  smoked: { name: 'Smoked fish', short: 'Smoked', unit: 'side', retail: 17, board: 8.8, spoil: 0, colour: '#c07a3e' },
};

/** Goods held in the town's stores, in the order the top strip shows them. */
export const STOCKED = ['fish', 'oyster', 'salt', 'smoked'];

/** What counters sell. Each has a price dial; meals and beds use stock or rooms rather than a store of their own. */
export const WARES = {
  fish: { name: 'Fresh fish', retail: 7, colour: '#8fb8c9' },
  oyster: { name: 'Oysters', retail: 11, colour: '#d9cdb0' },
  smoked: { name: 'Smoked fish', retail: 17, colour: '#c07a3e' },
  chowder: { name: 'Chowder', retail: 24, colour: '#e3b45a' },
  bed: { name: 'Inn bed', retail: 34, colour: '#9b8ad0' },
};
export const WARE_IDS = ['fish', 'oyster', 'smoked', 'chowder', 'bed'];

/** The price dial runs from 70 % to 150 % of the fair price, in 10 % notches. */
export const DIAL = { min: 0.7, max: 1.5, step: 0.1 };

/** Base store size for each stocked good; each Ice House level adds ICE_CAP. */
export const BASE_CAP = 60;
export const ICE_CAP = 50;
