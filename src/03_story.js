/* story: everything people say. {name} is the player, {dog} the dog. */
function S(t, e) { return { t: t, e: e || 'neutral' }; }
function N(t) { return { who: '', t: t }; }
function Y(t) { return { who: 'you', t: t }; }
function C(list) { return { choices: list }; }

var INTRO = [
  N("For months the radio said it under the static. \"This is Greenhollow. There's green here. Come home.\""),
  N("You walked nine days to find it."),
  N("Greenhollow is grey.| The pond is sick.| The radio tower leans, silent."),
  N("On the step of the only standing shack sits a tin of seeds. The label says FOR WHOEVER COMES."),
  Y("Alright.|| If there's no green here yet, I'll make some.")
];

var DOG_SCENE = [
  N("A thin dog has been watching you work. It sits down just close enough to be counted."),
  Y("You hungry? You can stay. I'll call you {dog}."),
  N("{dog} thumps its tail once,| like it had already decided.")
];

var TALK = {
  juniper: {
    arrive: [
      N("A woman with a canvas pack comes up the road and stops at the end of your drive. She looks around for a long time."),
      S("So the voice on the radio is a real person. I half figured it was a loop nobody turned off."),
      S("I'm Juniper. I'm a medic. Or I was, back when there was a clinic to be a medic in."),
      S("When the radio said green, I was picturing...|| more of it.", "think"),
      C([
        { t: "We're working on it.", pts: 20, flag: ["j_hope", "work"], then: [S("Working on it. Alright. That's more than most places manage.", "happy")] },
        { t: "Honestly? It's mostly dirt.", pts: 15, flag: ["j_hope", "honest"], then: [S("Ha. Honest. I can work with honest.", "happy")] },
        { t: "Stay and help me make it true.", pts: 35, flag: ["j_hope", "together"], then: [S("...|Okay.|| [blush]Nobody's asked me to help make anything in a long while.", "think")] }
      ]),
      S("There's an old clinic on Harlow Street, past the lane. Sign's still up. I think I'll take it."),
      S("If you bleed on something, come find me there. Tell me first.")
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
    gift: { loved: "Oh.| Where did you even find this?|| [blush]...Thank you.", liked: "That's kind. I'll put it somewhere the dust can't get it.", neutral: "Sure. Everything gets used eventually.", hated: "Is this a hint that I should fix something? I only fix people." },
    quest: {
      item: "medkit", project: "clinic",
      ask: [S("Can I ask you for something?", "think"), S("The pharmacy on the north road had a field kit in the back. Steel case, green stripe."), S("I can't run a clinic out of my coat pockets. Try the second floor, if there's still a floor.")],
      done: [S("You actually found it. Look at that. Scissors. Real scissors.", "happy"), S("Put up four walls at the workbench and I'll keep everybody upright.")],
      built: [S("A real table. A real shelf. Sit. No, nothing's wrong. I just wanted to see somebody sit in it.", "blush")]
    },
    hearts: {
      2: [N("Juniper is writing in a small book with a cracked cover. She doesn't close it when you sit."),
        S("Don't look so worried. It's a ledger. Names from the clinic."),
        S("I write them down|| so somebody remembers they were here.", "sad"),
        C([
          { t: "Tell me about one of them.", pts: 30, flag: ["ledger", "asked"], then: [S("Mr. Abernathy. Brought me one radish a week like it was gold. It was, honestly.", "happy"), S("He'd like that you're growing things.")] },
          { t: "That sounds heavy to carry.", pts: 15, then: [S("It is. It's supposed to be. But thank you for noticing.")] },
          { t: "Add the living ones too.", pts: 40, flag: ["ledger", "living"], then: [S("...|A second page.", "surprised"), S("Huh.|| [blush]I hadn't thought of that.", "think")] }
        ])],
      4: [N("You find Juniper by the fire long after everyone else has gone in."),
        S("I locked the clinic when I left. Did I ever tell you that?"),
        S("There was nothing left in it.|| And I still turned the key.", "sad"),
        C([
          { t: "So someone could come back to it.", pts: 35, then: [S("So someone could. Maybe me, with you, some day, with an actual plan.", "happy")] },
          { t: "Because it was still yours.", pts: 30, then: [S("Yeah. I think I wasn't done with it yet.")] },
          { t: "Because you're careful. That's good.", pts: 25, then: [S("Careful. I'll take careful. It beats what I was calling it.", "happy")] }
        ]),
        S("Go to bed. I'll put the fire out.")],
      6: [S(function (G) { return G.flags.ledger === "living" ? "I did what you said. I started the second page. Living people." : "I started a second page in the ledger. Only living people go on it."; }),
        S("Guess who's at the *top*.| Go on.", "happy"),
        C([
          { t: "{dog}?", pts: 15, then: [S("The dog is second. Try again.", "happy")] },
          { t: "Me?", pts: 40, then: [S("Don't look so pleased.|| [blush]...Look a little pleased.", "happy")] },
          { t: "You, I hope.", pts: 40, then: [S("...That's a new one. I'll have to write myself in.", "surprised")] }
        ]),
        S(function (G) { return G.flags.j_hope === "together" ? "You asked me to help make it true. I think I've started believing it." : "I think I've started believing this place might actually work."; }, "happy")]
    },
    court: { yes: [S("Is this... Nobody's given me flowers since the city.", "surprised"), S("Yes. Obviously yes. Don't let it go to your head.", "blush")], notYet: [S("That's sweet. Let's get to know each other first.", "happy")], taken: [S("I think your heart's already somewhere else. That's alright.", "sad")] },
    promise: [S("I'm not good at asking for things. So I'm just going to tell you.", "think"), S("I want to stay.| Not in the valley.|| Here. With you.", "blush"),
      C([{ t: "Then stay.", pts: 60, partner: true, then: [S("Good. That's settled. I get the side of the cabin with the window.", "happy")] }, { t: "There's nothing I want more.", pts: 60, partner: true, then: [S("[sad]Oh, don't make me cry,| [happy]I'm dehydrated enough.")] }, { t: "I need a little more time.", pts: 0, later: true, then: [S("Then take it. I'm not going anywhere.")] }])]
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
      S("There's a repair shop on Harlow Street with a radio aerial on the roof. I'll set up there. Good signal. In case.")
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
    gift: { loved: "...|You went looking for this.| For me.|| [blush]Okay. Okay. Thank you.", liked: "Useful. Thank you.", neutral: "I'll find a place for it.", hated: "I'm not sure what I'm meant to do with this. I'll hold it for a while." },
    quest: {
      item: "binder", project: "shop",
      ask: [S("Your pump's good. Your arms will give out before it does."), S("The depot had the old waterworks binders. Pump schematics."), S("Bring me one and I'll build sprinklers. Lower floor, probably, under the fallen shelves.")],
      done: [S("This is it. The whole eastern grid. And notes. Somebody's notes.", "surprised"), S("Give me a roof and a bench and your crops will water themselves.", "happy")],
      built: [S("Sprinklers are at the workbench. Go on. Stand in one. For science.", "happy")]
    },
    hearts: {
      2: [N("Cal sits under the radio tower, turning a small dial a hair at a time."),
        S("Ninety-one point six. My brother said if he made it south, he'd broadcast there."),
        S("Three years.|| Static every night.", "sad"),
        C([
          { t: "We'll listen together.", pts: 40, flag: ["mateo", "together"], then: [S("...Okay. Pull up a crate. The trick is to not expect anything.", "happy")] },
          { t: "What was he like?", pts: 30, flag: ["mateo", "asked"], then: [S("Loud. Late. Sang the wrong words with total confidence.", "happy")] },
          { t: "What if he doesn't?", pts: 10, then: [S("Then I'll have listened. That's something a brother can do.")] }
        ])],
      4: [S("I've got one spoonful of coffee left. I was saving it for a good day."),
        S("I think the good day was last week|| and I missed it.", "sad"),
        C([
          { t: "Make it today.", pts: 40, then: [S("Today. Alright. Two cups, half a spoon each. Terrible. Perfect.", "happy")] },
          { t: "Save it. There'll be better ones.", pts: 30, then: [S("Better ones. You say that like you know. You might, actually.", "think")] },
          { t: "Give it to Nettie.", pts: 20, then: [S("Nettie would drink it and tell me it's weak. She'd be right.", "happy")] }
        ])],
      6: [N("A crackle on 91.6. Someone laughing, far off. Then only static."),
        S("Did you *hear* that?| Tell me you heard that.", "surprised"),
        C([
          { t: "I heard it.", pts: 35, then: [S("Good. Then I'm not losing it. Or we both are.", "happy")] },
          { t: "It sounded like someone happy.", pts: 40, then: [S("He laughed like that.| [happy]Stupidly.|| [sad]Like that.")] }
        ]),
        S(function (G) { return G.flags.mateo === "together" ? "You listened with me every time. You didn't have to." : "I'm going to keep listening. It'd be nice to have company."; }, "blush")]
    },
    court: { yes: [S("Oh. Flowers. For... me.", "surprised"), S("Yes. I'm going to need a vase. I'm going to build a vase.", "blush")], notYet: [S("I'm flattered. Slow down, though. I like to measure twice.", "think")], taken: [S("I think that's meant for someone else. It's okay.", "sad")] },
    promise: [S("I ran the numbers. I'm better here than anywhere else. By a wide margin."), S("||The margin is you.", "blush"),
      C([{ t: "Stay with me.", pts: 60, partner: true, then: [S("Good. Great. I'll move my tools. Not all of them. Most of them.", "happy")] }, { t: "Show me the math later.", pts: 60, partner: true, then: [S("It's mostly hearts. I didn't expect that either.", "blush")] }, { t: "I need a little more time.", pts: 0, later: true, then: [S("Take it. I'm very patient. I fix water.")] }])]
  },

  nettie: {
    arrive: [
      N("An old woman pulling a handcart full of clinking jars stops at the end of your drive and sniffs the air."),
      S("I smelled that fire from two miles off. Somebody's cooking potatoes. Somebody is under-salting them."),
      S("Nettie Harlan. I kept seeds in pickle jars through fourteen bad years. I figured they'd like to see dirt again."),
      C([
        { t: "We could really use you.", pts: 30, then: [S("Everybody could. Few say it. Good manners.", "happy")] },
        { t: "Are those seeds still good?", pts: 20, then: [S("Are you?", "think"), S("They are. So am I. Mostly.", "happy")] },
        { t: "Pull up a log.", pts: 35, then: [S("Now there's a proper welcome.", "happy")] }
      ]),
      S("I'll take the blue house on Harlow Street. The one that gets the morning light. Don't argue, I'm old."),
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
    g2: "[happy]Walt, you should see this.|| [sad]...Sorry, kiddo. I talk to him sometimes.",
    courting: [], partner: [],
    gift: { loved: "Oh, aren't you sweet. Look at that color.", liked: "That'll do nicely. Sit, tell me your troubles.", neutral: "Hm. Into the cart it goes.", hated: "What am I, a magpie?" },
    quest: {
      item: "seedjar", project: "shed",
      ask: [S("I had a jar of pear seeds. Walt's. I lost it at the depot when the roof came down.", "sad"), S("I'm not asking you to risk your neck. I'm asking you to keep a good eye out.")],
      done: [S("...|That's his handwriting on the lid.|| Oh, kiddo.", "sad"), S("Put up a little shed and I'll keep this place in seeds till I'm dust.", "happy")],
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
          { t: "Tell me about him.", pts: 40, then: [S("He was wrong about most things|| and right about me.", "blush")] },
          { t: "I couldn't take that.", pts: 20, then: [S("You can and you will. It's a hat, not a kidney.", "happy")] }
        ]),
        S("There. Now you look like you belong to a garden.", "happy"), { hat: true }],
      6: [S("We're planting the pear today. Dig there. Not there. There.", "happy"),
        S("When it fruits, you tell it about me.|| [sad]And about him."),
        C([
          { t: "You'll tell it yourself.", pts: 40, then: [S("Stubborn. Good. I'll try.", "blush")] },
          { t: "I promise.", pts: 40, then: [S("I know you will.", "happy")] }
        ]), { pear: true }]
    },
    court: { yes: [], notYet: [S("Kiddo, I'm seventy one. Give those to somebody with working knees.", "happy")], taken: [] },
    promise: null
  }
};

TALK.theo = {
  arrive: [
    N("A bearded man in a faded ranger's coat is sitting on the dock with a fishing line in the water. He doesn't turn around."),
    S("You're the radio. I'd know that voice anywhere. You read the weather like it's bad news you're sorry about."),
    S("Theo. I kept the trails up here, back when people walked them for fun."),
    S("I've been down by this creek three years. Nobody's come this way that wasn't lost.", "think"),
    C([
      { t: "I'm not lost. I'm staying.", pts: 30, flag: ["t_first", "staying"], then: [S("...Huh. That's a new one.", "surprised")] },
      { t: "Catch anything?", pts: 20, then: [S("Not yet. Never in a hurry, though. Fish can tell.", "happy")] },
      { t: "Three years alone? Are you alright?", pts: 25, flag: ["t_first", "asked"], then: [S("Nobody's asked me that in a long time.|| [think]I'm...| getting there.", "sad")] }
    ]),
    S("The cabin up the path is mine. Come by if you like. Bring something to carve, or nothing. Both are fine.")
  ],
  t0: ["There's a heron that comes through at dawn. Or there used to be.", "Deadwood by the creek's good for building. The live stuff, leave it.", "Footbridge went out in a flood the first spring. Never had the wood to fix it.", "Creek's cleaner than it looks. Still boil it."],
  t1: ["I carve birds I haven't seen in a while. So I don't forget what they look like.", "The fish are coming back. Small ones. That means the bugs are coming back.", "You walk loud. That's not a criticism. It's nice to hear someone coming."],
  t2: ["I used to count trail markers. Now I count green things. The numbers are better.", "When you came through the woods I almost hid. Old habit. Glad I didn't.", "Sit. You don't have to talk. The creek does most of it."],
  t3: ["I stopped carving the birds I'm missing. Started carving the ones I'm seeing.", "This valley had a name for every bend in the creek. I'm teaching them to you so they don't get lost.", "I didn't think I wanted people around. Turns out I just wanted the right ones."],
  dust: ["Dust's hard on the fish. Hard on everything."], acid: ["Stay out of the creek today. It stings."], rain: ["Rain on the creek. Best sound there is."],
  g1: "I saw a kingfisher this morning. Blue as anything. I sat down in the mud and just watched it.",
  g2: "Tadpoles in the shallows. Hundreds.|| [sad]I don't know why that made me cry.| [happy]But it did.",
  courting: ["I carved you something. It's a wren. It's not very good. Keep it anyway.", "Walk the creek with me? I'll show you where the kingfisher nests."],
  partner: ["Morning. I made tea. It's pine needle. It's terrible. Drink it with me.", "I've been thinking about where to put the bird boxes. Near our window, I think."],
  gift: { loved: "Oh. ...I don't know what to say. I'm going to keep this somewhere safe.", liked: "That's thoughtful. Thank you.", neutral: "Thanks. I'll find a use for it.", hated: "Hm. I'm sure it's useful to somebody." },
  quest: {
    project: "bridge",
    ask: [S("Can I ask you something? It's a big ask.", "think"), S("The footbridge across the creek. The far bank has berry brambles, and the deep pool, where the big fish are."),
      S("I don't have the wood or the metal to fix it. If you could get the planks together at the workbench, I'll show you where everything is over there.")],
    built: [S("You fixed it. I walked across it four times this morning just because I could.", "happy"), S("The far bank's all yours. The berries fruit every couple of days. The big pool's past the rock.")]
  },
  hearts: {
    2: [N("Theo is turning a half-carved bird over in his hands. It's missing a wing."),
      S("This one's a mourning dove. I started it the week the ranger station closed."),
      S("Never finished it.| Couldn't decide if it was flying|| or falling.", "sad"),
      C([
        { t: "Maybe it's landing.", pts: 40, flag: ["dove", "landing"], then: [S("...|Landing.", "surprised"), S("||I hadn't thought of that.", "happy")] },
        { t: "You could finish it now.", pts: 30, then: [S("Maybe. I think I'm almost ready to.")] },
        { t: "Leave it. It's honest.", pts: 20, then: [S("Yeah. Maybe it is.")] }
      ])],
    4: [N("You find Theo on the dock long after dark, line in the water, not really fishing."),
      S("The crew left in a truck. There wasn't room for everyone. I said I'd stay with the station.", "sad"),
      S("I think I was waiting for them to come back.|| [sad]I think I knew they wouldn't."),
      C([
        { t: "You were looking after the place for them.", pts: 30, then: [S("Yeah. I suppose I was.")] },
        { t: "You were waiting for us. You just didn't know it.", pts: 40, then: [S("...That's a kinder way to put it than I would have.", "blush")] },
        { t: "You don't have to wait anymore.", pts: 35, then: [S("No. I don't, do I.", "happy")] }
      ])],
    6: [S(function (G) { return G.flags.dove === "landing" ? "I finished the dove. Landing, like you said. It's on my windowsill." : "I finished the dove. I gave it both wings. It's on my windowsill."; }, "happy"),
      S("Every morning I look at it and think, alright. Another day. Let's go see who's at the creek.", "happy")]
  },
  court: { yes: [S("Me? You're sure? I'm mostly beard and bad tea.", "surprised"), S("...Yes. Of course yes.", "blush")], notYet: [S("That's kind. I'm slow at this. Give me some time to know you.", "blush")], taken: [S("I think you've already got someone. That's alright. I'm happy for you.", "sad")] },
  promise: [S("I'm not good with words. Birds, yes. Words, no.", "think"), S("I want to wake up where you are.|| That's the whole thing.", "blush"),
    C([{ t: "Then come home with me.", pts: 60, partner: true, then: [S("I'll bring the wren.", "happy")] }, { t: "I want that too.", pts: 60, partner: true, then: [S("Good. That's good. I'm going to go sit by the creek and be happy for a minute.", "happy")] }, { t: "Give me a little longer.", pts: 0, later: true, then: [S("I'm good at waiting. I'll wait for this.")] }])]
};

TALK.odette = {
  arrive: [
    N("A woman in a red cap is leaning in the trading post doorway with a ledger tucked under her arm."),
    S("Well, look at that. A customer. You're the radio, aren't you? From the valley.", "surprised"),
    S("Odette Banks. Twenty years on the long-haul routes. Parked the rig here when the fuel quit, and the rig and I have been sulking ever since."),
    C([
      { t: "What do you trade?", pts: 20, then: [S("A little of everything. I write it all down. Honest ledger, honest prices.", "happy")] },
      { t: "You sound like you miss the road.", pts: 30, flag: ["o_first", "road"], then: [S("Every single day. Don't tell the rig. It already feels bad.", "think")] },
      { t: "Come up to the valley sometime.", pts: 25, then: [S("Maybe I will. Somebody has to check your radio's telling the truth.", "happy")] }
    ]),
    S("Counter's inside. Bring me things, I'll be fair. And watch out for Hollis on trade days. He's honest, but he's charming.")
  ],
  t0: ["Every trade goes in the ledger. Even the bad ones. Especially the bad ones.", "The highway used to hum. Now it just sort of sighs.", "If you see a fuel pump assembly anywhere, I will owe you forever.", "Hollis comes every fourth morning. Have your trades ready."],
  t1: ["I drove forty-one states. Counted every diner. Two hundred and twelve. I've been to all of them.", "The rig's name is Delphine. Don't ask. It's a long story and it's not that good.", "You're good at this. Bartering. Don't let it go to your head."],
  t2: ["My dad drove before me. He used to say the road is the only place that doesn't lie to you.", "I eat supper with you all and I keep waiting for somebody to ask me to leave. Nobody does.", "I wrote your name in the ledger today. Not for a trade. Just so it was there."],
  t3: ["I used to think I'd die in that cab. Now I think about planting tomatoes. Ridiculous.", "The road was where I went to be alone. I'm finding I don't want to be anymore.", "You've given me more than I've given you. My ledger says so, and my ledger doesn't lie."],
  dust: ["Dust storms on the highway used to go on for a hundred miles. This is nothing."], acid: ["Keep the rain off your skin. Trust me."], rain: ["Rain on a tin roof. I used to pull over just to listen."],
  g1: "Saw green out by the highway shoulder today. First green I've seen on that road in years.",
  g2: "I put a flower in a jar on the counter. Hollis asked if I'm going soft. I said I'm going green.",
  courting: ["I bought you something with my own ledger points. Don't get used to it.", "Ride with me. Not now. When the rig's running. Anywhere you like."],
  partner: ["Morning, partner. And I mean the good kind.", "I balanced the ledger this morning. Everything adds up. Including us."],
  gift: { loved: "Oh, now that's a real trade. I'm not even going to write this one down. It's just mine.", liked: "That's good. That's really good.", neutral: "Noted. Thanks.", hated: "What am I supposed to do with that? Eat it? Plant it?" },
  quest: {
    item: "fuelpump", project: "rig",
    ask: [S("I'm going to ask you for something, and you're allowed to say no.", "think"), S("Delphine's fuel pump is cracked. There's a waterworks depot in the Old District. Their trucks had the same pump."),
      S("Down on the second floor, if there's still a second floor. Bring it back and I'll get her running. She can make supply runs again.")],
    done: [S("That's it. That's the one. Look at it. Look how ugly it is.", "happy"), S("Bring some scrap and a couple of parts to the workbench and we'll put Delphine back together.")],
    built: [S("She runs. She actually runs.", "happy"), S("I'll do a supply run every few days. Bring back whatever I can find. First thing I find goes to you.", "blush")]
  },
  hearts: {
    2: [N("Odette is sitting in the cab of the rig with the door open, the ledger on her knees."),
      S("This book has every trade I've made since the fuel ran out. Four years of them.", "think"),
      S("Sometimes I read it at night.|| It's the only proof I've had that I talked to people.", "sad"),
      C([
        { t: "Read me one.", pts: 35, then: [S("Day forty. Two cans of beans for a pair of boots. The boots didn't fit. Kept them anyway.", "happy")] },
        { t: "You've got more proof now.", pts: 40, then: [S("...Yeah. I suppose I do.", "blush")] },
        { t: "That sounds lonely.", pts: 20, then: [S("It was. It's less now.")] }
      ])],
    4: [N("Odette finds you at the trading post at dusk and hands you a cold drink without saying anything."),
      S("My dad's last run was out this way.|| He never came back from it.", "sad"),
      S("I think I parked the rig here because this is as far as I could follow him."),
      C([
        { t: "Maybe he'd be glad you stopped here.", pts: 35, then: [S("Maybe. He did like people who kept their word.")] },
        { t: "You don't have to follow anyone anymore.", pts: 40, then: [S("No. I get to pick where I go now. That's a strange feeling.", "happy")] },
        { t: "I'm sorry, Odette.", pts: 25, then: [S("Thanks. Me too.")] }
      ])],
    6: [S("I started a new ledger. Not for trades.", "happy"), S("Every good thing that happens in the valley. Somebody's got to write it down.", "happy")]
  },
  court: { yes: [S("Well. I didn't see that coming, and I see everything coming.", "surprised"), S("Yes. Write it down.", "blush")], notYet: [S("Let's not rush it. A good deal takes time.", "happy")], taken: [S("You've already made your deal, I think. I respect that.", "sad")] },
  promise: [S("I'm going to be direct, because I've only got the one way of doing things.", "think"), S("I want to stop driving. For good.|| I want to stay with you.", "blush"),
    C([{ t: "Then stay.", pts: 60, partner: true, then: [S("Deal. Shake on it. No, actually, come here.", "happy")] }, { t: "Nothing would make me happier.", pts: 60, partner: true, then: [S("I'm writing that down. In ink.", "happy")] }, { t: "Give me some time.", pts: 0, later: true, then: [S("I'll keep the engine warm.")] }])]
};

TALK.ines = {
  arrive: [
    N("A woman with a guitar case on her back and a scarf the color of rust is walking up from the south road, humming."),
    S("I've been listening to your broadcast for a month. You hum when you read the weather. Did you know that?", "happy"),
    S("Ines Duarte. I taught music at the school in Harlow, before. Then I played for anyone who would listen on the long walk out."),
    C([
      { t: "Play something for us sometime?", pts: 30, flag: ["i_first", "play"], then: [S("If there's a room for it, I'll play for anyone who'll listen.", "happy")] },
      { t: "I don't hum.", pts: 20, then: [S("You do. It's nice. Don't stop.", "happy")] },
      { t: "Welcome home, Ines.", pts: 35, then: [S("...|Home.|| [blush]Yeah. I think it might be.", "think")] }
    ]),
    S("I'll take the meeting hall on Harlow Street. There's a piano in there with three keys that stick. We'll get along.")
  ],
  t0: ["The hall's acoustics are wonderful. Also it leaks.", "I write a little every day. Not songs yet. Pieces of songs.", "Nettie hums the same four notes all day. I'm going to make them into something.", "Sing something. Anything. No? Next time."],
  t1: ["I lost my voice for a year after the school closed. Couldn't make a sound. Then one day I could.", "Cal can't keep a beat. He doesn't know. Nobody's telling him.", "Every town I walked through had a song about it. This valley needs one."],
  t2: ["I lost my songbook on the way here. Twenty years of songs. I keep remembering them in pieces.", "The kids I taught used to sing in rounds. I can still hear them, sometimes.", "When I play the piano in the hall, everyone on the street stops. I can see them through the window."],
  t3: ["I wrote a song about this place. It's not done. It won't be done until the valley is.", "I used to sing to remember. Now I sing because something good happened.", "You gave this town back its music. Not me. You. I'm just playing it."],
  dust: ["Dust is murder on a guitar. And a throat."], acid: ["Not singing outside today. The air tastes like pennies."], rain: ["Listen. The rain is keeping time."],
  g1: "Someone was whistling in the square this morning. I don't know who. It wasn't me. That's the point.",
  g2: "I finished the first verse of the valley song today. It's about mustard flowers. Don't laugh.",
  courting: [], partner: [],
  gift: { loved: "Oh! Oh, this is going in a song. You'll see.", liked: "That's lovely. Thank you.", neutral: "Thanks. I'll find a use for it.", hated: "Hm. I don't think that's for me, but thank you." },
  quest: {
    item: "songbook", project: "hall",
    ask: [S("I have to ask you a favor. It's a strange one.", "think"), S("On the walk here I hid from a dust storm in the old pharmacy. I left my songbook in there. Red cover, water stains."),
      S("It's probably still on the second floor. Twenty years of songs. If you find it, I'll fix up the hall with you and we'll have a real concert.")],
    done: [S("My songbook.|| My *songbook!*", "surprised"), S("It's all here. Even the bad ones. Thank you. Let's fix up the hall at the workbench.", "happy")],
    built: [S("A hall with a roof that doesn't leak, a stage, and a piano with only one sticky key.", "happy"), S("Every night's a concert now, if anyone wants one. And somebody always does.", "happy")]
  },
  hearts: {
    2: [N("Ines is sitting at the piano in the hall, playing the same five notes over and over."),
      S("It's the start of a song my students wrote.| They never finished it.|| The school closed first.", "sad"),
      S("I keep trying to finish it for them and it keeps coming out wrong."),
      C([
        { t: "Maybe it's not yours to finish.", pts: 30, then: [S("Maybe. Maybe it's just mine to keep playing.")] },
        { t: "Finish it with us. The whole valley.", pts: 40, flag: ["song", "valley"], then: [S("...|Oh.|| [happy]That's the answer. That was the answer the whole time.", "surprised")] },
        { t: "Play me what you've got.", pts: 25, then: [S("Alright. It's short. Don't clap at the wrong part.", "happy")] }
      ])],
    4: [N("Ines finds you on Harlow Street at dusk, with her guitar on her back."),
      S("Can I tell you something? I almost didn't come. When I heard your radio, I mean.", "think"),
      S("I'd been walking so long I forgot how to stop.|| [sad]Stopping felt like giving up."),
      C([
        { t: "Stopping can be the brave part.", pts: 40, then: [S("Yeah. It is, isn't it. Thank you for that.", "happy")] },
        { t: "I'm glad you stopped here.", pts: 35, then: [S("Me too. More than I know how to say. So I'll write it.", "blush")] },
        { t: "You can always walk again. You just don't have to.", pts: 30, then: [S("That's the thing, isn't it. It's a choice now.")] }
      ])],
    6: [S(function (G) { return G.flags.song === "valley" ? "I finished the students' song. Everyone in the valley wrote a line. Nettie's is filthy. I kept it." : "I finished my students' song. I think they'd like it."; }, "happy"),
      S("You're in it, by the way. Second verse. Don't let it go to your head.", "happy")]
  },
  court: { yes: [], notYet: [S("Flowers! Thank you. I'm not looking for that kind of love story, but I'll put these on the piano.", "happy")], taken: [] },
  promise: null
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
  { need: ["theo"], lines: [["theo", "I don't usually eat with people. This is nice.", "blush"], ["you", "You can come every night."], ["theo", "...I might.", "happy"]] },
  { need: ["odette"], lines: [["odette", "Two hundred and twelve diners and this is the best meal I've had. Don't tell the diners.", "happy"]] },
  { need: ["ines"], lines: [["ines", "Somebody hum something. No? I'll do it.", "happy"], ["you", "You always do it."], ["ines", "And I always will.", "happy"]] },
  { need: ["theo", "nettie"], lines: [["nettie", "Theo, you've got bark in your beard."], ["theo", "It's been there since spring.", "think"], ["nettie", "Leave it, then. It suits you.", "happy"]] },
  { need: ["odette", "cal"], lines: [["odette", "Cal, I need a fuel line looked at."], ["cal", "I fix water."], ["odette", "Fuel is just angry water."], ["cal", "...I'll look at it.", "think"]] },
  { need: ["ines", "juniper"], lines: [["ines", "Juniper, you have a lovely voice. I've heard you singing in the clinic."], ["juniper", "I do not sing in the clinic.", "blush"], ["ines", "Every morning. Twice on Tuesdays.", "happy"]] },
  { need: ["theo", "odette"], lines: [["odette", "Theo, how many fish today?"], ["theo", "Three."], ["odette", "I'll put it in the ledger.", "happy"], ["theo", "...Why?", "think"], ["odette", "Because it happened.", "happy"]] },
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
