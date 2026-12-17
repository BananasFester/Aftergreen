/* data: items, crops, projects, decorations, people */
var ITEMS = {
  scrap: { n: 'Scrap', d: 'Bent metal. Everything needs it.' },
  wood: { n: 'Deadwood', d: 'Dry timber from fallen trees.' },
  part: { n: 'Machine part', d: 'Rare. Found in the ruins.' },
  s_mustard: { n: 'Ash mustard seed', seed: 'mustard', d: 'Fast cleaner. 3 days. Grows in poisoned soil.' },
  s_scrub: { n: 'Scrubflower seed', seed: 'scrub', d: 'Pulls metal from a wide patch. 4 days.' },
  s_potato: { n: 'Seed potato', seed: 'potato', d: 'Food. Soil must be under 45% toxic. 5 days.' },
  s_bean: { n: 'Bean seed', seed: 'bean', d: 'Keeps producing. Soil under 35% toxic.' },
  s_moon: { n: 'Moonpetal seed', seed: 'moon', d: 'Glowing flowers. Soil under 30% toxic.' },
  greens: { n: 'Mustard greens', d: 'Full of what it pulled from the ground. Compost it, do not eat it.' },
  bloom: { n: 'Scrubflower head', d: 'Pretty and tough. Makes a good gift or flower box.' },
  compost: { n: 'Compost', d: 'Spread on soil to cut its poison fast.', use: 'compost' },
  potato: { n: 'Potato', food: 14, d: 'Eat it raw or roast it.' },
  bean: { n: 'Beans', food: 9, d: 'Snap them fresh.' },
  moonpetal: { n: 'Moonpetal', d: 'Glows faintly at night. People love them.' },
  bouquet: { n: 'Moonpetal bouquet', d: 'Give it to someone to say you care.' },
  roast: { n: 'Roast potato', food: 32, d: 'Hot, split, and salted if you are lucky.' },
  stew: { n: 'Bean stew', food: 55, d: 'Sticks to your ribs.' },
  peaches: { n: 'Tinned peaches', food: 26, d: 'From before. Still sweet.' },
  coffee: { n: 'Coffee tin', d: 'Half full. Someone would trade a lot for this.' },
  gear: { n: 'Brass gear', d: 'Clean teeth, no rust.' },
  photo: { n: 'Old photograph', d: 'Strangers smiling in a green field.' },
  fieldbook: { n: 'Field guide', d: 'Valley plants, pencil notes in the margins.' },
  musicbox: { n: 'Music box', d: 'Plays six notes, then sticks.' },
  medkit: { n: 'Field medical kit', quest: true, d: 'Steel case, green stripe. For Juniper.' },
  binder: { n: 'Pump schematics', quest: true, d: 'Waterworks binder. For Cal.' },
  seedjar: { n: "Walt's seed jar", quest: true, d: 'Pear seeds. For Nettie.' }
};
var SEED_ORDER = ['s_mustard', 's_scrub', 's_potato', 's_bean', 's_moon'];

var CROPS = {
  mustard: { n: 'Ash mustard', days: 3, clean: [16, 7], max: 100, yields: [['greens', 1, 2], ['s_mustard', 1, 2]] },
  scrub: { n: 'Scrubflower', days: 4, clean: [18, 9], max: 100, yields: [['bloom', 1, 1], ['s_scrub', 1, 2]] },
  potato: { n: 'Potato', days: 5, clean: [2, 0], max: 45, yields: [['potato', 2, 3], ['s_potato', 1, 1]] },
  bean: { n: 'Beans', days: 4, regrow: 2, clean: [3, 1], max: 35, yields: [['bean', 2, 3]], bonus: ['s_bean', 0.3] },
  moon: { n: 'Moonpetal', days: 5, clean: [4, 2], max: 30, yields: [['moonpetal', 1, 2], ['s_moon', 0, 1]] }
};

var PROJECTS = [
  { id: 'radio', n: 'Patch the radio', cost: { scrap: 4 }, d: 'Send word that the valley is open.' },
  { id: 'fire', n: 'Cookfire and long table', cost: { wood: 6, scrap: 3 }, d: 'Cook food. Share evening meals.' },
  { id: 'pump', n: 'Repair the water pump', cost: { scrap: 8, part: 2 }, d: 'Endless clean water. The pond starts to heal.' },
  { id: 'clinic', n: "Juniper's clinic", cost: { wood: 8, scrap: 4, medkit: 1 }, who: 'juniper', d: 'Perk: +20 energy and ruin creatures hit softer.' },
  { id: 'shop', n: "Cal's workshop", cost: { scrap: 10, part: 1, binder: 1 }, who: 'cal', d: 'Perk: craft sprinklers and swing harder.' },
  { id: 'shed', n: "Nettie's seed shed", cost: { wood: 10, scrap: 2, seedjar: 1 }, who: 'nettie', d: 'Perk: Nettie leaves you seeds every 3 days.' },
  { id: 'home', n: 'Rebuild the cabin', cost: { wood: 18, scrap: 10, part: 2 }, d: 'A real home with room for two.' }
];

var DECOR = {
  fence: { n: 'Fence', cost: { wood: 1 }, d: 'Shields crops within 2 tiles from dust storms.', solid: true, warm: 0 },
  lamp: { n: 'Salvage lamp', cost: { scrap: 2 }, d: 'Lights the night.', solid: true, warm: 2 },
  planter: { n: 'Flower box', cost: { wood: 2, bloom: 1 }, d: 'Color for the homestead.', solid: true, warm: 3 },
  bench: { n: 'Bench', cost: { wood: 3 }, d: 'Somewhere to sit and look at it all.', solid: true, warm: 2 },
  shroom: { n: 'Mushroom log', cost: { wood: 2 }, d: 'Slowly eats the oil and chemicals around it.', solid: true, warm: 1 },
  sprinkler: { n: 'Sprinkler', cost: { scrap: 3 }, d: 'Waters the 8 tiles around it every morning.', solid: true, warm: 0, needs: 'shop' }
};

var OBJ = { NONE: 0, RUBBLE: 1, SCRAP: 2, LOG: 3, DEADTREE: 4, BOULDER: 5, TREE: 6 };
var OBJ_INFO = {
  1: { n: 'Rubble', hp: 2, e: 3 },
  2: { n: 'Scrap pile', hp: 2, e: 3 },
  3: { n: 'Fallen log', hp: 2, e: 3 },
  4: { n: 'Dead tree', hp: 3, e: 4 },
  5: { n: 'Boulder', hp: 4, e: 5 },
  6: { n: 'Young tree', hp: 4, e: 5 }
};

var PEOPLE = {
  juniper: {
    n: 'Juniper', full: 'Juniper Vale', role: 'Medic', romance: true,
    bio: 'Ran a clinic on Harlow Street until the medicine ran out. Dry wit, soft heart.',
    look: { skin: '#e0ac86', hair: '#9b4a2a', style: 'bun', coat: '#d9cfb4', pants: '#4b4f45', acc: 'armband' },
    loved: ['moonpetal', 'peaches', 'fieldbook'], liked: ['potato', 'roast', 'stew', 'bloom', 'photo', 'bouquet'], hated: ['scrap', 'greens', 'part']
  },
  cal: {
    n: 'Cal', full: 'Cal Ortiz', role: 'Water mechanic', romance: true,
    bio: 'Kept a whole city drinking. Quiet, exact, and keeps one radio tuned for his brother.',
    look: { skin: '#b9825c', hair: '#2a201c', style: 'curly', coat: '#3f6189', pants: '#33425a', acc: 'goggles', stubble: true },
    loved: ['gear', 'coffee', 'stew'], liked: ['roast', 'potato', 'part', 'musicbox', 'peaches'], hated: ['greens', 'bloom']
  },
  nettie: {
    n: 'Nettie', full: 'Nettie Harlan', role: 'Seed keeper', romance: false,
    bio: 'Kept seeds in pickle jars through fourteen bad years. Misses Walt. Fears nothing.',
    look: { skin: '#d9a07a', hair: '#e6e2da', style: 'braid', coat: '#7a4f86', pants: '#4a3f4a', acc: 'shawl' },
    loved: ['moonpetal', 'bloom', 'peaches'], liked: ['stew', 'potato', 'fieldbook', 'photo', 'bouquet'], hated: ['part', 'scrap']
  }
};
var PIDS = ['juniper', 'cal', 'nettie'];

/* daily schedules: [from minute (0 = 6am), tile x, tile y] */
var SCHEDULE = {
  juniper: [[0, 16, 27], [300, 29, 36], [600, 20, 33], [720, 21, 30], [960, 13, 27]],
  cal: [[0, 26, 22], [300, 29, 34], [600, 29, 21], [720, 24, 31], [960, 14, 27]],
  nettie: [[0, 19, 31], [300, 15, 34], [600, 17, 28], [720, 23, 28], [960, 12, 27]]
};
var CLINIC_SPOT = [12, 31], SHOP_SPOT = [31, 24], SHED_SPOT = [13, 36];
