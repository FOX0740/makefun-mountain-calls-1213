// Shared constants: board geometry, the nine regions, gear and quest wording.
// Everything visual or textual that more than one module needs lives here.

export const COLS = 54;            // 3 regions across, 18 tiles each
export const ROWS = 30;            // 3 regions down, 10 tiles each
export const REGION_W = 18;
export const REGION_H = 10;
export const PACK_LIMIT = 3;       // gear slots: choosing what to carry is the game
export const START_HP = 24;
export const START_RATIONS = 2;

export const REGIONS = [
  { n: 1, name: 'Pinefoot',    biome: 'pine',  tint: '#16301f' },
  { n: 2, name: 'Goat Steps',  biome: 'grass', tint: '#1d2f1a' },
  { n: 3, name: 'Mist Shelf',  biome: 'mist',  tint: '#1c2733' },
  { n: 4, name: 'Iron Scree',  biome: 'scree', tint: '#2b2118' },
  { n: 5, name: 'Echo Hollow', biome: 'rock',  tint: '#26202e' },
  { n: 6, name: 'Wolf Notch',  biome: 'pine',  tint: '#14261f' },
  { n: 7, name: 'Glass Ice',   biome: 'ice',   tint: '#122a38' },
  { n: 8, name: 'Bell Cairn',  biome: 'rock',  tint: '#2a2436' },
  { n: 9, name: 'Summit Shrine', biome: 'ice', tint: '#1a2c44' },
];

// Gear gates danger: each hazard names the gear that makes it safe, and each
// piece of gear also changes a fight, so the 3-slot pack is a real decision.
export const GEAR = {
  crampons: { glyph: '}', name: 'Crampons',     blurb: 'cross ice ~ safely; kick +1 dmg' },
  rope:     { glyph: '&', name: 'Rope',         blurb: 'cross scree ^ safely; climb shortcuts' },
  bell:     { glyph: 'o', name: 'Storm Bell',   blurb: 'cross mist % safely; [B] stuns wraiths' },
  lantern:  { glyph: '!', name: 'Ember Lantern', blurb: '+3 sight [L], but wraiths hunt its light' },
  axe:      { glyph: '/', name: 'Ice Axe',      blurb: '+2 bump damage; cracks thin ice' },
  salt:     { glyph: ':', name: 'Salt Pouch',   blurb: 'wolves will not step beside you' },
};
export const GEAR_KEYS = Object.keys(GEAR);

export const HAZARDS = {
  '~': { name: 'glass ice',  needs: 'crampons', hurt: 'You skid on glass ice (-2 HP). Crampons would grip.' },
  '^': { name: 'loose scree', needs: 'rope',    hurt: 'Scree slides under you (-2 HP). A rope would hold.' },
  '%': { name: 'curse mist', needs: 'bell',     hurt: 'Curse mist burns your lungs (-2 HP). A storm bell parts it.' },
};

export const QUESTS = {
  relic: { title: 'Recover the Relic', verb: 'Take the * Sun Relic, then return to Pinefoot.' },
  curse: { title: 'Break the Curse',   verb: 'Ring the shrine curse apart with the Storm Bell [E], then return.' },
  beast: { title: 'Drive Out the Beast', verb: 'Wound the Beast B to a third of its health so it flees, then return.' },
};

export const ENEMY_KINDS = {
  wolf:   { glyph: 'w', name: 'Wolf',   hp: 6,  dmg: 2, note: 'fast; salt keeps it off; stones lure it' },
  goat:   { glyph: 'g', name: 'Crag Goat', hp: 8, dmg: 3, note: 'charges in a straight line; sidestep it' },
  wraith: { glyph: 'W', name: 'Mist Wraith', hp: 7, dmg: 3, note: 'drifts through rock; bell stuns, lantern draws it' },
  beast:  { glyph: 'B', name: 'The Beast', hp: 18, dmg: 4, note: 'drive it to 6 HP and it flees the pass' },
};
