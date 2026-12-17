/* story: everything people say. {name} is the player, {dog} the dog. */
function S(t, e) { return { t: t, e: e || 'neutral' }; }
function N(t) { return { who: '', t: t }; }
function Y(t) { return { who: 'you', t: t }; }
function C(list) { return { choices: list }; }

var INTRO = [
  N("For months the radio said it under the static. \"This is Greenhollow. There's green here. Come home.\""),
  N("You walked nine days to find it."),
  N("Greenhollow is grey. The pond is sick. The radio tower leans, silent."),
  N("On the step of the only standing shack sits a tin of seeds. The label says FOR WHOEVER COMES."),
  Y("Alright. If there's no green here yet, I'll make some.")
];

var DOG_SCENE = [
  N("A thin dog has been watching you work. It sits down just close enough to be counted."),
  Y("You hungry? You can stay. I'll call you {dog}."),
  N("{dog} thumps its tail once, like it had already decided.")
];

var TALK = {
  juniper: {
    arrive: [
      N("A woman with a canvas pack stops at the south gate and looks around for a long time."),
      S("So the voice on the radio is a real person. I half figured it was a loop nobody turned off."),
      S("I'm Juniper. I'm a medic. Or I was, back when there was a clinic to be a medic in."),
      S("When the radio said green, I was picturing... more of it.", "think"),
      C([
        { t: "We're working on it.", pts: 20, flag: ["j_hope", "work"], then: [S("Working on it. Alright. That's more than most places manage.", "happy")] },
        { t: "Honestly? It's mostly dirt.", pts: 15, flag: ["j_hope", "honest"], then: [S("Ha. Honest. I can work with honest.", "happy")] },
        { t: "Stay and help me make it true.", pts: 35, flag: ["j_hope", "together"], then: [S("...Okay. Nobody's asked me to help make anything in a long while.", "blush")] }
      ]),
      S("I'll pitch my things by the path. If you bleed on something, tell me first.")
    ],
    t0: ["Eat something before you swing that hoe. Doctor's orders.", "I boiled the pond water twice. It still smells like a wet nickel.", "I keep a list of what we have. It's a very short list.", "Wash those hands. With what, I don't know. Think of something."],
    t1: ["You've got dirt on your face. No, leave it. It suits you.", "At the clinic we had one plant on the windowsill. It was plastic. We still watered it.", "I found a button today. Just a button. I'm keeping it."],
    t2: ["I slept through the night. First time in... I don't know. Don't make it a thing.", "If you go into the ruins, come back. That's not advice. That's a request.", "I like how it sounds here in the morning. Nothing. Then something."],
    t3: ["I used to count the people I couldn't help. I'm starting a new count.", "Sit a minute. The weeds will still be there. They're very committed.", "You make this place feel like it's allowed to get better."],
    dust: ["Cloth over your mouth. I mean it.", "Dust gets into everything. Ears. Boots. Feelings."],
    acid: ["Stay off the ground... well. As much as a person can."],
    rain: ["Clean rain. Listen to that. Just listen."],
    g1: "Did you see? Something with wings was down by the water.",
    g2: "I keep catching myself humming. Very unprofessional.",
    courting: ["Hi. I was thinking about you. In a completely medical way. No, that's worse.", "Walk with me later? I'll pretend I'm checking your posture."],
    partner: ["Morning, you. The coffee's imaginary, but I made it with love.", "Come here. No reason. I checked, you're healthy. Just come here."],
    gift: { loved: "Oh. Where did you even find this? ...Thank you.", liked: "That's kind. I'll put it somewhere the dust can't get it.", neutral: "Sure. Everything gets used eventually.", hated: "Is this a hint that I should fix something? I only fix people." },
    quest: {
      item: "medkit", project: "clinic",
      ask: [S("Can I ask you for something?", "think"), S("The pharmacy on the north road had a field kit in the back. Steel case, green stripe."), S("I can't run a clinic out of my coat pockets. Try the second floor, if there's still a floor.")],
      done: [S("You actually found it. Look at that. Scissors. Real scissors.", "happy"), S("Put up four walls at the workbench and I'll keep everybody upright.")],
      built: [S("A real table. A real shelf. Sit. No, nothing's wrong. I just wanted to see somebody sit in it.", "blush")]
    },
    hearts: {
      2: [N("Juniper is writing in a small book with a cracked cover. She doesn't close it when you sit."),
        S("Don't look so worried. It's a ledger. Names from the clinic."),
        S("I write them down so somebody remembers they were here.", "sad"),
        C([
          { t: "Tell me about one of them.", pts: 30, flag: ["ledger", "asked"], then: [S("Mr. Abernathy. Brought me one radish a week like it was gold. It was, honestly.", "happy"), S("He'd like that you're growing things.")] },
          { t: "That sounds heavy to carry.", pts: 15, then: [S("It is. It's supposed to be. But thank you for noticing.")] },
          { t: "Add the living ones too.", pts: 40, flag: ["ledger", "living"], then: [S("...A second page.", "surprised"), S("Huh. I hadn't thought of that.", "blush")] }
        ])],
      4: [N("You find Juniper by the fire long after everyone else has gone in."),
        S("I locked the clinic when I left. Did I ever tell you that?"),
        S("There was nothing left in it. And I still turned the key.", "sad"),
        C([
          { t: "So someone could come back to it.", pts: 35, then: [S("So someone could. Maybe me, with you, some day, with an actual plan.", "happy")] },
          { t: "Because it was still yours.", pts: 30, then: [S("Yeah. I think I wasn't done with it yet.")] },
          { t: "Because you're careful. That's good.", pts: 25, then: [S("Careful. I'll take careful. It beats what I was calling it.", "happy")] }
        ]),
        S("Go to bed. I'll put the fire out.")],
      6: [S(function (G) { return G.flags.ledger === "living" ? "I did what you said. I started the second page. Living people." : "I started a second page in the ledger. Only living people go on it."; }),
        S("Guess who's at the top. Go on.", "happy"),
        C([
          { t: "{dog}?", pts: 15, then: [S("The dog is second. Try again.", "happy")] },
          { t: "Me?", pts: 40, then: [S("Don't look so pleased. ...Look a little pleased.", "blush")] },
          { t: "You, I hope.", pts: 40, then: [S("...That's a new one. I'll have to write myself in.", "surprised")] }
        ]),
        S(function (G) { return G.flags.j_hope === "together" ? "You asked me to help make it true. I think I've started believing it." : "I think I've started believing this place might actually work."; }, "happy")]
    },
    court: { yes: [S("Is this... Nobody's given me flowers since the city.", "surprised"), S("Yes. Obviously yes. Don't let it go to your head.", "blush")], notYet: [S("That's sweet. Let's get to know each other first.", "happy")], taken: [S("I think your heart's already somewhere else. That's alright.", "sad")] },
    promise: [S("I'm not good at asking for things. So I'm just going to tell you.", "think"), S("I want to stay. Not in the valley. Here. With you.", "blush"),
      C([{ t: "Then stay.", pts: 60, partner: true, then: [S("Good. That's settled. I get the side of the cabin with the window.", "happy")] }, { t: "There's nothing I want more.", pts: 60, partner: true, then: [S("Oh, don't make me cry, I'm dehydrated enough.", "happy")] }, { t: "I need a little more time.", pts: 0, later: true, then: [S("Then take it. I'm not going anywhere.")] }])]
  },

  cal: {
    arrive: [
      N("A man with a tool roll over his shoulder stands by the pump, listening to it the way a doctor listens to a chest."),
      S("I heard that pump cycle from the ridge. Nobody's gotten one of those to cycle in four years.", "surprised"),
      S("Cal Ortiz. I fix water. Used to fix a whole city's water."),
      S("Your intake's upside down, by the way."),
      C([
        { t: "Then help me fix it.", pts: 35, flag: ["c_first", "help"], then: [S("...Yeah. Alright. Yeah, I can do that.", "happy")] },
        { t: "It works, though.", pts: 10, then: [S("It works today.")] },
        { t: "Are you always this charming?", pts: 20, then: [S("No. Usually worse.", "happy")] }
      ]),
      S("I'll set up by the tower. Good signal up there. In case.")
    ],
    t0: ["The pond's reading better. By reading I mean smelling.", "Don't throw that away. It's a perfectly good half of a thing.", "I fixed your bucket. It wasn't broken. Now it's better.", "If something starts ticking, come get me. If it stops ticking, also come get me."],
    t1: ["I turn the dial at night. Habit.", "Water finds the low spot. So do people, mostly. This is a good low spot.", "Machines are easy. They tell you what's wrong if you stay quiet long enough."],
    t2: ["You work harder than the pump, and the pump never takes breaks.", "I drew a better irrigation plan on the side of your barrel. You're welcome.", "It's quiet here. The good kind. I forgot there was a good kind."],
    t3: ["Mateo would've liked you. He'd have teased me about it.", "I stopped counting the exits. I noticed that today."],
    dust: ["Cover the intake. Cover everything. Cover me."],
    acid: ["That's not rain. That's a complaint from the sky."],
    rain: ["Free water. Nobody touch it, I want to look at it."],
    g1: "There's moss on my toolbox. I'm letting it stay.",
    g2: "Frogs. At the pond. I checked twice. I'm not tired.",
    courting: ["Hey. I saved you the good wrench. That's a big deal. Ask anyone.", "I had a thought about you. Then several. It got inefficient."],
    partner: ["Morning. I fixed the squeak in the door. You're welcome, love.", "I checked the pipes twice so I could stay in bed longer. Efficiency."],
    gift: { loved: "...You went looking for this. For me. Okay. Okay. Thank you.", liked: "Useful. Thank you.", neutral: "I'll find a place for it.", hated: "I'm not sure what I'm meant to do with this. I'll hold it for a while." },
    quest: {
      item: "binder", project: "shop",
      ask: [S("Your pump's good. Your arms will give out before it does."), S("The depot had the old waterworks binders. Pump schematics."), S("Bring me one and I'll build sprinklers. Lower floor, probably, under the fallen shelves.")],
      done: [S("This is it. The whole eastern grid. And notes. Somebody's notes.", "surprised"), S("Give me a roof and a bench and your crops will water themselves.", "happy")],
      built: [S("Sprinklers are at the workbench. Go on. Stand in one. For science.", "happy")]
    },
    hearts: {
      2: [N("Cal sits under the radio tower, turning a small dial a hair at a time."),
        S("Ninety-one point six. My brother said if he made it south, he'd broadcast there."),
        S("Three years. Static every night.", "sad"),
        C([
          { t: "We'll listen together.", pts: 40, flag: ["mateo", "together"], then: [S("...Okay. Pull up a crate. The trick is to not expect anything.", "happy")] },
          { t: "What was he like?", pts: 30, flag: ["mateo", "asked"], then: [S("Loud. Late. Sang the wrong words with total confidence.", "happy")] },
          { t: "What if he doesn't?", pts: 10, then: [S("Then I'll have listened. That's something a brother can do.")] }
        ])],
      4: [S("I've got one spoonful of coffee left. I was saving it for a good day."),
        S("I think the good day was last week and I missed it.", "sad"),
        C([
          { t: "Make it today.", pts: 40, then: [S("Today. Alright. Two cups, half a spoon each. Terrible. Perfect.", "happy")] },
          { t: "Save it. There'll be better ones.", pts: 30, then: [S("Better ones. You say that like you know. You might, actually.", "think")] },
          { t: "Give it to Nettie.", pts: 20, then: [S("Nettie would drink it and tell me it's weak. She'd be right.", "happy")] }
        ])],
      6: [N("A crackle on 91.6. Someone laughing, far off. Then only static."),
        S("Did you hear that? Tell me you heard that.", "surprised"),
        C([
          { t: "I heard it.", pts: 35, then: [S("Good. Then I'm not losing it. Or we both are.", "happy")] },
          { t: "It sounded like someone happy.", pts: 40, then: [S("He laughed like that. Stupidly. Like that.", "sad")] }
        ]),
        S(function (G) { return G.flags.mateo === "together" ? "You listened with me every time. You didn't have to." : "I'm going to keep listening. It'd be nice to have company."; }, "blush")]
    },
    court: { yes: [S("Oh. Flowers. For... me.", "surprised"), S("Yes. I'm going to need a vase. I'm going to build a vase.", "blush")], notYet: [S("I'm flattered. Slow down, though. I like to measure twice.", "think")], taken: [S("I think that's meant for someone else. It's okay.", "sad")] },
    promise: [S("I ran the numbers. I'm better here than anywhere else. By a wide margin."), S("The margin is you.", "blush"),
      C([{ t: "Stay with me.", pts: 60, partner: true, then: [S("Good. Great. I'll move my tools. Not all of them. Most of them.", "happy")] }, { t: "Show me the math later.", pts: 60, partner: true, then: [S("It's mostly hearts. I didn't expect that either.", "blush")] }, { t: "I need a little more time.", pts: 0, later: true, then: [S("Take it. I'm very patient. I fix water.")] }])]
  },

  nettie: {
    arrive: [
      N("An old woman pulling a handcart full of clinking jars stops at the gate and sniffs the air."),
      S("I smelled that fire from two miles off. Somebody's cooking potatoes. Somebody is under-salting them."),
      S("Nettie Harlan. I kept seeds in pickle jars through fourteen bad years. I figured they'd like to see dirt again."),
      C([
        { t: "We could really use you.", pts: 30, then: [S("Everybody could. Few say it. Good manners.", "happy")] },
        { t: "Are those seeds still good?", pts: 20, then: [S("Are you?", "think"), S("They are. So am I. Mostly.", "happy")] },
        { t: "Pull up a log.", pts: 35, then: [S("Now there's a proper welcome.", "happy")] }
      ]),
      S("I'll take the spot that gets morning light. Don't argue, I'm old."),
      N("Nettie presses a few paper twists into your hand. Moonpetal, beans and seed potatoes."),
      { give: [["s_moon", 3], ["s_bean", 4], ["s_potato", 4]] }
    ],
    t0: ["Mustard's your workhorse. Scrubflower's your mule.", "Never eat what's been cleaning the ground, kiddo. Compost it.", "A fence on the windward side, and the dust goes right over.", "Moonpetals like clean soil. So do I."],
    t1: ["Walt used to sing to the tomatoes. Badly. They grew anyway.", "Dirt's not dead. It's sleeping and sick. You treat sick things gently."],
    t2: ["You remind me of me, before the knees.", "Three greens make a lump of compost. Work it into the worst patches."],
    t3: ["I'm going to plant a pear. I won't see it fruit. Somebody will. That's the point."],
    dust: ["My knees said dust at breakfast. My knees are never wrong."],
    acid: ["Nasty stuff. Sit it out. The ground will forgive you."],
    rain: ["Oh, that's the good one. Smell that!"],
    g1: "Bees. One bee. I'm counting it.",
    g2: "Walt, you should see this. ...Sorry, kiddo. I talk to him sometimes.",
    courting: [], partner: [],
    gift: { loved: "Oh, aren't you sweet. Look at that color.", liked: "That'll do nicely. Sit, tell me your troubles.", neutral: "Hm. Into the cart it goes.", hated: "What am I, a magpie?" },
    quest: {
      item: "seedjar", project: "shed",
      ask: [S("I had a jar of pear seeds. Walt's. I lost it at the depot when the roof came down.", "sad"), S("I'm not asking you to risk your neck. I'm asking you to keep a good eye out.")],
      done: [S("...That's his handwriting on the lid. Oh, kiddo.", "sad"), S("Put up a little shed and I'll keep this place in seeds till I'm dust.", "happy")],
      built: [S("Every third morning, look on your step.", "happy")]
    },
    hearts: {
      2: [S("Here. Hold this jar. Gently. That's four hundred little futures."),
        S("You label everything. Year, place, who gave it to you."),
        C([
          { t: "Who gave you the first one?", pts: 35, then: [S("A girl at a bus station. Traded me beans for a blanket. Never saw her again. Grew her beans nine years.", "think")] },
          { t: "Teach me.", pts: 40, then: [S("Lesson one, patience. Lesson two is also patience.", "happy")] },
          { t: "That's a lot of jars.", pts: 10, then: [S("And I know every one. Go on, test me.", "happy")] }
        ]),
        { give: [["s_moon", 2], ["s_bean", 2]] }],
      4: [S("This was Walt's. Keeps the sun off and the bad thoughts out."),
        C([
          { t: "Tell me about him.", pts: 40, then: [S("He was wrong about most things and right about me.", "blush")] },
          { t: "I couldn't take that.", pts: 20, then: [S("You can and you will. It's a hat, not a kidney.", "happy")] }
        ]),
        S("There. Now you look like you belong to a garden.", "happy"), { hat: true }],
      6: [S("We're planting the pear today. Dig there. Not there. There.", "happy"),
        S("When it fruits, you tell it about me. And about him."),
        C([
          { t: "You'll tell it yourself.", pts: 40, then: [S("Stubborn. Good. I'll try.", "blush")] },
          { t: "I promise.", pts: 40, then: [S("I know you will.", "happy")] }
        ]), { pear: true }]
    },
    court: { yes: [], notYet: [S("Kiddo, I'm seventy one. Give those to somebody with working knees.", "happy")], taken: [] },
    promise: null
  }
};

var BANTER = [
  { need: ["juniper"], lines: [["juniper", "This is the first meal I've had sitting down in a week.", "happy"], ["you", "Then sit longer."], ["juniper", "Bossy. I like it.", "blush"]] },
  { need: ["cal"], lines: [["cal", "This meal has structure. I approve.", "happy"], ["you", "It's just beans."], ["cal", "Good beans are structure."]] },
  { need: ["juniper", "cal"], lines: [["juniper", "Cal, when did you last sleep?"], ["cal", "Define sleep."], ["juniper", "Eyes closed. Unconscious. No wrench."], ["cal", "Then no."]] },
  { need: ["juniper", "cal"], lines: [["cal", "I reinforced your table."], ["juniper", "It didn't need reinforcing."], ["cal", "It does now. I took a leg off to check.", "think"], ["juniper", "Oh my god.", "surprised"]] },
  { need: ["nettie", "juniper"], lines: [["nettie", "You eat like a bird, girl."], ["juniper", "Birds eat constantly, actually."], ["nettie", "Then eat like one.", "happy"]] },
  { need: ["nettie", "cal"], lines: [["nettie", "Fix my knee next."], ["cal", "Knees aren't my department."], ["nettie", "Anything with a hinge is your department.", "happy"]] },
  { need: ["nettie"], lines: [["nettie", "Walt would've burned these. You only slightly burned them.", "happy"], ["you", "High praise."]] },
  { need: ["juniper", "cal", "nettie"], lines: [["nettie", "To the valley.", "happy"], ["cal", "To water that smells like nothing."], ["juniper", "To nobody bleeding today."], ["you", "To green."]] },
  { need: ["juniper", "cal", "nettie"], lines: [["juniper", "What's everyone's first good memory?", "think"], ["cal", "My brother letting me hold the radio."], ["nettie", "Strawberries. Warm from the sun. Walt's not even in it. Don't tell him.", "happy"]] }
];

var DREAM_Q = { who: "juniper", q: "What do you want this place to be?", choices: [
  { t: "Somewhere safe.", flag: "safe", reply: [["juniper", "Safe. I can help with safe.", "happy"]] },
  { t: "Somewhere loud and full.", flag: "loud", reply: [["juniper", "Loud. Kids yelling, pots clanging. I'd like that.", "happy"]] },
  { t: "Somewhere green.", flag: "green", reply: [["juniper", "Green. Then we'd better keep digging.", "happy"]] }
] };

var FORECAST = {
  clear: ["Clear skies. A good day to dig.", "Sunny, with a chance of worms. We can hope."],
  overcast: ["Grey but dry. Cool enough to work."],
  dust: ["Dust rolling in from the east. Fence your rows."],
  acid: ["Sour clouds moving in. The rain may sting."],
  rain: ["Clean rain on the way. Let it water for you."]
};
