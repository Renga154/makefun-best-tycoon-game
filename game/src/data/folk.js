// The four kinds of customer, where they come from, what they carry and what they want. The crowd forms on
// the tideline (the first dry terrace above the water); who is in it depends on the tide.

export const FOLK = {
  lark: {
    name: 'Mud-lark', purse: [8, 22], speed: 1.0, colour: '#a0805a', hat: '#5b4a35',
    wants: { fish: 0.6, oyster: 0.25, smoked: 0.1, chowder: 0.2, bed: 0 },
    note: 'walks the flats at low water', when: 'low water',
  },
  town: {
    name: 'Townsfolk', purse: [16, 40], speed: 0.9, colour: '#6f8fa8', hat: '#2f3e52',
    wants: { fish: 0.45, oyster: 0.35, smoked: 0.35, chowder: 0.35, bed: 0 },
    note: 'comes down the cliff stairs', when: 'all day',
  },
  ferry: {
    name: 'Ferry folk', purse: [34, 96], speed: 0.8, colour: '#b85b6a', hat: '#e8d9b0',
    wants: { fish: 0.15, oyster: 0.55, smoked: 0.4, chowder: 0.6, bed: 0.5 },
    note: 'land off the ferries at high water', when: 'high water',
  },
  sailor: {
    name: 'Sailor', purse: [20, 54], speed: 1.15, colour: '#3f6d6a', hat: '#d8d2c2',
    wants: { fish: 0.1, oyster: 0.3, smoked: 0.55, chowder: 0.65, bed: 0.25 },
    note: 'ashore from the trading cogs', when: 'cog days',
  },
};
export const FOLK_IDS = ['lark', 'town', 'ferry', 'sailor'];

/** How price moves a would-be buyer: chance scales by (fair / asked) to this power. */
export const ELASTICITY = 1.7;
/** Base chance a walker who wants a ware buys it at a fair price, at an open counter with stock. */
export const BUY_CHANCE = 0.62;
