/* events: gatherings in the square, the notice board, visitors at the post, Odette's counter, fishing and storm nights */
function newEvents() {
  return { done: {}, due: '', dueDay: 0, req: [], reqDone: 0, drift: {}, drifter: '', driftDay: 0, storm: 0, stormSeen: 0, storms: 0, trade: {}, fishDay: 0, fishN: 0, rigDay: 0 };
}
function neighborsHere() { return PIDS.filter(function (id) { return G.npc[id].here; }); }

/* ---------- gatherings ---------- */
var GATHER_ORDER = ['water', 'green10', 'hall', 'green25', 'home', 'green40', 'green60'];
var GATHERINGS = {
  water: {
    n: 'Clean Water Night', when: function () { return G.built.pump && G.npc.cal.here; },
    lines: [['', "Cal has carried a bucket of pump water all the way to the square. He sets it on the table like a trophy."],
      ['cal', "Go on. Smell it.", 'happy'], ['you', "...It doesn't smell like anything."], ['cal', "Exactly. Four years I've been waiting for water that smells like nothing.", 'happy'],
      ['juniper', "To water that won't make anyone sick. I'll drink to that. With water, I suppose.", 'happy'],
      ['nettie', "Walt would've wanted a splash of something in it. Walt was not a doctor."]]
  },
  green10: {
    n: 'First Green Supper', when: function () { return G.green >= 10; },
    lines: [['', "Somebody has put a jar of mustard flowers in the middle of the long table. Nobody says who."],
      ['nettie', "Yellow on the table. I forgot what that does to a person.", 'happy'],
      ['theo', "There were finches at the creek this morning. Two of them. They argued the whole time.", 'happy'],
      ['juniper', "One tenth of a valley. That's not nothing. That's the opposite of nothing."],
      ['you', "It's a start."], ['odette', "In my ledger, a start counts double.", 'happy']]
  },
  hall: {
    n: 'The First Concert', when: function () { return G.built.hall && G.npc.ines.here; },
    lines: [['', "The meeting hall doors are propped open. The piano has been dragged halfway into the square, and nobody is sorry about it."],
      ['ines', "I haven't played for more than four people in two years. So nobody leave. You'll ruin my numbers.", 'happy'],
      ['', "She plays something slow first, then something that makes Nettie tap the table, then something nobody knows the words to, so everybody makes them up."],
      ['cal', "That third song had a structural problem in the bridge. I loved it.", 'happy'],
      ['theo', "...Play the slow one again?", 'blush'],
      ['ines', "For you? Twice.", 'happy']]
  },
  green25: {
    n: 'Lantern Night', when: function () { return G.green >= 25; },
    lines: [['', "Everyone brings a light: a jar with a candle stub, a bulb wired to a car battery, a lantern Cal won't say where he found."],
      ['cal', "I strung them between the old streetlamps. They'll stay up. I tested every knot twice.", 'think'],
      ['odette', "Truckers used to tell each other where the lit towns were. I always wondered what it was like to live in one.", 'happy'],
      ['juniper', "Somebody walking the highway tonight is going to see this and know.", 'happy'],
      ['you', "Know what?"], ['juniper', "That somebody stayed.", 'happy']],
    after: function () { G.flags.lights = 1; }
  },
  home: {
    n: 'Housewarming', when: function () { return G.built.home; },
    lines: [['', "They've all brought something for the cabin, and they all pretend it's nothing."],
      ['nettie', "A tea towel. It was Walt's. It's clean. Mostly.", 'happy'],
      ['cal', "Door hinge. Yours squeaks. I can hear it from the street.", 'think'],
      ['theo', "I carved you a wren. For the windowsill. They like people who stay put.", 'blush'],
      ['odette', "A real mug. With a handle. Don't put it in the fire.", 'happy'],
      ['ines', "And I wrote you a song, but you only get to hear it if you sit down.", 'happy']],
    after: function () { give('photo', 1); }
  },
  green40: {
    n: 'Seed Swap', when: function () { return G.green >= 40; },
    lines: [['', "Every jar, tin and twist of paper in the valley ends up on the long table. Nettie runs it like an auction with no money."],
      ['nettie', "Three moonpetal for those beans, and I'll throw in a story.", 'happy'],
      ['odette', "I'll take the beans. Keep the story.", 'happy'],
      ['nettie', "Too late, you're getting it."],
      ['', "By the end of the night you have more seed than you came with, and so does everyone else. Nobody can work out how."]],
    after: function () { give('s_moon', 3); give('s_bean', 3); give('s_potato', 4); }
  },
  green60: {
    n: 'Harvest Dance', when: function () { return G.green >= 60; },
    lines: [['', "There is grass in the square now. Actual grass, between the paving stones. Ines takes her shoes off to stand in it."],
      ['ines', "Somebody dance with Nettie before she dances with the table.", 'happy'],
      ['nettie', "I'll dance with whoever I like. I like the table.", 'happy'],
      ['juniper', "I started a new page in my ledger tonight. It's just a list of everyone here.", 'blush'],
      ['theo', "When I first came to the creek there wasn't a single bird. Listen.", 'happy'],
      ['', "You listen. Over the music, very faintly, something is singing back."]]
  }
};
function gatheringNow() { var e = G.ev; return e && e.due && e.dueDay <= G.day && G.min >= 690; }
function runGathering() {
  var ev = G.ev, g = GATHERINGS[ev.due], here = neighborsHere();
  var script = [];
  g.lines.forEach(function (l) {
    if (l[0] && l[0] !== 'you' && !G.npc[l[0]].here) return;
    script.push({ who: l[0], t: l[1], e: l[2] || 'neutral' });
  });
  seatEveryone(here);
  sfx('meal');
  runDialog('', script, function () {
    focusCam(null);
    var bonus = G.built.hall ? 1.5 : 1;
    here.forEach(function (id) { npcRun[id] = null; addPts(id, Math.round(45 * bonus)); });
    ev.done[ev.due] = G.day;
    if (g.after) g.after();
    ev.due = '';
    G.meal = G.day;
    G.energy = Math.min(maxEnergy(), G.energy + 25);
    stat('gatherings'); stat('meals');
    toast(g.n + '. Everyone stayed late.');
    updateToolbar();
    saveGame();
  });
}

/* ---------- the notice board ---------- */
var REQUESTS = [
  { who: 'juniper', t: 'Bramble berries for the clinic. For vitamin C, mostly. Also they taste good.', need: { berries: 4 }, give: [['s_moon', 2]] },
  { who: 'juniper', t: 'Deadwood for clinic shelves. Dry pieces, please.', need: { wood: 6 }, give: [['s_scrub', 3]] },
  { who: 'cal', t: 'Scrap metal, any kind. Building a filter.', need: { scrap: 6 }, give: [['part', 1]] },
  { who: 'cal', t: 'One grilled trout. I forget to eat. Juniper says this is a problem.', need: { grilled: 1 }, give: [['coffee', 1]] },
  { who: 'nettie', t: 'Potatoes for the cellar. The good ones, not the ugly ones. Fine, the ugly ones too.', need: { potato: 4 }, give: [['s_bean', 3]] },
  { who: 'nettie', t: 'Scrubflower heads, to dry for winter tea.', need: { bloom: 2 }, give: [['peaches', 1]] },
  { who: 'theo', t: 'Deadwood for bird boxes. Eight birds are looking for a place to live. Probably.', need: { wood: 8 }, give: [['fieldbook', 1]] },
  { who: 'theo', t: "Two creek trout. They're for the heron. Don't ask.", need: { fish: 2 }, give: [['s_potato', 4]] },
  { who: 'odette', t: 'Scrap for the ledger. Paying in coffee.', need: { scrap: 10 }, give: [['coffee', 2]] },
  { who: 'odette', t: "Beans. Hollis owes me a favor and I'm paying him in beans.", need: { bean: 3 }, give: [['gear', 1]] },
  { who: 'ines', t: 'A scrubflower for the stage. Just one. It needs to look loved.', need: { bloom: 1 }, give: [['s_moon', 2]] },
  { who: 'ines', t: 'Deadwood for a drum frame. I promise to only play it at reasonable hours.', need: { wood: 5 }, give: [['musicbox', 1]] }
];
function freshRequest() {
  var open = G.ev.req.map(function (r) { return r.k; });
  var pool = REQUESTS.map(function (r, k) { return k; }).filter(function (k) {
    var r = REQUESTS[k];
    return G.npc[r.who].here && open.indexOf(k) < 0 && open.every(function (o) { return REQUESTS[o].who !== r.who; });
  });
  if (!pool.length) return;
  var k = pool[Math.floor(Math.random() * pool.length)];
  G.ev.req.push({ k: k, until: G.day + 3 });
}
function deliver(n) {
  var r = G.ev.req[n], q = REQUESTS[r.k];
  if (!canPay(q.need)) return;
  pay(q.need);
  q.give.forEach(function (g) { give(g[0], g[1]); });
  G.ev.req.splice(n, 1);
  G.ev.reqDone++;
  addPts(q.who, 60);
  sfx('gift');
  toast(PEOPLE[q.who].n + ' got your delivery. You got ' + q.give.map(function (g) { return amount(g[0], g[1]); }).join(', ') + '.');
  updateToolbar();
}
function openBoard() {
  openSheet('Notice board', function (b) {
    if (!G.ev.req.length) { b.appendChild(el('p', 'muted', neighborsHere().length ? 'Nothing pinned up today. Check back in the morning.' : 'Old notices, faded past reading. Nobody lives on the street yet.')); return; }
    G.ev.req.forEach(function (r, n) {
      var q = REQUESTS[r.k], left = r.until - G.day;
      var bt = btn('Deliver', 'go', function () { deliver(n); renderSheet(); });
      if (!canPay(q.need)) bt.disabled = true;
      var key = Object.keys(q.need)[0];
      var rw = row(iconEl(key, 40), PEOPLE[q.who].n + ': ' + q.t, (left <= 0 ? 'Comes down tonight.' : left === 1 ? 'Up until tomorrow night.' : 'Up for ' + left + ' more days.'), bt);
      rw.querySelector('.grow').appendChild(el('small', 'cost' + (canPay(q.need) ? '' : ' no'), 'Wants ' + costText(q.need)));
      b.appendChild(rw);
    });
  });
}

/* ---------- visitors at the post ---------- */
var VIS = {
  hollis: { n: 'Hollis', look: { skin: '#b07a56', hair: '#9a948c', style: 'short', coat: '#6a5a44', pants: '#3a3630', acc: 'none', beard: true, cap: '#4f6a8a' } },
  mara: { n: 'Mara', look: { skin: '#e0b494', hair: '#8a4a2c', style: 'braid', coat: '#5a6a7a', pants: '#3a3630', acc: 'backpack' } },
  eli: { n: 'Eli', look: { skin: '#6e4630', hair: '#1e1814', style: 'short', coat: '#8a7a3a', pants: '#3b4a5a', acc: 'none', stubble: true } },
  bea: { n: 'Bea', look: { skin: '#c99a74', hair: '#e6e2da', style: 'bun', coat: '#4a6a5a', pants: '#4a3f36', acc: 'goggles' } },
  pike: { n: 'Pike', look: { skin: '#d9a684', hair: '#4a3a2a', style: 'short', coat: '#5a4a5a', pants: '#3a3630', acc: 'scarf', beard: true } },
  rosa: { n: 'Rosa', look: { skin: '#a5704c', hair: '#2a1e18', style: 'curly', coat: '#a5543c', pants: '#3a3630', acc: 'backpack' } }
};
var DRIFTERS = {
  mara: [['mara', "Don't mind me. Just resting my feet. I'm walking to the coast. My sister's there. Or she was, last spring."],
    ['mara', "That's a lot of green behind you. Is it real, or am I that tired?"]],
  eli: [['eli', "Used to drive a school bus on this highway. I still count the mile markers out of habit.", 'think'],
    ['eli', "Mile two hundred and six. That's here. Never stopped here before. Should have.", 'happy']],
  bea: [['bea', "I'm making a map of everybody who's still around. Took me two years to fill one page.", 'think'],
    ['bea', "Mind if I put your valley on it? With a little drawing of a sprout. I'm very good at sprouts.", 'happy']],
  pike: [['pike', "That your dog? Good dog. I had one like that.", 'sad'],
    ['pike', "Don't worry about it. It's nice to see one being looked after, is all.", 'happy']],
  rosa: [['rosa', "Your radio carries farther than you'd think. We hear it two valleys over, on a good night.", 'happy'],
    ['rosa', "My whole camp listens. You've got fans out there, {name}. Nobody's going to tell you that, so I am.", 'happy']]
};
var DRIFTER_GIFTS = { mara: [['s_moon', 3]], eli: [['photo', 1]], bea: [['fieldbook', 1]], pike: [['coffee', 1]], rosa: [['part', 1]] };
function traderHere() { return !!(G && !G.demo && G.day >= 4 && G.day % 4 === 0 && G.min < 600); }
var visCache = { day: -1, list: [] };
function visitorsHere() {
  if (!G || G.demo || Z !== 'post') return [];
  var key = G.day * 10 + (traderHere() ? 1 : 0) + (G.ev.drifter && G.ev.driftDay === G.day ? 2 : 0);
  if (visCache.day !== key) {
    var list = [];
    if (traderHere()) { var h = { id: 'hollis', look: VIS.hollis.look, dir: 0, lamp: true }; placeXY(h, 23, 21); list.push(h); }
    if (G.ev.drifter && G.ev.driftDay === G.day && G.min < 900) { var d = { id: G.ev.drifter, look: VIS[G.ev.drifter].look, dir: 0 }; placeXY(d, 11, 13); list.push(d); }
    visCache = { day: key, list: list };
  }
  visCache.list.forEach(function (v) { v.news = v.id === 'hollis' ? (G.ev.trade.met ? '' : '!') : (G.ev.drift[v.id] ? '' : '…'); });
  return visCache.list;
}
function talkVisitor(v) {
  if (v.id === 'hollis') {
    var first = !G.ev.trade.met;
    G.ev.trade.met = 1;
    var lines = first ? [{ who: 'hollis', t: "Well. A new face on my route. Hollis. I trade, I carry, I don't ask where things come from.", e: 'happy' },
      { who: 'hollis', t: "I come through every fourth morning, gone by noon. Odette can tell you I'm honest. She'll also tell you I'm slow." }]
      : [{ who: 'hollis', t: ['Back again. Let\'s see what you\'ve got.', "Morning. The highway was quiet. That's the best kind.", 'Your valley smells different every time I come through. Better.'][G.day % 3], e: 'happy' }];
    runDialog('hollis', lines, openTrader);
    return;
  }
  var id = v.id;
  if (G.ev.drift[id]) { runDialog(id, [{ who: id, t: 'Thanks again. I\'ll be on my way soon.', e: 'happy' }]); return; }
  G.ev.drift[id] = G.day;
  var script = DRIFTERS[id].map(function (l) { return { who: l[0], t: l[1], e: l[2] || 'neutral' }; });
  var foods = Object.keys(G.inv).filter(function (k) { return ITEMS[k] && ITEMS[k].food && count(k) > 0; });
  var choices = [];
  if (foods.length) {
    var best = foods.sort(function (a, b) { return ITEMS[b].food - ITEMS[a].food; })[0];
    choices.push({ t: 'Share some ' + ITEMS[best].n.toLowerCase() + '.', fn: function () {
      take(best, 1);
      stat('kind');
      setTimeout(function () {
        runDialog(id, [{ who: id, t: "You didn't have to do that. Here. It's not much, but it's what I've got.", e: 'happy' }, { give: DRIFTER_GIFTS[id] }]);
      }, 50);
    } });
  }
  choices.push({ t: 'Wish them a safe road.', fn: function () { setTimeout(function () { runDialog(id, [{ who: id, t: 'You too. Keep that radio going.', e: 'happy' }]); }, 50); } });
  script.push({ choices: choices, bare: true });
  runDialog(id, script);
}
var HOLLIS_OFFERS = [
  [{ scrap: 6 }, ['part', 1]], [{ potato: 4 }, ['s_moon', 2]], [{ wood: 8 }, ['coffee', 1]], [{ bean: 4 }, ['peaches', 1]],
  [{ scrap: 10 }, ['gear', 1]], [{ greens: 3 }, ['s_bean', 3]], [{ bloom: 2 }, ['musicbox', 1]], [{ fish: 3 }, ['photo', 1]], [{ berries: 6 }, ['s_scrub', 4]]
];
function tradeList(offers, tag) {
  return function (b) {
    offers.forEach(function (o, k) {
      var key = tag + k, used = G.ev.trade[key] === G.day, it = o[1];
      var bt = btn(used ? 'Done' : 'Trade', 'go', function () {
        if (!canPay(o[0]) || G.ev.trade[key] === G.day) return;
        pay(o[0]); give(it[0], it[1]); G.ev.trade[key] = G.day;
        sfx('gift'); toast('Traded for ' + amount(it[0], it[1]) + '.'); updateToolbar(); renderSheet();
      });
      if (used || !canPay(o[0])) bt.disabled = true;
      var rw = row(iconEl(it[0], 40), amount(it[0], it[1]), ITEMS[it[0]].d || '', bt);
      rw.querySelector('.grow').appendChild(el('small', 'cost' + (canPay(o[0]) ? '' : ' no'), 'For ' + costText(o[0])));
      b.appendChild(rw);
    });
  };
}
function openTrader() {
  var start = (G.day / 4) % 3, offers = [0, 1, 2, 3].map(function (k) { return HOLLIS_OFFERS[(start * 3 + k) % HOLLIS_OFFERS.length]; });
  var list = tradeList(offers, 'h');
  openSheet("Hollis's cart", function (b) { b.appendChild(el('p', 'muted', 'One of each, every visit. He leaves at noon.')); list(b); });
}
var COUNTER = [[{ scrap: 12 }, ['part', 1]], [{ potato: 3 }, ['coffee', 1]], [{ fish: 2 }, ['s_potato', 3]], [{ wood: 10 }, ['s_scrub', 4]], [{ berries: 4 }, ['peaches', 1]]];
function openCounter() {
  if (!npcHere('odette')) { toast(G.npc.odette.here ? "Nobody behind the counter. A note says BACK BY SUPPER. MAYBE." : 'A dusty counter. The ledger on it is still being kept.'); return; }
  var list = tradeList(COUNTER, 'o');
  if (G.ev.trade.oDay !== G.day) { G.ev.trade.oDay = G.day; addPts('odette', 5); }
  openSheet("Odette's counter", function (b) { b.appendChild(el('p', 'muted', "Fair trades, one of each a day. She writes every one down.")); list(b); });
}

/* ---------- fishing ---------- */
function fishCatch(s) {
  if (G.ev.fishDay !== G.day) { G.ev.fishDay = G.day; G.ev.fishN = 0; }
  if (G.ev.fishN >= 8) { toast("The fish have gone quiet. Try again tomorrow."); return; }
  if (!spend(3)) return;
  var odds = (s.id === 'rock' ? 0.6 : 0.42) + Math.min(0.15, G.green / 400);
  sfx('water');
  if (Math.random() < odds) {
    G.ev.fishN++;
    var n = s.id === 'rock' && Math.random() < 0.25 ? 2 : 1;
    give('fish', n); stat('fish', n);
    puff((s.x - 0.5) * TS, s.y * TS + 16, '#bfe4ff', 8, 40);
    toast(n > 1 ? 'Two trout on one cast. Theo will never believe it.' : 'A creek trout. Small, silver, and very annoyed.');
    updateToolbar();
  } else toast(['Nothing. The line drifts.', 'A nibble, then nothing.', 'You catch a boot. You put it back.'][Math.floor(Math.random() * 3)]);
}

/* ---------- storm nights ---------- */
var STORM_SCENES = [
  [['', "The wind gets into the walls and stays there. Somebody lights a second candle, then a third."],
    ['juniper', "Everybody keep your mouth covered if you go out. Nobody go out."],
    ['cal', "I checked the shutters. Twice. Then once more, for luck.", 'think'],
    ['nettie', "Walt and I sat out a three-day dust once. Played cards the whole time. He cheated. I let him.", 'happy']],
  [['', "Something metal rolls down Harlow Street in the dark, clanging the whole way."],
    ['odette', "That's somebody's mailbox. Or a stop sign. I'll find out in the morning.", 'think'],
    ['theo', "The birds went quiet an hour before it hit. They always know.", 'think'],
    ['ines', "Then let's make some noise of our own.", 'happy'],
    ['', "She starts a song. Cal keeps time on a pot lid, badly. Nobody minds."]],
  [['', "The windows go the color of weak tea. The candles flicker, but they hold."],
    ['nettie', "Tell me something good. Everyone. One thing.", 'happy'],
    ['juniper', "Nobody's needed stitches in two weeks.", 'happy'],
    ['theo', "There's a heron at the creek. A real one.", 'happy'],
    ['you', "We're all in the same room. That's my thing."],
    ['nettie', "That's the right answer. Somebody give {name} the good blanket.", 'happy']]
];
var SHELTERS = [['clinic_in', 'juniper', "Juniper's clinic"], ['hall_in', 'ines', 'the meeting hall'], ['shop_in', 'cal', "Cal's workshop"], ['nettie_in', 'nettie', "Nettie's house"]];
function shelter() {
  for (var k = 0; k < SHELTERS.length; k++) if (G.npc[SHELTERS[k][1]].here) return SHELTERS[k];
  return null;
}
function stormNow() { return G.ev && G.ev.storm === G.day && G.min >= 840; }
function eventSpot(id) {
  if (!G.ev) return null;
  var k = PIDS.indexOf(id);
  if (gatheringNow() && G.built.fire) { var s = SEATS[k % SEATS.length]; return { z: 'street', x: s[0], y: s[1] }; }
  if (stormNow()) {
    var sh = shelter();
    if (sh) { var z = ZONES[sh[0]]; return { z: sh[0], x: 1 + (k * 2) % (z.w - 2), y: z.h - 3 - (k % 2) }; }
  }
  return null;
}
function runStorm() {
  var ev = G.ev, here = neighborsHere(), sc = STORM_SCENES[ev.storms % STORM_SCENES.length], script = [];
  ev.stormSeen = G.day; ev.storms++;
  sc.forEach(function (l) { if (l[0] && l[0] !== 'you' && !G.npc[l[0]].here) return; script.push({ who: l[0], t: l[1], e: l[2] || 'neutral' }); });
  script.push({ choices: [
    { t: 'Stay until it blows over.', fn: function () { here.forEach(function (id) { addPts(id, 25); }); setTimeout(function () { goSleep(false, true); }, 60); } },
    { t: 'Head home now.', fn: function () { here.forEach(function (id) { addPts(id, 15); }); toast('Cover your mouth out there.'); } }
  ], bare: true });
  runDialog('', script);
}

/* ---------- the day's checks ---------- */
function eventsMorning(rep) {
  var ev = G.ev || (G.ev = newEvents()), here = neighborsHere();
  ev.req = ev.req.filter(function (r) {
    if (r.until >= G.day) return true;
    rep.notes.push(PEOPLE[REQUESTS[r.k].who].n + "'s note came down off the board.");
    return false;
  });
  if (G.day >= 3 && ev.req.length < 2 && here.length) { freshRequest(); if (here.length > 2 && ev.req.length < 2 && Math.random() < 0.5) freshRequest(); }
  if (!ev.due && G.built.fire && here.length >= 2) {
    for (var k = 0; k < GATHER_ORDER.length; k++) {
      var id = GATHER_ORDER[k];
      if (!ev.done[id] && GATHERINGS[id].when()) { ev.due = id; ev.dueDay = G.day; break; }
    }
  }
  if (ev.due) rep.notes.push('Tonight: ' + GATHERINGS[ev.due].n + '. Everyone is meeting at the fire on Harlow Street after 6.');
  ev.drifter = '';
  if (G.day >= 5 && !traderHere() && Math.random() < 0.4) {
    var left = Object.keys(DRIFTERS).filter(function (d) { return !ev.drift[d]; });
    if (left.length) { ev.drifter = left[Math.floor(Math.random() * left.length)]; ev.driftDay = G.day; }
  }
  if ((G.weather === 'dust' || G.weather === 'acid') && G.day >= 4 && here.length >= 2 && shelter() && !ev.due) {
    ev.storm = G.day;
    rep.notes.push("Juniper says there's a bad storm coming tonight. Everyone will shelter at " + shelter()[2] + ' once it hits.');
  }
  if (G.built.rig && (G.day - (G.builtDay.rig || 0)) % 5 === 0) { give('part', 1); rep.notes.push('Odette is back from a supply run. She left a machine part on your step.'); }
  visCache.day = -1;
}
function eventToasts() {
  var ev = G.ev;
  if (!ev) return;
  if (traderHere() && G.seenZone && G.seenZone.post) setTimeout(function () { toast("Hollis's cart is at the trading post this morning. He leaves at noon."); }, 1800);
  if (ev.req.length && G.seenZone && G.seenZone.street) setTimeout(function () { toast('There are notes pinned to the board on Harlow Street.'); }, 3600);
}
/* checked a few times a second while you play */
function eventsTick() {
  var ev = G.ev;
  if (Z === 'home' && !queue.length) {
    var id = pendingArrival();
    if (id && G.flags.arrDay !== G.day) { G.flags.arrDay = G.day; arrive(id, id === 'cal' && passable(19, 37) ? [19, 37] : null); return; }
  }
  if (Z === 'creek' && !G.npc.theo.here && G.day >= 2 && !queue.length) { meetLocal('theo'); return; }
  if (Z === 'post' && !G.npc.odette.here && !queue.length) { meetLocal('odette'); return; }
  if (gatheringNow() && G.built.fire && G.flags.gTip !== G.day) { G.flags.gTip = G.day; toast(GATHERINGS[ev.due].n + ' is starting at the fire on Harlow Street.'); }
  if (stormNow() && ev.stormSeen !== G.day) {
    var sh = shelter();
    if (!sh) return;
    if (Z === sh[0]) { runStorm(); return; }
    if (G.flags.sTip !== G.day) { G.flags.sTip = G.day; toast('The storm is here. Everyone is sheltering at ' + sh[2] + '.'); }
  }
}
