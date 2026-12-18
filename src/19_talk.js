/* talk: the deeper layer of everyday conversation.
   open    first words of the day when something's up: you've been away, you're hurt, worn out, out late, or up early
   deep    heart-to-hearts behind "Got a minute?", one a day, unlocked by hearts, between the big heart scenes
   fine    what they say to "How are you holding up?" when there's nothing deeper today
   recall  callbacks to things you chose before ([flag, value]) */
var TALK_MORE = {
  juniper: {
    open: {
      miss: ["[think]There you are.| I was about to file a missing person report.| With who, I don't know."],
      hurt: ["[surprised]Hold still.|| [sad]You went into the ruins again, didn't you.", "That's a lot of bruise for one person.| Clinic. [think]That's not a request."],
      tired: ["You're running on fumes.| Eat something.| [think]That's the whole prescription."],
      late: ["It's late.| [sad]I've seen what no sleep does to people. Go home."],
      morning: ["Morning.| [happy]You look almost rested. Almost."]
    },
    deep: [
      { h: 1, s: [S("Can I tell you a doctor secret?", "think"), S("Half of medicine is sitting with someone.|| The other half is also sitting.| [happy]With a needle."),
        C([{ t: "Then sit with me.", pts: 20, then: [S("[happy]Prescription accepted.")] },
          { t: "What's the needle for?", pts: 10, then: [S("Knowing when to stop talking.| Like now.| [happy]See?")] }])] },
      { h: 3, s: [S("I had a sister. Wren.", "think"), S("She'd have hated it here.| [happy]For about a week.| Then she'd have run the place."),
        C([{ t: "What happened to her?", pts: 15, then: [S("Flu. The second winter.|| [sad]I had nothing to give her but company."), S("So I gave her all of it.", "sad")] },
          { t: "She sounds like you.", pts: 25, flag: ["wren", "like"], then: [S("[blush]...|Nobody's said that in a long time.| Thank you.")] }])] },
      { h: 5, s: [S("Some nights I still pack my bag.| In case I have to run.", "sad"), S("Last night I unpacked it.|| [happy]All of it."),
        C([{ t: "Leave it unpacked.", pts: 25, then: [S("Doctor's orders?| [happy]Fine. Yours.")] },
          { t: "What changed?", pts: 20, then: [S("[blush]You know what changed.| Don't make me say it twice.")] }])] }
    ],
    fine: ["Holding. Like a good stitch.", "Tired. [happy]The useful kind.", "Better since you asked.| [happy]Don't let it go to your head."],
    recall: [[["ledger", "living"], "The second page is getting crowded.| [happy]Good problem."], [["j_hope", "together"], "\"Help make it true.\"| [think]I think about that more than I let on."], [["wren", "like"], "[happy]Wren would've bossed you around. Fondly."]]
  },
  cal: {
    open: {
      miss: ["Thought you'd sprung a leak somewhere.| [happy]Good. You didn't."],
      hurt: ["[surprised]You're dented.| Go see Juniper. I'll wait."],
      tired: ["Your duty cycle's off.| Sleep.| [think]That means sleep."],
      late: ["Even the pump rests at night.| [think]Well. It doesn't. You should."],
      morning: ["Morning. Pressure's good.| [happy]Yours?"]
    },
    deep: [
      { h: 1, s: [S("My dad fixed radios. I fix water."), S("Mateo fixed nothing.| [happy]He just talked to everybody."),
        C([{ t: "Sounds like a good mix.", pts: 15, then: [S("[happy]It was. Loud house.")] },
          { t: "Which one are you more like?", pts: 20, then: [S("Dad, on paper.|| [sad]Mateo, when I'm tired.| I talk to the pump.")] }])] },
      { h: 3, s: [S("I took the last truck out of the city.", "sad"), S("Mateo said he'd catch the next one.|| There wasn't a next one."),
        C([{ t: "You couldn't have known.", pts: 20, then: [S("I know.| [sad]Knowing doesn't help as much as people think.")] },
          { t: "That's why you listen every night.", pts: 25, flag: ["mateo_why", 1], then: [S("...|Yeah.| [blush]You're good at this. It's annoying.")] }])] },
      { h: 5, s: [S("Fixed the tower's ground line today. Nobody asked.| [happy]It bugged me."), S("Whoever's listening out there hears us clearer now.", "think"),
        C([{ t: "Good. Let them hear us.", pts: 25, then: [S("[happy]Yeah.| Let them hear there's water here.")] },
          { t: "You did it for him.", pts: 20, then: [S("[sad]...|Maybe a little.| Mostly for the signal. [happy]Mostly.")] }])] }
    ],
    fine: ["Functional.", "Better than the pump.| [happy]Don't tell the pump.", "Quiet in my head today.| [think]I'm suspicious of it."],
    recall: [[["mateo", "together"], "Your crate's still by the tower.| [happy]Nobody else sits on it."], [["c_first", "help"], "You said \"help me fix it.\" Most people say \"fix it.\"| [think]Big difference."], [["mateo_why", 1], "Ninety-one point six. Static.| [happy]Still listening."]]
  },
  nettie: {
    open: {
      miss: ["Thought the dust took you.| [happy]Come here, let me look at you."],
      hurt: ["[sad]Oh, kiddo. Look at you.| Sit. I'll find a rag."],
      tired: ["You're drooping like June lettuce.| Go lie down."],
      late: ["Bed.| [think]I'm not asking."],
      morning: ["Early bird.| [happy]Walt was one. Insufferable."]
    },
    deep: [
      { h: 1, s: [S("My hands shake in the mornings now.", "think"), S("Seeds don't mind.| [happy]They've been shaken worse."),
        C([{ t: "I can do the fiddly ones.", pts: 20, then: [S("[happy]Good. Young hands. Perfect for it.")] },
          { t: "Does it scare you?", pts: 20, then: [S("Kiddo, at my age everything's a little scary.|| [happy]You plant anyway.")] }])] },
      { h: 3, s: [S("Walt and I had a boy.|| He'd be about your age.", "sad"), S("Don't look like that. It was a long time ago.| [happy]I'm allowed to adopt a little."),
        C([{ t: "I'd like that.", pts: 30, flag: ["net_kid", 1], then: [S("[blush]Well.| Don't expect a birthday cake.| [happy]Expect two.")] },
          { t: "What was his name?", pts: 20, then: [S("Samuel.|| [happy]He hated it. Went by Sully.")] }])] },
      { h: 5, s: [S("When I go, the jars go to you.", "think"), S("No, hush. Somebody has to know which beans are which."),
        C([{ t: "You're not going anywhere.", pts: 25, then: [S("[happy]Not today. My knees won't allow it.")] },
          { t: "I'll keep every label.", pts: 25, then: [S("[sad]...|I know you will.|| That's why it's you.")] }])] }
    ],
    fine: ["Creaky. Same as yesterday.| [happy]Same as tomorrow.", "Better than the weeds.", "I'm old, kiddo.| [happy]Not done."],
    recall: [[["net_kid", 1], "[happy]Two cakes. I haven't forgotten."], [["waltNet", 1], "Walt's map still in your pocket?| [happy]Good. Don't fold it wrong. He'd know."]]
  },
  theo: {
    open: {
      miss: ["Wondered where you'd got to.| [happy]The creek missed you.| So did I."],
      hurt: ["[sad]You're limping.| Sit on the dock a while. Water helps."],
      tired: ["You walk loud. Today you walk heavy.| Rest."],
      late: ["Owls are out.| [think]That means you should be in."],
      morning: ["Morning.| [happy]Heron came through."]
    },
    deep: [
      { h: 1, s: [S("I talk to the birds I carve.| Is that strange?", "think"),
        C([{ t: "Not at all.", pts: 20, then: [S("[happy]Good. They don't talk back. Very restful.")] },
          { t: "What do you tell them?", pts: 20, then: [S("Where I've seen their kind lately.|| [sad]Mostly, I haven't.")] }])] },
      { h: 3, s: [S("My name's on a list up at the station.| Missing.", "sad"), S("I never crossed it out.| Didn't seem fair. I was the one who stayed."),
        C([{ t: "Cross it out. You're found.", pts: 30, flag: ["theo_found", 1], then: [S("[surprised]...|Found.|| [happy]Alright. Tomorrow I'll walk up there.")] },
          { t: "Maybe they're still looking.", pts: 15, then: [S("Maybe.| [think]Maybe I'm the one who stopped.")] }])] },
      { h: 5, s: [S("I saw a deer today.| First in four years.", "happy"), S("It looked at me like *I* was the strange one."),
        C([{ t: "You kind of are.", pts: 20, then: [S("[happy]Fair.| I'll take strange and here.")] },
          { t: "The valley's coming back.", pts: 25, then: [S("It is.|| [blush]You're bringing it back. Let me say that.")] }])] }
    ],
    fine: ["Quiet. The good kind.", "The creek's high.| [happy]So are my spirits.", "Better with company."],
    recall: [[["dove", "landing"], "[happy]The dove's still landing. Every morning."], [["theo_found", 1], "I crossed my name off the list.| [happy]Walked home the long way."], [["t_first", "staying"], "\"I'm staying,\" you said.| [think]You meant it."]]
  },
  odette: {
    open: {
      miss: ["There you are.| [happy]I was about to send out a search rig."],
      hurt: ["[surprised]Who did that to you?| [sad]Sit. I've got a cold can somewhere."],
      tired: ["Pull over.| [think]That's trucker for go to bed."],
      late: ["Running nights is how drivers end up in ditches.| Go home."],
      morning: ["Morning.| [happy]Coffee's pretend, but it's hot."]
    },
    deep: [
      { h: 1, s: [S("I talk to Delphine when it's quiet.", "think"), S("Good listener.| [happy]Terrible conversationalist."),
        C([{ t: "What do you talk about?", pts: 20, then: [S("Routes we never took.|| [happy]She always wanted the coast.")] },
          { t: "I'm a decent conversationalist.", pts: 20, then: [S("[happy]Decent. I'll write that down.| *Decent.*")] }])] },
      { h: 3, s: [S("My dad sent me a postcard from every state he drove.", "think"), S("The last one never came.|| [sad]I still check the post box. Every morning."),
        C([{ t: "Want company when you check?", pts: 30, flag: ["post_box", 1], then: [S("[blush]...|Yeah.| Seven sharp. Don't be late.")] },
          { t: "Maybe it's still on its way.", pts: 15, then: [S("[think]That's a nice thing to think.|| I'll think it.")] }])] },
      { h: 5, s: [S("I priced out Delphine today. Scrap value."), S("Then I tore the page out.|| [happy]Some things don't go in the ledger."),
        C([{ t: "Like what?", pts: 20, then: [S("[blush]Like this.| Like you lot.")] },
          { t: "Delphine stays.", pts: 25, then: [S("[happy]Delphine stays.| Partners don't get scrapped.")] }])] }
    ],
    fine: ["In the black, for once.", "Wheels down, engine warm.| [happy]Fine.", "Better than the highway.| [think]Don't tell it I said so."],
    recall: [[["post_box", 1], "Seven sharp tomorrow?| [happy]The post box won't check itself."], [["o_first", "road"], "You asked if I miss the road.| [think]Less, lately."]]
  },
  ines: {
    open: {
      miss: ["Where've you been?| [happy]The square's been off-key without you."],
      hurt: ["[sad]Oh no. Here, sit.| I'll play something quiet."],
      tired: ["You sound like a cello with a loose string.| Go to bed."],
      late: ["Even the crickets are wrapping up.| [happy]Goodnight, I mean."],
      morning: ["Morning!| [happy]The light's doing the thing again."]
    },
    deep: [
      { h: 1, s: [S("Do you have a favorite song?", "think"), S("Don't say it.| Just hum the first note."),
        C([{ t: "Hum a note.", pts: 20, then: [S("[happy]Oh, I know that one.| [think]Minor key. Interesting.")] },
          { t: "I don't really sing.", pts: 15, then: [S("Everyone sings.| [happy]Some people just haven't caught themselves yet.")] }])] },
      { h: 3, s: [S("The day the school closed, the kids sang to me.", "sad"), S("They thought I needed cheering up.|| They were right."),
        C([{ t: "Where are they now?", pts: 20, then: [S("Scattered.|| [sad]I like to think they're singing somewhere.")] },
          { t: "Teach us what they sang.", pts: 30, flag: ["ines_round", 1], then: [S("[happy]A round. Everyone starts at a different time.|| [think]Like this valley, really.")] }])] },
      { h: 5, s: [S("My voice cracked on the high note last night.", "think"), S("Nobody noticed.|| [happy]Or everybody did and loved me anyway."),
        C([{ t: "Everybody loved you anyway.", pts: 25, then: [S("[blush]...|That's the right answer.")] },
          { t: "I noticed.", pts: 20, then: [S("[happy]Of course you did.| You always notice.")] }])] }
    ],
    fine: ["In tune, today.", "A little flat.| [happy]Ask me after supper.", "Humming.| That's how I know I'm fine."],
    recall: [[["ines_round", 1], "Practice the round with me later?| [happy]You come in second."], [["song", "valley"], "Your line's in the valley song.| [happy]I won't say which one."]]
  }
};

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
  var line = opener(id) || recallLine(id) || chatter(id);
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
