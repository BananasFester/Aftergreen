/* salvage: the ruined buildings around the valley are worth picking over.
   Each one tells you what happened there the first time you search it, gives its own kind of find,
   and fills back up a few days later as the wind and the scavengers move things around.
   loot rows: [item, min, max, chance] */
var SALVAGE = {
  ruin1: { first: "The fire took the shelves, but it never reached the stockroom. Someone penciled a child's height on the doorframe, year by year. The marks stop at about four feet.",
    loot: [['scrap', 1, 3, 1], ['wood', 1, 2, 0.7], ['s_potato', 2, 3, 0.25], ['peaches', 1, 1, 0.12]] },
  ruin2: { first: "The vault door hangs open. Inside there's nothing but a drift of paper money gone soft as felt. Somebody's been using it to start fires, and you can't really blame them.",
    loot: [['scrap', 2, 4, 1], ['gear', 1, 1, 0.12], ['part', 1, 1, 0.06]] },
  ruin3: { first: "The menu board still lists a pie of the day. Carved into the end of the counter, small and neat: O.B. and a date from before. Odette really did eat at every diner on the highway.",
    loot: [['scrap', 1, 2, 0.8], ['peaches', 1, 1, 0.3], ['s_bean', 2, 3, 0.35], ['coffee', 1, 1, 0.08]] },
  ruin4: { first: "Two rows of washing machines stand with their doors open, like they're all about to say something. There's a single sock on nearly every surface.",
    loot: [['scrap', 2, 3, 1], ['part', 1, 1, 0.08], ['wood', 1, 1, 0.4]] },
  shell2: { first: "Half the roof came down onto the seats. The marquee still spells out the last picture they ever showed, missing every other letter.",
    loot: [['wood', 2, 3, 1], ['scrap', 1, 2, 0.6], ['musicbox', 1, 1, 0.08], ['photo', 1, 1, 0.1]] },
  shell3: { first: "Everybody in the valley had the same idea about the hardware store, once. But nobody ever thinks to check the bin of loose bolts under the counter.",
    loot: [['scrap', 3, 5, 1], ['part', 1, 1, 0.14]] },
  shell4: { first: "Three buses are still parked in their bays, tires long flat. There's a lunchbox on the dash of the one in bay two, and a paper route sheet that ends at mile marker two hundred and six.",
    loot: [['scrap', 2, 3, 1], ['part', 1, 1, 0.1], ['s_scrub', 2, 3, 0.3]] },
  shell5: { first: "Doors stand open all the way up the stairwell. One has a note taped to it: GONE TO MY SISTER'S. KEY UNDER MAT. The key is still under the mat.",
    loot: [['wood', 1, 3, 1], ['peaches', 1, 1, 0.2], ['photo', 1, 1, 0.1], ['fieldbook', 1, 1, 0.06], ['s_moon', 1, 2, 0.15]] },
  car: { first: "The trunk pops open with a crowbar. Inside: a road atlas, jumper cables, and a blanket folded like someone meant to come back for it.",
    loot: [['scrap', 1, 3, 1], ['part', 1, 1, 0.1], ['gear', 1, 1, 0.1]] },
  pumps: { first: "The tanks under the pumps have been dry for years, but the housings are still full of good brass fittings.",
    loot: [['scrap', 1, 2, 1], ['gear', 1, 1, 0.15]] }
};
var SALVAGE_DAYS = 3, SALVAGE_ENERGY = 6, SALVAGE_MIN = 30;

function salvageReady(id) {
  var last = G.ev.salv[id];
  return !last || G.day - last >= SALVAGE_DAYS;
}
function salvage(s) {
  var S_ = SALVAGE[s.id];
  if (!salvageReady(s.id)) {
    var left = SALVAGE_DAYS - (G.day - G.ev.salv[s.id]);
    toast(s.n + ': picked over for now. Give it ' + (left === 1 ? 'a day' : left + ' days') + '.');
    return;
  }
  if (!spend(SALVAGE_ENERGY)) return;
  G.ev.salv[s.id] = G.day;
  G.min += SALVAGE_MIN;
  stat('salvaged');
  sfx('crate');
  var wx = (s.x + s.w / 2) * TS, wy = (s.y + s.h) * TS;
  puff(wx, wy - 8, '#b8aa90', 10, 50);
  var got = [];
  S_.loot.forEach(function (l) { if (Math.random() < l[3]) got.push([l[0], l[1] + Math.floor(Math.random() * (l[2] - l[1] + 1))]); });
  if (!got.length) got.push(['scrap', 1]);
  if (s.id === 'car' && !G.flags.car) { G.flags.car = 1; got.push(['musicbox', 1]); }
  loot(got, wx, wy);
  updateToolbar(); updateHud();
  var names = got.map(function (g) { return g[1] + ' ' + (g[1] > 1 && PLURALS[g[0]] ? PLURALS[g[0]] : ITEMS[g[0]].n.toLowerCase()); });
  if (!G.ev.salvSeen[s.id]) {
    G.ev.salvSeen[s.id] = 1;
    showCard({ title: s.n, text: S_.first + '\n\nYou come away with ' + names.join(', ') + '.', buttons: [['Alright', null, 'go']] });
  } else toast('You pick through the ' + s.n.toLowerCase() + ': ' + names.join(', ') + '.');
  coachOn('salvage');
}
/* a glint over the places worth searching today */
function drawSalvageGlints(t) {
  if (G.demo || ZONE.indoor) return;
  STRUCTS.forEach(function (s, k) {
    if (!SALVAGE[s.id] || !salvageReady(s.id)) return;
    var ph = (t * 0.7 + k * 0.37) % 1;
    if (ph > 0.35) return;
    var a = Math.sin(ph / 0.35 * Math.PI), x = Math.round((s.x + s.w / 2) * TS + (k % 3 - 1) * 10), y = Math.round(s.y * TS + s.h * TS * 0.55);
    ctx.fillStyle = 'rgba(255,240,190,' + a.toFixed(2) + ')';
    ctx.fillRect(x - 1, y - 4, 2, 9); ctx.fillRect(x - 4, y - 1, 9, 2);
  });
}
