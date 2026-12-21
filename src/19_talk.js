/* talk: the deeper layer of everyday conversation.
   open    first words of the day when something's up: you've been away, you're hurt, worn out, out late, or up early
   deep    heart-to-hearts behind "Got a minute?", one a day, unlocked by hearts, between the big heart scenes
   fine    what they say to "How are you holding up?" when there's nothing deeper today
   recall  callbacks to things you chose before ([flag, value]) */
var TALK_MORE = {
  juniper: {
    open: {
      miss: ["[think]There you are. I was about to file a missing person report,| though I honestly don't know who I'd file it with."],
      hurt: ["[surprised]Whoa, hold still a second.|| [sad]You went back into the ruins again, didn't you?", "That's a lot of bruise for one person. Come by the clinic before you do anything else, [think]and I'm saying that as your doctor."],
      tired: ["You're running on fumes, I can see it from here. Eat something real and sit down for a bit. [think]That's the whole prescription."],
      late: ["It's getting late, you know. [sad]I've seen what going without sleep does to people, so humor me and go home."],
      morning: ["Morning! [happy]You look almost rested today. I said almost, so don't push it."]
    },
    deep: [
      { h: 1, s: [S("Can I tell you a secret about being a doctor?", "think"), S("Half of it is just sitting with someone while they're scared. The other half is also sitting, [happy]but with a needle."),
        C([{ t: "Then sit with me a while.", pts: 20, then: [S("[happy]Prescription accepted. Scoot over.")] },
          { t: "What's the needle for?", pts: 10, then: [S("Mostly it's for knowing when to stop talking.| [happy]Like right now, see?")] }])] },
      { h: 3, s: [S("I had a little sister named Wren. Did I ever tell you that?", "think"), S("She'd have hated it here for about a week.| [happy]Then she'd have been running the place."),
        C([{ t: "What happened to her?", pts: 15, then: [S("She caught the flu the second winter, when we had nothing left.|| [sad]All I could give her was company."), S("So I gave her all of it.", "sad")] },
          { t: "She sounds like you.", pts: 25, flag: ["wren", "like"], then: [S("[blush]Oh.| Nobody's said that to me in a long time. Thank you.")] }])] },
      { h: 5, s: [S("Some nights I still pack my bag before bed, just in case I have to run.", "sad"), S("Last night I unpacked it.|| [happy]All of it, right down to the bottom."),
        C([{ t: "Leave it unpacked.", pts: 25, then: [S("Is that doctor's orders? [happy]Fine. I'll take yours, for once.")] },
          { t: "What changed?", pts: 20, then: [S("[blush]You know exactly what changed. Don't make me say it out loud.")] }])] }
    ],
    fine: ["I'm holding together, like a good stitch.", "Tired, but [happy]the useful kind of tired, for once.", "Better, now that you've asked. [happy]Don't let it go to your head."],
    recall: [[["ledger", "living"], "The second page of my ledger is getting crowded. [happy]That's a good problem to have."], [["j_hope", "together"], "You asked me to help make it true, back when I first got here. [think]I think about that more than I let on."], [["wren", "like"], "[happy]Wren would've bossed you around, you know. Fondly, but constantly."]]
  },
  cal: {
    open: {
      miss: ["I was starting to think you'd sprung a leak somewhere. [happy]Glad you didn't."],
      hurt: ["[surprised]You're all dented up. Go let Juniper look at you first. I'll still be here."],
      tired: ["You're running way past your duty cycle. Get some sleep tonight. [think]Actual sleep, not lying there thinking."],
      late: ["Even the pump gets to rest at night.| [think]Well, it doesn't. But you should."],
      morning: ["Morning. Pressure's good today. [happy]How's yours?"]
    },
    deep: [
      { h: 1, s: [S("My dad fixed radios, and I fix water."), S("My brother Mateo never fixed a thing in his life. [happy]He just talked to everybody he met."),
        C([{ t: "Sounds like a good mix.", pts: 15, then: [S("[happy]It was. Made for a loud house.")] },
          { t: "Which one are you more like?", pts: 20, then: [S("Dad, on paper.| [sad]Mateo, when I'm tired. I catch myself talking to the pump.")] }])] },
      { h: 3, s: [S("I got out of the city on the last truck.", "sad"), S("Mateo said he'd catch the next one.|| There wasn't a next one."),
        C([{ t: "You couldn't have known.", pts: 20, then: [S("I know that.| [sad]Knowing it just doesn't help as much as people think it should.")] },
          { t: "That's why you listen every night.", pts: 25, flag: ["mateo_why", 1], then: [S("Yeah, it is.| [blush]You're good at this, you know. It's a little annoying.")] }])] },
      { h: 5, s: [S("I fixed the ground line on the radio tower today. Nobody asked me to. [happy]It was just bugging me."), S("Whoever's listening out there will hear us a lot clearer now.", "think"),
        C([{ t: "Good. Let them hear us.", pts: 25, then: [S("[happy]Yeah. Let them hear there's clean water here.")] },
          { t: "You did it for him.", pts: 20, then: [S("[sad]Maybe a little.| Mostly it was for the signal. [happy]Mostly.")] }])] }
    ],
    fine: ["Everything's running. I'm counting myself in that.", "Better than the pump today. [happy]Don't tell the pump I said so.", "It's quiet in my head today, [think]and I don't fully trust it."],
    recall: [[["mateo", "together"], "Your crate's still sitting by the tower. [happy]Nobody else sits on it, just so you know."], [["c_first", "help"], "When we met, you said \"help me fix it.\" Most people just say \"fix it.\" [think]That's a big difference."], [["mateo_why", 1], "Still nothing but static on ninety-one point six. [happy]I'm still listening, though."]]
  },
  nettie: {
    open: {
      miss: ["I thought the dust had carried you off. [happy]Come here and let me get a look at you."],
      hurt: ["[sad]Oh, kiddo, look at the state of you. Sit down and I'll go find a clean rag."],
      tired: ["You're drooping like lettuce in June. Go lie down before you fall down."],
      late: ["It's past your bedtime and mine.| [think]That wasn't a suggestion, by the way."],
      morning: ["Well, aren't you the early bird. [happy]Walt was one too, and he was insufferable about it."]
    },
    deep: [
      { h: 1, s: [S("My hands have started shaking in the mornings.", "think"), S("The seeds don't seem to mind. [happy]They've been through worse than a little shaking."),
        C([{ t: "I can do the fiddly ones.", pts: 20, then: [S("[happy]Good. Young hands are perfect for it, and I'll supervise.")] },
          { t: "Does it scare you?", pts: 20, then: [S("Kiddo, at my age everything's a little scary.| [happy]You plant anyway. That's the trick.")] }])] },
      { h: 3, s: [S("Walt and I had a boy.| He'd be about your age now.", "sad"), S("Oh, don't look at me like that, it was a long time ago. [happy]And I'm allowed to adopt a little, aren't I?"),
        C([{ t: "I'd like that.", pts: 30, flag: ["net_kid", 1], then: [S("[blush]Well, then.| Don't go expecting a birthday cake.| [happy]Expect two.")] },
          { t: "What was his name?", pts: 20, then: [S("Samuel.| [happy]He hated it, so everybody called him Sully.")] }])] },
      { h: 5, s: [S("When I go, the seed jars go to you.", "think"), S("No, hush now. Somebody has to know which beans are which."),
        C([{ t: "You're not going anywhere.", pts: 25, then: [S("[happy]Not today, anyway. My knees won't allow it.")] },
          { t: "I'll keep every label.", pts: 25, then: [S("[sad]I know you will.| That's exactly why it's you.")] }])] }
    ],
    fine: ["Creaky, same as yesterday, [happy]and the same as tomorrow, I expect.", "Better than the weeds are doing, I'll tell you that much.", "I'm old, kiddo. [happy]I'm not done yet, though."],
    recall: [[["net_kid", 1], "[happy]Two birthday cakes. Don't think I've forgotten."], [["waltNet", 1], "You still carry Walt's map around? [happy]Good. Just don't fold it wrong. He'd know."]]
  },
  theo: {
    open: {
      miss: ["I was wondering where you'd got to. [happy]The creek missed you, and so did I."],
      hurt: ["[sad]You're limping a bit. Come sit on the dock for a while. The water helps."],
      tired: ["You usually walk loud, but today you're walking heavy. You ought to rest."],
      late: ["The owls are out already. [think]That usually means people should be in."],
      morning: ["Morning. [happy]The heron came through again at first light."]
    },
    deep: [
      { h: 1, s: [S("I talk to the birds I carve. Is that strange?", "think"),
        C([{ t: "Not at all.", pts: 20, then: [S("[happy]Good. They never talk back, which is very restful.")] },
          { t: "What do you tell them?", pts: 20, then: [S("Mostly where I've seen their kind lately.| [sad]Which, for a long time, was nowhere.")] }])] },
      { h: 3, s: [S("My name's still on a list up at the ranger station, under missing.", "sad"), S("I never crossed it out. It didn't seem fair, since I was the one who stayed."),
        C([{ t: "Cross it out. You're found.", pts: 30, flag: ["theo_found", 1], then: [S("[surprised]Found.|| [happy]Alright. Tomorrow I'll walk up there and do it.")] },
          { t: "Maybe they're still looking.", pts: 15, then: [S("Maybe so.| [think]Or maybe I'm the one who stopped looking.")] }])] },
      { h: 5, s: [S("I saw a deer this morning, the first one in four years.", "happy"), S("It looked at me like *I* was the strange one."),
        C([{ t: "You kind of are.", pts: 20, then: [S("[happy]That's fair. I'll take strange, as long as I'm here.")] },
          { t: "The valley's coming back.", pts: 25, then: [S("It is.| [blush]And you're the one bringing it back. Let me say that.")] }])] }
    ],
    fine: ["Quiet, but the good kind of quiet.", "The creek's running high, [happy]and so am I, I suppose.", "Better, now that there's company."],
    recall: [[["dove", "landing"], "[happy]The dove's still landing on my windowsill, every single morning."], [["theo_found", 1], "I crossed my name off that list, like you said. [happy]Then I walked home the long way."], [["t_first", "staying"], "The day we met, you told me you were staying. [think]You really meant it."]]
  },
  odette: {
    open: {
      miss: ["Well, there you are. [happy]I was about to send out a search rig."],
      hurt: ["[surprised]Who did that to you?| [sad]Sit down. I've got a cold can around here somewhere."],
      tired: ["You need to pull over. [think]That's trucker for go to bed."],
      late: ["Running through the night is how drivers end up in a ditch. Go on home."],
      morning: ["Morning! [happy]The coffee's pretend, but at least it's hot."]
    },
    deep: [
      { h: 1, s: [S("I talk to Delphine when it gets quiet out here.", "think"), S("She's a good listener. [happy]Terrible at conversation, though."),
        C([{ t: "What do you talk about?", pts: 20, then: [S("Routes we never got around to taking.| [happy]She always wanted to see the coast.")] },
          { t: "I'm a decent conversationalist.", pts: 20, then: [S("[happy]Decent, huh? I'll write that down. *Decent.*")] }])] },
      { h: 3, s: [S("My dad sent me a postcard from every state he drove through.", "think"), S("The last one never came.|| [sad]I still check the post box every morning."),
        C([{ t: "Want company when you check?", pts: 30, flag: ["post_box", 1], then: [S("[blush]Yeah.| I'd like that. Seven sharp, and don't be late.")] },
          { t: "Maybe it's still on its way.", pts: 15, then: [S("[think]That's a nice thing to think.| I'll go ahead and think it.")] }])] },
      { h: 5, s: [S("I priced out Delphine today, for scrap."), S("Then I tore the page right out of the ledger.| [happy]Some things don't belong in there."),
        C([{ t: "Like what?", pts: 20, then: [S("[blush]Like this.| Like all of you.")] },
          { t: "Delphine stays.", pts: 25, then: [S("[happy]Delphine stays. Partners don't get scrapped.")] }])] }
    ],
    fine: ["I'm in the black, for once.", "Wheels down and engine warm. [happy]I'd call that fine.", "Better than the highway ever made me feel. [think]Don't tell it I said so."],
    recall: [[["post_box", 1], "Seven sharp tomorrow, right? [happy]That post box won't check itself."], [["o_first", "road"], "You asked me once if I miss the road. [think]Less and less, lately."]]
  },
  ines: {
    open: {
      miss: ["Where have you been? [happy]The whole square's been off-key without you."],
      hurt: ["[sad]Oh no, look at you. Here, sit down and I'll play something quiet."],
      tired: ["You sound like a cello with a loose string. Go home and get some sleep."],
      late: ["Even the crickets are wrapping up for the night. [happy]That's my way of saying goodnight."],
      morning: ["Morning! [happy]The light's doing that lovely thing again."]
    },
    deep: [
      { h: 1, s: [S("Do you have a favorite song?", "think"), S("Don't tell me what it is. Just hum the first note."),
        C([{ t: "Hum a note.", pts: 20, then: [S("[happy]Oh, I know that one.| [think]A minor key. Interesting choice.")] },
          { t: "I don't really sing.", pts: 15, then: [S("Everybody sings. [happy]Some people just haven't caught themselves doing it yet.")] }])] },
      { h: 3, s: [S("The day the school closed, the kids sang to me.", "sad"), S("They thought I needed cheering up.|| They were right."),
        C([{ t: "Where are they now?", pts: 20, then: [S("Scattered all over.| [sad]I like to think they're singing somewhere.")] },
          { t: "Teach us what they sang.", pts: 30, flag: ["ines_round", 1], then: [S("[happy]It's a round, where everyone starts at a different time.| [think]A bit like this valley, really.")] }])] },
      { h: 5, s: [S("My voice cracked on the high note last night.", "think"), S("Nobody seemed to notice.| [happy]Or everyone did, and they loved me anyway."),
        C([{ t: "Everybody loved you anyway.", pts: 25, then: [S("[blush]That's the right answer.")] },
          { t: "I noticed.", pts: 20, then: [S("[happy]Of course you did. You always notice.")] }])] }
    ],
    fine: ["I'm in tune today, thanks for asking.", "A little flat this morning. [happy]Ask me again after supper.", "I've been humming all day, and that's how I know I'm fine."],
    recall: [[["ines_round", 1], "Will you practice the round with me later? [happy]You come in second."], [["song", "valley"], "Your line made it into the valley song. [happy]I'm not telling you which one."]]
  }
};

/* what they say once, the first time they see you after you've been somewhere that matters to them */
var RUIN_NEWS = {
  cal: { need: function () { return count('logbook') > 0; }, key: 'logbook', s: [
    S("[surprised]Is that the foreman's logbook from the depot? Let me see it."),
    S("Contaminant at intake, source upstream.|| [think]That's the dam works, up past the ridge."),
    S("If the poison's coming down from there, it'll keep coming no matter how much mustard we plant.", "sad"),
    S("I'm going to need to think about this. Hang on to that book.", "think")] },
  juniper: { need: function () { return !!G.flags.warden_pharmacy; }, key: 'stockroom', s: [
    S("[surprised]You got all the way down to the stockroom under the pharmacy?"),
    S("Those were my jars. I hid what was left down there when people started breaking in,| [sad]and then I was too scared to go back for it."),
    S("Thank you for going where I couldn't.", "happy")] },
  ines: { need: function () { return !!G.flags.warden_school && !G.flags.notes; }, key: 'school', s: [
    S("Somebody said you went down into the old school.", "think"),
    S("[sad]I haven't been able to walk past it since we closed.| Is the music room still there?")] }
};
function ruinNews(id) {
  var r = RUIN_NEWS[id], n = G.npc[id];
  if (!r || n.seen['n_' + r.key] || !r.need()) return null;
  n.seen['n_' + r.key] = G.day;
  return r.s;
}
var INES_NOTES = [
  S("[surprised]Where did you... These are from my classroom."),
  S("Marisol, Teo, little Danny with the drum.| [sad]I remember every one of them."),
  S("\"Music teacher, like Ms. Duarte.\"|| [blush]I'm going to put this one on the piano, where I can see it every day.", "happy")
];

/* the first thing they say today, if something's up */
function opener(id) {
  var o = TALK_MORE[id] && TALK_MORE[id].open, n = G.npc[id];
  if (!o || n.talk === G.day) return null;
  var pick = function (list) { return list[(G.day + id.length) % list.length]; };
  if (G.hp < 60 && o.hurt) return pick(o.hurt);
  if (n.talk && G.day - n.talk >= 3 && o.miss) return pick(o.miss);
  if (G.energy < 18 && o.tired) return pick(o.tired);
  if (G.min >= 930 && o.late) return pick(o.late);
  if (G.min < 90 && o.morning && Math.random() < 0.5) return pick(o.morning);
  return null;
}
/* now and then they bring up something you chose before */
function recallLine(id) {
  var r = TALK_MORE[id] && TALK_MORE[id].recall, n = G.npc[id];
  if (!r || Math.random() > 0.3) return null;
  for (var i = 0; i < r.length; i++) {
    var f = r[i][0], key = 'r' + i;
    if (G.flags[f[0]] === f[1] && n.seen[key] !== G.day && (!n.seen[key] || G.day - n.seen[key] >= 6)) { n.seen[key] = G.day; return r[i][1]; }
  }
  return null;
}
function dailyLine(id) {
  var n = G.npc[id], mood = n.partner || n.court ? 'happy' : 'neutral';
  var news = ruinNews(id);
  if (news) return news;
  var line = (id === 'theo' && theoFishLine()) || opener(id) || recallLine(id) || chatter(id);
  return [S(line, mood)];
}
/* the next heart-to-heart they're ready for */
function nextDeep(id) {
  var d = TALK_MORE[id] && TALK_MORE[id].deep, n = G.npc[id], h = hearts(id);
  if (!d) return null;
  for (var i = 0; i < d.length; i++) if (h >= d[i].h && !n.seen['d' + i]) return i;
  return null;
}
/* the choices at the end of an everyday chat */
function dailyChoices(id) {
  var n = G.npc[id], list = [];
  if (n.gift !== G.day && giftable().length) list.push({ t: 'Give something', fn: function () { openGift(id); } });
  if (n.asked !== G.day && TALK_MORE[id]) {
    var di = nextDeep(id);
    list.push({ t: di !== null ? 'Got a minute?' : 'How are you holding up?', then: function () {
      n.asked = G.day;
      var k = nextDeep(id);
      if (k !== null) { n.seen['d' + k] = G.day; addPts(id, 5); return TALK_MORE[id].deep[k].s.concat([{ choices: dailyChoices(id), bare: true }]); }
      var f = TALK_MORE[id].fine;
      return [S(f[(G.day + n.pts) % f.length])].concat([{ choices: dailyChoices(id), bare: true }]);
    } });
  }
  list.push({ t: 'See you around.' });
  return list;
}
