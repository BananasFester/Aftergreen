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
  seedjar: { n: "Walt's seed jar", quest: true, d: 'Pear seeds. For Nettie.' },
  fuelpump: { n: 'Fuel pump assembly', quest: true, d: 'Heavy, greasy and whole. For Odette.' },
  songbook: { n: "Ines's songbook", quest: true, d: 'Water-stained. Handwriting in every margin. For Ines.' },
  fish: { n: 'Creek trout', food: 12, d: 'Small and silver. Better cooked.' },
  grilled: { n: 'Grilled trout', food: 34, d: 'Crisp skin, a squeeze of nothing. Still perfect.' },
  berries: { n: 'Bramble berries', food: 7, d: 'Tart. They stain your fingers purple.' },
  minnow: { n: 'Silver minnow', food: 4, d: 'Barely a mouthful. The herons would want it.' },
  perch: { n: 'Ring perch', food: 12, d: 'Striped and spiny. Out of a pond that used to be black.' },
  catfish: { n: 'Mud catfish', food: 18, d: 'Whiskered, heavy, and not happy about any of this.' },
  eel: { n: 'Creek eel', food: 16, d: 'Comes up the creek in the rain. Slippery in every sense.' },
  mossback: { n: 'Old Mossback', food: 90, d: 'A carp as long as your arm, green down the back. Nobody will believe you.' },
  panfish: { n: 'Pan-fried perch', food: 34, d: 'Crisp at the edges. Tastes like the pond got better.' },
  smoked: { n: 'Smoked eel', food: 44, d: 'Rich and dark. Keeps for days.' },
  chowder: { n: 'Catfish chowder', food: 62, d: 'Thick, hot, and enough for a cold night.' },
  logbook: { n: "Foreman's logbook", quest: true, d: 'From the bottom of the waterworks depot. The last pages say the poison came from upstream, from the dam works. Show Cal.' },
  classnotes: { n: "Kids' notes", d: 'Construction paper from the Harlow school music room. WHAT I WANT TO BE. One mentions Ms. Duarte.' }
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
  { id: 'home', n: 'Rebuild the cabin', cost: { wood: 18, scrap: 10, part: 2 }, d: 'A real home with room for two, and a stove that works.' },
  { id: 'bridge', n: 'Mend the creek footbridge', cost: { wood: 12, scrap: 4 }, who: 'theo', d: "Perk: opens the far bank, with Theo's berry patches and the deep pool where the big fish are." },
  { id: 'rig', n: "Get Odette's rig running", cost: { scrap: 8, part: 2, fuelpump: 1 }, who: 'odette', d: 'Perk: every 5 days Odette brings a machine part back from a supply run.' },
  { id: 'hall', n: 'Fix up the meeting hall', cost: { wood: 14, scrap: 6, songbook: 1 }, who: 'ines', d: 'Perk: shared meals and gatherings mean more to everyone.' }
];

var DECOR = {
  fence: { n: 'Fence', cost: { wood: 1 }, d: 'Shields crops within 2 tiles from dust storms.', solid: true, warm: 0 },
  lamp: { n: 'Salvage lamp', cost: { scrap: 2 }, d: 'Lights the night.', solid: true, warm: 2 },
  planter: { n: 'Flower box', cost: { wood: 2, bloom: 1 }, d: 'Color for the homestead.', solid: true, warm: 3 },
  bench: { n: 'Bench', cost: { wood: 3 }, d: 'Somewhere to sit and look at it all.', solid: true, warm: 2 },
  shroom: { n: 'Mushroom log', cost: { wood: 2 }, d: 'Slowly eats the oil and chemicals around it.', solid: true, warm: 1 },
  sprinkler: { n: 'Sprinkler', cost: { scrap: 3 }, d: 'Waters the 8 tiles around it every morning.', solid: true, warm: 0, needs: 'shop' }
};

var OBJ = { NONE: 0, RUBBLE: 1, SCRAP: 2, LOG: 3, DEADTREE: 4, BOULDER: 5, TREE: 6, BUSH: 7 };
var OBJ_INFO = {
  1: { n: 'Rubble', hp: 2, e: 3 },
  2: { n: 'Scrap pile', hp: 2, e: 3 },
  3: { n: 'Fallen log', hp: 2, e: 3 },
  4: { n: 'Dead tree', hp: 3, e: 4 },
  5: { n: 'Boulder', hp: 4, e: 5 },
  6: { n: 'Young tree', hp: 4, e: 5 },
  7: { n: 'Bramble bush', hp: 1, e: 0 }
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
    loved: ['gear', 'coffee', 'stew'], liked: ['roast', 'potato', 'part', 'musicbox', 'peaches', 'smoked'], hated: ['greens', 'bloom']
  },
  nettie: {
    n: 'Nettie', full: 'Nettie Harlan', role: 'Seed keeper', romance: false,
    bio: 'Kept seeds in pickle jars through fourteen bad years. Misses Walt. Fears nothing.',
    look: { skin: '#d9a07a', hair: '#e6e2da', style: 'braid', coat: '#7a4f86', pants: '#4a3f4a', acc: 'shawl' },
    loved: ['moonpetal', 'bloom', 'peaches'], liked: ['stew', 'potato', 'fieldbook', 'photo', 'bouquet', 'chowder', 'panfish'], hated: ['part', 'scrap']
  },
  theo: {
    n: 'Theo', full: 'Theo Marsh', role: 'Ranger, retired by the end of the world', romance: true,
    bio: 'Kept the trails in these hills for eleven years. Stayed by the creek after the crew left. Carves birds he hasn\'t seen in a while.',
    look: { skin: '#c99a74', hair: '#6a4a2c', style: 'short', coat: '#5a6b3a', pants: '#3f3a30', acc: 'none', beard: true },
    loved: ['fieldbook', 'photo', 'roast'], liked: ['berries', 'potato', 'stew', 'bloom', 'grilled', 'musicbox', 'chowder'], hated: ['scrap', 'part']
  },
  odette: {
    n: 'Odette', full: 'Odette Banks', role: 'Keeps the trading post', romance: true,
    bio: 'Drove a long-haul rig for twenty years. Parked it at the post when the fuel ran out and never left. Keeps a ledger of every trade.',
    look: { skin: '#8a5a3c', hair: '#1e1814', style: 'pony', coat: '#a5543c', pants: '#3b4a5a', acc: 'cap' },
    loved: ['coffee', 'gear', 'grilled'], liked: ['peaches', 'stew', 'roast', 'part', 'fish', 'panfish', 'smoked'], hated: ['greens', 'bloom']
  },
  ines: {
    n: 'Ines', full: 'Ines Duarte', role: 'Musician', romance: false,
    bio: 'Taught music at the Harlow school, then played for whoever would listen on the long walk out. Lost her voice for a year. Got it back.',
    look: { skin: '#d9a684', hair: '#3a2a26', style: 'long', coat: '#b88a3a', pants: '#4a3f36', acc: 'scarf' },
    loved: ['musicbox', 'moonpetal', 'peaches'], liked: ['bloom', 'photo', 'stew', 'berries', 'roast'], hated: ['part', 'greens']
  }
};
var PIDS = ['juniper', 'cal', 'nettie', 'theo', 'odette', 'ines'];

/* daily schedules: [from minute (0 = 6am), zone, tile x, tile y] */
var SCHEDULE = {
  juniper: [[0, 'clinic_in', 5, 3], [150, 'street', 6, 14], [300, 'home', 24, 19], [480, 'street', 20, 24], [720, 'street', 21, 25], [930, 'clinic_in', 4, 5]],
  cal: [[0, 'shop_in', 4, 3], [240, 'home', 22, 12], [420, 'home', 18, 37], [540, 'street', 12, 14], [720, 'street', 26, 25], [930, 'shop_in', 8, 5]],
  nettie: [[0, 'nettie_in', 3, 3], [120, 'street', 28, 14], [300, 'home', 11, 23], [480, 'street', 33, 14], [720, 'street', 23, 25], [930, 'nettie_in', 6, 4]],
  theo: [[0, 'theo_in', 3, 4], [90, 'creek', 21, 29], [420, 'creek', 27, 16], [600, 'home', 17, 31], [720, 'street', 28, 24], [930, 'theo_in', 4, 4]],
  odette: [[0, 'store_in', 5, 3], [540, 'post', 22, 14], [720, 'street', 29, 25], [930, 'store_in', 8, 5]],
  ines: [[0, 'hall_in', 6, 4], [180, 'street', 20, 14], [360, 'home', 26, 21], [540, 'hall_in', 7, 6], [720, 'street', 19, 24], [930, 'hall_in', 3, 6]]
};
