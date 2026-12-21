/* story: everything people say. {name} is the player, {dog} the dog. */
function S(t, e) { return { t: t, e: e || 'neutral' }; }
function N(t) { return { who: '', t: t }; }
function Y(t) { return { who: 'you', t: t }; }
function C(list) { return { choices: list }; }

var INTRO = [
  N("For months the radio said it under the static. \"This is Greenhollow. There's green here. Come home.\""),
  N("You walked nine days to find it."),
  N("Greenhollow is grey.| The pond is sick, and the radio tower leans over it, silent."),
  N("On the step of the only standing shack sits a tin of seeds. The label says FOR WHOEVER COMES."),
  Y("Alright.|| If there's no green here yet, I'll make some.")
];

var DOG_SCENE = [
  N("A thin dog has been watching you work. It sits down just close enough to be counted."),
  Y("You hungry? You can stay, if you like. I'll call you {dog}."),
  N("{dog} thumps its tail once,| like it had already decided.")
];

var TALK = {
  juniper: {
    arrive: [
      N("A woman with a canvas pack comes up the road and stops at the end of your drive. She looks around for a long time."),
      S("So the voice on the radio is a real person. I half figured it was a loop nobody had turned off."),
      S("I'm Juniper. I'm a medic, or I was, back when there was a clinic to be a medic in."),
      S("When the radio said green, I was picturing...|| a little more of it.", "think"),
      C([
        { t: "We're working on it.", pts: 20, flag: ["j_hope", "work"], then: [S("Working on it, huh? Alright. That's more than most places can say.", "happy")] },
        { t: "Honestly? It's mostly dirt.", pts: 15, flag: ["j_hope", "honest"], then: [S("Ha! Honest, at least. I can work with honest.", "happy")] },
        { t: "Stay and help me make it true.", pts: 35, flag: ["j_hope", "together"], then: [S("Okay.|| [blush]Nobody's asked me to help make anything in a long time.", "think")] }
      ]),
      S("There's an old clinic on Harlow Street, just past the lane. The sign's still up, so I think I'll take it."),
      S("If you ever bleed on something, come find me there. Ideally before you bleed on it.")
    ],
    t0: ["Eat something before you swing that hoe around. Doctor's orders.", "I boiled the pond water twice, and it still smells like a wet nickel.", "I keep a list of everything we have. It's a very short list, so it doesn't take long.", "Wash your hands before you eat. With what, I don't know, but think of something."],
    t1: ["You've got dirt on your face. No, leave it, it suits you.", "We had one plant on the windowsill at the clinic. It was plastic, and we watered it anyway.", "I found a button on the road today. Just a plain old button, but I'm keeping it."],
    t2: ["I slept straight through the night for the first time in I don't know how long. Don't make it a thing.", "If you go into the ruins, make sure you come back out. That's not advice, it's a request.", "I love how it sounds here in the morning. Nothing at all, and then one bird."],
    t3: ["I used to count the people I couldn't help. Lately I've started a new count, of the ones I could.", "Sit with me a minute. The weeds will still be there, they're very committed.", "You make this place feel like it's allowed to get better."],
    dust: ["Keep a cloth over your mouth out there. I mean it.", "This dust gets into everything. Your ears, your boots, your mood."],
    acid: ["Try to stay off the bare ground today. Well, as much as a person can."],
    rain: ["Clean rain! Stop for a second and just listen to it."],
    g1: "Did you see? There was something with wings down by the water this morning.",
    g2: "I keep catching myself humming while I work. It's very unprofessional.",
    courting: ["Hi. I was just thinking about you, in a completely medical way.| No, that came out worse.", "Walk with me later? I'll pretend I'm checking your posture."],
    partner: ["Morning, you. The coffee's imaginary, but I made it with love.", "Come here a second. No, nothing's wrong, I checked. I just wanted you here."],
    gift: { loved: "Oh.| Where did you even find this?|| [blush]Thank you. Really.", liked: "That's kind of you. I'll keep it somewhere the dust can't get at it.", neutral: "Sure, thanks. Everything gets used eventually.", hated: "Is this a hint that something needs fixing? Because I only fix people." },
    quest: {
      item: "medkit", project: "clinic",
      ask: [S("Can I ask you for something?", "think"), S("The pharmacy on the north road kept a field kit in the back. Steel case, with a green stripe down the side."), S("I can't run a clinic out of my coat pockets. Try the second floor, if there's still a second floor.")],
      done: [S("You actually found it. Look at that, real scissors!", "happy"), S("Put up four walls at the workbench and I'll keep everybody upright.")],
      built: [S("A real table and a real shelf. Sit down for a second. No, nothing's wrong, I just wanted to see somebody sit in it.", "blush")]
    },
    hearts: {
      2: [N("Juniper is writing in a small book with a cracked cover. She doesn't close it when you sit."),
        S("Don't look so worried. It's a ledger of names from the clinic."),
        S("I write them down|| so somebody remembers they were here.", "sad"),
        C([
          { t: "Tell me about one of them.", pts: 30, flag: ["ledger", "asked"], then: [S("Mr. Abernathy brought me one radish every week, like it was gold. Honestly, it was.", "happy"), S("He'd have loved that you're growing things.")] },
          { t: "That sounds heavy to carry.", pts: 15, then: [S("It is, and it's supposed to be. But thank you for noticing.")] },
          { t: "Add the living ones too.", pts: 40, flag: ["ledger", "living"], then: [S("A second page?", "surprised"), S("Huh.| [blush]I never thought of that.", "think")] }
        ])],
      4: [N("You find Juniper by the fire long after everyone else has gone in."),
        S("Did I ever tell you I locked the clinic when I left?"),
        S("There was nothing left inside it.|| And I still turned the key.", "sad"),
        C([
          { t: "So someone could come back to it.", pts: 35, then: [S("So someone could. Maybe me, some day, with you and an actual plan.", "happy")] },
          { t: "Because it was still yours.", pts: 30, then: [S("Yeah. I don't think I was done with it yet.")] },
          { t: "Because you're careful. That's good.", pts: 25, then: [S("Careful, huh? I'll take that. It's nicer than what I was calling it.", "happy")] }
        ]),
        S("Go on to bed. I'll put the fire out.")],
      6: [S(function (G) { return G.flags.ledger === "living" ? "I did what you said and started the second page. Only living people go on it." : "I started a second page in the ledger. Only living people go on it."; }),
        S("Guess who's at the *top*. Go on, guess.", "happy"),
        C([
          { t: "{dog}?", pts: 15, then: [S("The dog is second. Try again.", "happy")] },
          { t: "Me?", pts: 40, then: [S("Don't look so pleased with yourself.|| [blush]Okay, look a little pleased.", "happy")] },
          { t: "You, I hope.", pts: 40, then: [S("Oh, that's a new one. I'll have to write myself in.", "surprised")] }
        ]),
        S(function (G) { return G.flags.j_hope === "together" ? "You asked me to help make it true. I think I've finally started believing it." : "I think I've started believing this place might actually work."; }, "happy")]
    },
    court: { yes: [S("Is this... Nobody's given me flowers since the city.", "surprised"), S("Yes. Obviously yes. Don't let it go to your head.", "blush")], notYet: [S("That's sweet of you. Let's get to know each other a little better first.", "happy")], taken: [S("I think your heart's already somewhere else. That's alright.", "sad")] },
    promise: [S("I'm not good at asking for things, so I'm just going to tell you.", "think"), S("I want to stay.| Not just in the valley.|| Here, with you.", "blush"),
      C([{ t: "Then stay.", pts: 60, partner: true, then: [S("Good, that's settled. I get the side of the cabin with the window.", "happy")] }, { t: "There's nothing I want more.", pts: 60, partner: true, then: [S("[sad]Oh, don't make me cry,| [happy]I'm dehydrated enough as it is.")] }, { t: "I need a little more time.", pts: 0, later: true, then: [S("Then take it. I'm not going anywhere.")] }])]
  },

  cal: {
    arrive: [
      N("A man with a tool roll over his shoulder stands by the pump, listening to it the way a doctor listens to a chest."),
      S("I heard that pump cycle from the ridge. Nobody's gotten one of those to cycle in four years.", "surprised"),
      S("I'm Cal Ortiz. I fix water. I used to keep a whole city's water running."),
      S("Your intake's upside down, by the way."),
      C([
        { t: "Then help me fix it.", pts: 35, flag: ["c_first", "help"], then: [S("Yeah.| Alright, yeah. I can do that.", "happy")] },
        { t: "It works, though.", pts: 10, then: [S("It works today. Ask me again next week.")] },
        { t: "Are you always this charming?", pts: 20, then: [S("No, usually I'm worse.", "happy")] }
      ]),
      S("There's a repair shop on Harlow Street with an aerial on the roof. I'll set up there, since the signal's good. Just in case.")
    ],
    t0: ["The pond's reading better. By reading, I mean smelling.", "Don't throw that out, it's a perfectly good half of a thing.", "I fixed your bucket. It wasn't broken, but it's better now.", "If anything starts ticking, come get me. If it stops ticking, definitely come get me."],
    t1: ["I still turn the radio dial every night. It's a habit by now.", "Water always finds the low spot, and so do people, mostly. This is a good low spot.", "Machines are easy. If you stay quiet long enough, they'll tell you what's wrong."],
    t2: ["You work harder than the pump does, and the pump never takes a break.", "I drew you a better irrigation plan on the side of your barrel. You're welcome.", "It's quiet here, the good kind of quiet. I'd forgotten there was a good kind."],
    t3: ["Mateo would've liked you. He'd have teased me about it, too.", "I noticed today that I've stopped counting the exits everywhere I go."],
    dust: ["Cover the intake, cover the seedlings, cover everything. Cover me, while you're at it."],
    acid: ["That isn't rain. That's the sky filing a complaint."],
    rain: ["Free water, falling right out of the sky. Nobody touch it, I just want to look at it."],
    g1: "There's moss growing on my toolbox. I've decided to let it stay.",
    g2: "There are frogs at the pond. I checked twice, and no, I'm not tired.",
    courting: ["Hey. I saved you the good wrench. Ask anyone, that's a big deal.", "I had a thought about you this morning, then several more. It got very inefficient."],
    partner: ["Morning, love. I fixed the squeak in the door while you were asleep.", "I checked the pipes twice so I'd have an excuse to stay in bed longer. It's called efficiency."],
    gift: { loved: "You went looking for this.| For me?|| [blush]Okay. Thank you. Really.", liked: "That's useful. Thanks.", neutral: "I'll find a place for it.", hated: "I'm honestly not sure what I'm supposed to do with this, but I'll hang on to it." },
    quest: {
      item: "binder", project: "shop",
      ask: [S("Your pump's solid, but your arms are going to give out long before it does."), S("The waterworks depot kept binders full of pump schematics."), S("Bring me one and I'll build you sprinklers. Try the lower floor, under the fallen shelves.")],
      done: [S("This is it, the whole eastern grid. And somebody's handwritten notes, too.", "surprised"), S("Give me a roof and a bench, and your crops will water themselves.", "happy")],
      built: [S("The sprinklers are ready at the workbench. Go stand in one. For science.", "happy")]
    },
    hearts: {
      2: [N("Cal sits under the radio tower, turning a small dial a hair at a time."),
        S("Ninety-one point six. My brother said if he made it south, that's where he'd broadcast."),
        S("Three years of listening.|| Static, every night.", "sad"),
        C([
          { t: "We'll listen together.", pts: 40, flag: ["mateo", "together"], then: [S("Okay. Pull up a crate. The trick is not to expect anything.", "happy")] },
          { t: "What was he like?", pts: 30, flag: ["mateo", "asked"], then: [S("He was loud, he was always late, and he sang the wrong words with total confidence.", "happy")] },
          { t: "What if he doesn't?", pts: 10, then: [S("Then I'll have listened. That's something a brother can still do.")] }
        ])],
      4: [S("I've got one spoonful of coffee left. I've been saving it for a good day."),
        S("I think the good day was last week,|| and I missed it.", "sad"),
        C([
          { t: "Make it today.", pts: 40, then: [S("Today, then. Two cups, half a spoon each. It'll be terrible, and it'll be perfect.", "happy")] },
          { t: "Save it. There'll be better ones.", pts: 30, then: [S("Better ones, huh? You say that like you know. Maybe you do.", "think")] },
          { t: "Give it to Nettie.", pts: 20, then: [S("Nettie would drink it and tell me it's weak. She'd be right, too.", "happy")] }
        ])],
      6: [N("A crackle on 91.6. Someone laughing, far off. Then only static."),
        S("Did you *hear* that? Tell me you heard that.", "surprised"),
        C([
          { t: "I heard it.", pts: 35, then: [S("Good. Then I'm not losing it. Or we both are.", "happy")] },
          { t: "It sounded like someone happy.", pts: 40, then: [S("He used to laugh just like that.| [happy]Loud and a little stupid.|| [sad]Just like that.")] }
        ]),
        S(function (G) { return G.flags.mateo === "together" ? "You listened with me every single time. You didn't have to do that." : "I'm going to keep listening. It'd be nice to have some company."; }, "blush")]
    },
    court: { yes: [S("Oh. Flowers, for me?", "surprised"), S("Yes. I'm going to need a vase now. I'll build one.", "blush")], notYet: [S("I'm flattered, but let's slow down a little. I like to measure twice.", "think")], taken: [S("I think that's meant for someone else. It's okay.", "sad")] },
    promise: [S("I ran the numbers. I'm better off here than anywhere else, by a wide margin."), S("||The margin is you.", "blush"),
      C([{ t: "Stay with me.", pts: 60, partner: true, then: [S("Good. Great. I'll move my tools over. Most of them, anyway.", "happy")] }, { t: "Show me the math later.", pts: 60, partner: true, then: [S("It's mostly hearts. I didn't expect that either.", "blush")] }, { t: "I need a little more time.", pts: 0, later: true, then: [S("Take your time. I'm very patient. I fix water.")] }])]
  },

  nettie: {
    arrive: [
      N("An old woman pulling a handcart full of clinking jars stops at the end of your drive and sniffs the air."),
      S("I smelled that fire from two miles off. Somebody's cooking potatoes, and somebody's under-salting them."),
      S("Nettie Harlan. I kept seeds in pickle jars through fourteen bad years, and I figured they'd like to see some dirt again."),
      C([
        { t: "We could really use you.", pts: 30, then: [S("Everybody could use somebody, but not many people say so. Good manners.", "happy")] },
        { t: "Are those seeds still good?", pts: 20, then: [S("Are you?", "think"), S("They are, and so am I. Mostly.", "happy")] },
        { t: "Pull up a log.", pts: 35, then: [S("Now there's a proper welcome.", "happy")] }
      ]),
      S("I'll take the blue house on Harlow Street, the one that gets the morning light. Don't argue with me, I'm old."),
      N("Nettie presses a few paper twists into your hand. Moonpetal, beans and seed potatoes."),
      { give: [["s_moon", 3], ["s_bean", 4], ["s_potato", 4]] }
    ],
    t0: ["Mustard's your workhorse, kiddo, and scrubflower's your mule.", "Never eat anything that's been cleaning the ground. Compost it instead.", "Put a fence on the windward side and the dust will blow right over your rows.", "Moonpetals like clean soil. So do I, come to think of it."],
    t1: ["Walt used to sing to the tomatoes, and badly. They grew anyway.", "Dirt isn't dead, it's just sleeping and sick. You treat sick things gently."],
    t2: ["You remind me of myself, back before the knees went.", "Three bunches of greens make a lump of compost. Work it into your worst patches."],
    t3: ["I'm going to plant a pear. I won't see it fruit, but somebody will, and that's the point."],
    dust: ["My knees said dust at breakfast, and my knees are never wrong."],
    acid: ["Nasty stuff. Sit it out, and the ground will forgive you."],
    rain: ["Oh, that's the good kind! Smell that!"],
    g1: "I saw a bee this morning. Only the one, but I'm counting it.",
    g2: "[happy]Walt, you should see this.|| [sad]Sorry, kiddo. I still talk to him sometimes.",
    courting: [], partner: [],
    gift: { loved: "Oh, aren't you sweet. Look at that color!", liked: "That'll do nicely. Now sit down and tell me your troubles.", neutral: "Hm. Into the cart it goes.", hated: "What do you take me for, a magpie?" },
    quest: {
      item: "seedjar", project: "shed",
      ask: [S("I had a jar of pear seeds that were Walt's. I lost it at the depot when the roof came down.", "sad"), S("I'm not asking you to risk your neck for it. I'm only asking you to keep a good eye out.")],
      done: [S("That's his handwriting on the lid.|| Oh, kiddo.", "sad"), S("Put up a little shed for me and I'll keep this place in seeds until I'm dust.", "happy")],
      built: [S("Keep an eye on your doorstep every third morning.", "happy")]
    },
    hearts: {
      2: [S("Here, hold this jar. Gently, now. That's four hundred little futures."),
        S("You label every one. The year, the place, and who gave it to you."),
        C([
          { t: "Who gave you the first one?", pts: 35, then: [S("A girl at a bus station traded me beans for a blanket. I never saw her again, but I grew her beans for nine years.", "think")] },
          { t: "Teach me.", pts: 40, then: [S("Lesson one is patience. Lesson two is also patience.", "happy")] },
          { t: "That's a lot of jars.", pts: 10, then: [S("And I know every single one. Go on, test me.", "happy")] }
        ]),
        { give: [["s_moon", 2], ["s_bean", 2]] }],
      4: [S("This was Walt's. It keeps the sun off and the bad thoughts out."),
        C([
          { t: "Tell me about him.", pts: 40, then: [S("He was wrong about most things,|| and right about me.", "blush")] },
          { t: "I couldn't take that.", pts: 20, then: [S("You can and you will. It's a hat, not a kidney.", "happy")] }
        ]),
        S("There. Now you look like you belong to a garden.", "happy"), { hat: true }],
      6: [S("We're planting the pear today. Dig right there. No, not there. There.", "happy"),
        S("When it fruits, you tell it about me.|| [sad]And about him."),
        C([
          { t: "You'll tell it yourself.", pts: 40, then: [S("Stubborn. Good. I'll try.", "blush")] },
          { t: "I promise.", pts: 40, then: [S("I know you will.", "happy")] }
        ]), { pear: true }]
    },
    court: { yes: [], notYet: [S("Kiddo, I'm seventy-one. Give those to somebody with working knees.", "happy")], taken: [] },
    promise: null
  }
};

TALK.theo = {
  arrive: [
    N("A bearded man in a faded ranger's coat is sitting on the dock with a fishing line in the water. He doesn't turn around."),
    S("You're the radio. I'd know that voice anywhere. You read the weather like it's bad news you're sorry about."),
    S("I'm Theo. I kept the trails up here, back when people walked them for fun."),
    S("I've been down by this creek three years, and nobody's come this way who wasn't lost.", "think"),
    C([
      { t: "I'm not lost. I'm staying.", pts: 30, flag: ["t_first", "staying"], then: [S("Huh. That's a new one.", "surprised")] },
      { t: "Catch anything?", pts: 20, then: [S("Not yet. I'm never in a hurry, though. Fish can tell.", "happy")] },
      { t: "Three years alone? Are you alright?", pts: 25, flag: ["t_first", "asked"], then: [S("Nobody's asked me that in a long time.|| [think]I'm getting there, I think.", "sad")] }
    ]),
    S("The cabin up the path is mine. Come by whenever you like. Bring something to carve, or don't. Either's fine.")
  ],
  t0: ["There's a heron that comes through at dawn. Or there used to be.", "The deadwood along the creek is good for building. Leave the live stuff be.", "The footbridge washed out in a flood that first spring. I never had the wood to fix it.", "The creek's cleaner than it looks, but boil it anyway."],
  t1: ["I carve birds I haven't seen in a while, so I don't forget what they look like.", "The fish are coming back, small ones. That means the bugs are coming back too.", "You walk loud. That's not a complaint. It's nice to hear someone coming."],
  t2: ["I used to count trail markers. These days I count green things, and the numbers are better.", "When you first came through the woods I almost hid. Old habit. I'm glad I didn't.", "Sit down a while. You don't have to talk, the creek does most of it."],
  t3: ["I've stopped carving the birds I'm missing. Now I carve the ones I'm seeing.", "This valley had a name for every bend in the creek. I'm teaching them to you so they don't get lost.", "I didn't think I wanted people around. Turns out I just wanted the right ones."],
  dust: ["Dust is hard on the fish. Hard on everything, really."], acid: ["Stay out of the creek today. It'll sting."], rain: ["Rain on the creek. There's no better sound."],
  g1: "I saw a kingfisher this morning, blue as anything. I sat right down in the mud and watched it.",
  g2: "There are tadpoles in the shallows, hundreds of them.|| [sad]I don't know why that made me cry,| [happy]but it did.",
  courting: ["I carved you something. It's a wren. It isn't very good, but keep it anyway.", "Walk the creek with me? I'll show you where the kingfisher nests."],
  partner: ["Morning. I made tea. It's pine needle, and it's terrible. Drink it with me.", "I've been thinking about where to put the bird boxes. Near our window, I think."],
  gift: { loved: "Oh.| I don't know what to say. I'm going to keep this somewhere safe.", liked: "That's thoughtful of you. Thank you.", neutral: "Thanks. I'll find a use for it.", hated: "Hm. I'm sure it's useful to somebody." },
  quest: {
    project: "bridge",
    ask: [S("Can I ask you something? It's a big ask.", "think"), S("The footbridge across the creek. The far bank has berry brambles, and the deep pool where the big fish are."),
      S("I don't have the wood or the metal to fix it. If you can get the planks together at the workbench, I'll show you everything over there.")],
    built: [S("You fixed it. I walked across it four times this morning just because I could.", "happy"), S("The far bank's all yours. The berries fruit every couple of days, and the big pool's just past the rock.")]
  },
  hearts: {
    2: [N("Theo is turning a half-carved bird over in his hands. It's missing a wing."),
      S("This one's a mourning dove. I started it the week the ranger station closed."),
      S("I never finished it. I couldn't decide if it was flying|| or falling.", "sad"),
      C([
        { t: "Maybe it's landing.", pts: 40, flag: ["dove", "landing"], then: [S("Landing.| Huh.", "surprised"), S("I hadn't thought of that.", "happy")] },
        { t: "You could finish it now.", pts: 30, then: [S("Maybe I could. I think I'm almost ready to.")] },
        { t: "Leave it. It's honest.", pts: 20, then: [S("Yeah. Maybe it is.")] }
      ])],
    4: [N("You find Theo on the dock long after dark, line in the water, not really fishing."),
      S("The crew left in a truck. There wasn't room for everyone, so I said I'd stay with the station.", "sad"),
      S("I think I was waiting for them to come back.|| [sad]And I think I knew they wouldn't."),
      C([
        { t: "You were looking after the place for them.", pts: 30, then: [S("Yeah. I suppose I was.")] },
        { t: "You were waiting for us. You just didn't know it.", pts: 40, then: [S("That's a kinder way to put it than I would have.", "blush")] },
        { t: "You don't have to wait anymore.", pts: 35, then: [S("No.| I don't, do I?", "happy")] }
      ])],
    6: [S(function (G) { return G.flags.dove === "landing" ? "I finished the dove. It's landing, like you said, and it's on my windowsill." : "I finished the dove. I gave it both wings, and it's on my windowsill."; }, "happy"),
      S("Every morning I look at it and think, alright, another day. Let's go see who's down at the creek.", "happy")]
  },
  court: { yes: [S("Me? Are you sure? I'm mostly beard and bad tea.", "surprised"), S("Yes. Of course, yes.", "blush")], notYet: [S("That's kind of you. I'm slow at this, though. Give me some time to know you.", "blush")], taken: [S("I think you've already got someone. That's alright. I'm happy for you.", "sad")] },
  promise: [S("I'm not good with words. Birds, yes, but not words.", "think"), S("I want to wake up wherever you are.|| That's the whole thing.", "blush"),
    C([{ t: "Then come home with me.", pts: 60, partner: true, then: [S("I'll bring the wren.", "happy")] }, { t: "I want that too.", pts: 60, partner: true, then: [S("Good. That's good. I'm going to go sit by the creek and be happy for a minute.", "happy")] }, { t: "Give me a little longer.", pts: 0, later: true, then: [S("I'm good at waiting. I'll wait for this.")] }])]
};

TALK.odette = {
  arrive: [
    N("A woman in a red cap is leaning in the trading post doorway with a ledger tucked under her arm."),
    S("Well, look at that, a customer. You're the radio, aren't you? From the valley.", "surprised"),
    S("Odette Banks. Twenty years on the long-haul routes. I parked the rig here when the fuel quit, and the rig and I have been sulking ever since."),
    C([
      { t: "What do you trade?", pts: 20, then: [S("A little of everything, and I write it all down. Honest ledger, honest prices.", "happy")] },
      { t: "You sound like you miss the road.", pts: 30, flag: ["o_first", "road"], then: [S("Every single day. Don't tell the rig, she already feels bad enough.", "think")] },
      { t: "Come up to the valley sometime.", pts: 25, then: [S("Maybe I will. Somebody has to check that your radio's telling the truth.", "happy")] }
    ]),
    S("The counter's inside. Bring me things and I'll be fair. And watch out for Hollis on trade days. He's honest, but he's charming.")
  ],
  t0: ["Every trade goes in the ledger, even the bad ones. Especially the bad ones.", "The highway used to hum. Now it just sort of sighs.", "If you ever see a fuel pump assembly lying around, I will owe you forever.", "Hollis comes through every fourth morning, so have your trades ready."],
  t1: ["I drove through forty-one states and counted every diner. Two hundred and twelve, and I ate at all of them.", "The rig's name is Delphine. Don't ask, it's a long story and not a very good one.", "You're good at this, bartering. Don't let it go to your head."],
  t2: ["My dad drove before me. He used to say the road's the only place that doesn't lie to you.", "I eat supper with you all and I keep waiting for somebody to ask me to leave. Nobody ever does.", "I wrote your name in the ledger today. Not for a trade, just so it was there."],
  t3: ["I used to think I'd die in that cab. Now I catch myself thinking about planting tomatoes. Ridiculous.", "The road was where I went to be alone. Turns out I don't want to be anymore.", "You've given me more than I've given you. My ledger says so, and my ledger doesn't lie."],
  dust: ["Dust storms on the highway used to go on for a hundred miles. This is nothing."], acid: ["Keep that rain off your skin. Trust me on this one."], rain: ["Rain on a tin roof. I used to pull over just to listen to it."],
  g1: "I saw green out on the highway shoulder today. That's the first green I've seen on that road in years.",
  g2: "I put a flower in a jar on the counter. Hollis asked if I was going soft, and I told him I was going green.",
  courting: ["I traded for something for you with my own ledger points. Don't get used to it.", "Ride with me sometime. Not now, but when the rig's running. Anywhere you like."],
  partner: ["Morning, partner. And I mean the good kind.", "I balanced the ledger this morning. Everything adds up, including us."],
  gift: { loved: "Oh, now that's a real trade. I'm not even writing this one down. It's just mine.", liked: "That's good. That's really good, thank you.", neutral: "Noted, and thank you.", hated: "What am I supposed to do with that? Eat it? Plant it?" },
  quest: {
    item: "fuelpump", project: "rig",
    ask: [S("I'm going to ask you for something, and you're allowed to say no.", "think"), S("Delphine's fuel pump is cracked. There's a waterworks depot in the Old District, and their trucks ran the same pump."),
      S("Look on the second floor, if there's still a second floor. Bring it back and I'll get her running, and she can make supply runs again.")],
    done: [S("That's it, that's the one! Look at it. Look how ugly it is.", "happy"), S("Bring some scrap and a couple of parts to the workbench and we'll put Delphine back together.")],
    built: [S("She runs. She actually runs!", "happy"), S("I'll make a supply run every few days and bring back whatever I can find. The first thing I find goes to you.", "blush")]
  },
  hearts: {
    2: [N("Odette is sitting in the cab of the rig with the door open, the ledger on her knees."),
      S("This book has every trade I've made since the fuel ran out. Four years of them.", "think"),
      S("Sometimes I read it at night.|| It was the only proof I had that I'd talked to anyone.", "sad"),
      C([
        { t: "Read me one.", pts: 35, then: [S("Day forty. Two cans of beans for a pair of boots. The boots didn't fit, and I kept them anyway.", "happy")] },
        { t: "You've got more proof now.", pts: 40, then: [S("Yeah.| I suppose I do.", "blush")] },
        { t: "That sounds lonely.", pts: 20, then: [S("It was. It's less lonely now.")] }
      ])],
    4: [N("Odette finds you at the trading post at dusk and hands you a cold drink without saying anything."),
      S("My dad's last run was out this way.|| He never came back from it.", "sad"),
      S("I think I parked the rig here because this is as far as I could follow him."),
      C([
        { t: "Maybe he'd be glad you stopped here.", pts: 35, then: [S("Maybe. He always liked people who kept their word.")] },
        { t: "You don't have to follow anyone anymore.", pts: 40, then: [S("No. I get to pick where I go now. That's a strange feeling.", "happy")] },
        { t: "I'm sorry, Odette.", pts: 25, then: [S("Thanks. So am I.")] }
      ])],
    6: [S("I started a new ledger, and it's not for trades.", "happy"), S("It's for every good thing that happens in the valley. Somebody's got to write it all down.", "happy")]
  },
  court: { yes: [S("Well. I didn't see that coming, and I see everything coming.", "surprised"), S("Yes. Somebody write that down.", "blush")], notYet: [S("Let's not rush it. A good deal takes time.", "happy")], taken: [S("I think you've already made your deal. I respect that.", "sad")] },
  promise: [S("I'm going to be direct, because I've only got the one way of doing things.", "think"), S("I want to stop driving, for good.|| I want to stay with you.", "blush"),
    C([{ t: "Then stay.", pts: 60, partner: true, then: [S("Deal. Shake on it. No, actually, come here.", "happy")] }, { t: "Nothing would make me happier.", pts: 60, partner: true, then: [S("I'm writing that down. In ink.", "happy")] }, { t: "Give me some time.", pts: 0, later: true, then: [S("I'll keep the engine warm.")] }])]
};

TALK.ines = {
  arrive: [
    N("A woman with a guitar case on her back and a scarf the color of rust is walking up from the south road, humming."),
    S("I've been listening to your broadcast for a month. You hum when you read the weather, did you know that?", "happy"),
    S("I'm Ines Duarte. I taught music at the school in Harlow, before. Then I played for anyone who'd listen on the long walk out."),
    C([
      { t: "Play something for us sometime?", pts: 30, flag: ["i_first", "play"], then: [S("If there's a room for it, I'll play for anyone who'll listen.", "happy")] },
      { t: "I don't hum.", pts: 20, then: [S("You do, though. It's nice. Don't stop.", "happy")] },
      { t: "Welcome home, Ines.", pts: 35, then: [S("Home.|| [blush]Yeah. I think it might be.", "think")] }
    ]),
    S("I'll take the meeting hall on Harlow Street. There's a piano in there with three keys that stick. We'll get along fine.")
  ],
  t0: ["The hall has wonderful acoustics. It also leaks, but mostly the acoustics.", "I write a little every day. Not whole songs yet, just pieces of them.", "Nettie hums the same four notes all day long. I'm going to make them into something.", "Sing something with me. Anything! No? Next time, then."],
  t1: ["I lost my voice for a year after the school closed. I couldn't make a sound. Then one day I could.", "Cal can't keep a beat to save his life. He doesn't know, and nobody's telling him.", "Every town I walked through had a song about it. This valley needs one."],
  t2: ["I lost my songbook on the way here, twenty years of songs. I keep remembering them in pieces.", "The kids I taught used to sing in rounds. Sometimes I can still hear them.", "When I play the piano in the hall, everyone on the street stops. I can see them through the window."],
  t3: ["I've been writing a song about this place. It won't be done until the valley is.", "I used to sing to remember things. Now I sing because something good happened.", "You gave this town its music back. Not me, you. I'm just the one playing it."],
  dust: ["Dust is murder on a guitar, and on a throat."], acid: ["I'm not singing outside today. The air tastes like pennies."], rain: ["Listen to that. The rain's keeping time."],
  g1: "Someone was whistling in the square this morning, and it wasn't me. That's the whole point.",
  g2: "I finished the first verse of the valley song today. It's about mustard flowers, so don't laugh.",
  courting: [], partner: [],
  gift: { loved: "Oh! Oh, this is going in a song. You'll see.", liked: "That's lovely. Thank you.", neutral: "Thanks. I'll find a use for it.", hated: "Hm. I don't think that's really for me, but thank you." },
  quest: {
    item: "songbook", project: "hall",
    ask: [S("I have to ask you a favor, and it's a strange one.", "think"), S("On the walk here I hid from a dust storm in the old pharmacy, and I left my songbook inside. Red cover, water stains."),
      S("It's probably still on the second floor. If you find it, we'll fix up the hall together and put on a real concert.")],
    done: [S("My songbook.|| My *songbook!*", "surprised"), S("It's all here, even the bad ones. Thank you! Let's go fix up the hall at the workbench.", "happy")],
    built: [S("A hall with a roof that doesn't leak, a stage, and a piano with only one sticky key.", "happy"), S("Every night's a concert now, if anyone wants one. And somebody always does.", "happy")]
  },
  hearts: {
    2: [N("Ines is sitting at the piano in the hall, playing the same five notes over and over."),
      S("It's the start of a song my students wrote. They never got to finish it,|| because the school closed first.", "sad"),
      S("I keep trying to finish it for them, and it keeps coming out wrong."),
      C([
        { t: "Maybe it's not yours to finish.", pts: 30, then: [S("Maybe not. Maybe it's just mine to keep playing.")] },
        { t: "Finish it with us. The whole valley.", pts: 40, flag: ["song", "valley"], then: [S("Oh.|| [happy]That's the answer. That was the answer the whole time.", "surprised")] },
        { t: "Play me what you've got.", pts: 25, then: [S("Alright. It's short, so don't clap at the wrong part.", "happy")] }
      ])],
    4: [N("Ines finds you on Harlow Street at dusk, with her guitar on her back."),
      S("Can I tell you something? I almost didn't come, when I heard your radio.", "think"),
      S("I'd been walking so long I forgot how to stop.|| [sad]Stopping felt like giving up."),
      C([
        { t: "Stopping can be the brave part.", pts: 40, then: [S("It is, isn't it? Thank you for that.", "happy")] },
        { t: "I'm glad you stopped here.", pts: 35, then: [S("Me too, more than I know how to say. So I'll write it instead.", "blush")] },
        { t: "You can always walk again. You just don't have to.", pts: 30, then: [S("That's the thing, isn't it? It's a choice now.")] }
      ])],
    6: [S(function (G) { return G.flags.song === "valley" ? "I finished the students' song. Everyone in the valley wrote a line, and Nettie's is filthy. I kept it." : "I finished my students' song. I think they'd like it."; }, "happy"),
      S("You're in it, by the way, second verse. Don't let it go to your head.", "happy")]
  },
  court: { yes: [], notYet: [S("Flowers! Thank you. I'm not looking for that kind of love story, but I'll put these on the piano.", "happy")], taken: [] },
  promise: null
};

var BANTER = [
  { need: ["juniper"], lines: [["juniper", "This is the first meal I've had sitting down in a week.", "happy"], ["you", "Then sit a little longer."], ["juniper", "Bossy. I like it.", "blush"]] },
  { need: ["cal"], lines: [["cal", "This meal has good structure. I approve.", "happy"], ["you", "It's just beans."], ["cal", "Good beans are structure."]] },
  { need: ["juniper", "cal"], lines: [["juniper", "Cal, when did you last sleep?"], ["cal", "Define sleep."], ["juniper", "Eyes closed, unconscious, and no wrench in your hand."], ["cal", "Then no."]] },
  { need: ["juniper", "cal"], lines: [["cal", "I reinforced your table."], ["juniper", "It didn't need reinforcing."], ["cal", "It does now. I took a leg off to check.", "think"], ["juniper", "Oh my god.", "surprised"]] },
  { need: ["nettie", "juniper"], lines: [["nettie", "You eat like a bird, girl."], ["juniper", "Birds eat constantly, actually."], ["nettie", "Then eat like one.", "happy"]] },
  { need: ["nettie", "cal"], lines: [["nettie", "Fix my knee next."], ["cal", "Knees aren't my department."], ["nettie", "Anything with a hinge is your department.", "happy"]] },
  { need: ["nettie"], lines: [["nettie", "Walt would've burned these. You only slightly burned them.", "happy"], ["you", "High praise."]] },
  { need: ["juniper", "cal", "nettie"], lines: [["nettie", "To the valley.", "happy"], ["cal", "To water that smells like nothing."], ["juniper", "To nobody bleeding today."], ["you", "To green."]] },
  { need: ["theo"], lines: [["theo", "I don't usually eat with people. This is nice.", "blush"], ["you", "You can come every night, you know."], ["theo", "I might, then.", "happy"]] },
  { need: ["odette"], lines: [["odette", "Two hundred and twelve diners, and this is the best meal I've had. Don't tell the diners.", "happy"]] },
  { need: ["ines"], lines: [["ines", "Somebody hum something. No? Fine, I'll do it.", "happy"], ["you", "You always end up doing it."], ["ines", "And I always will.", "happy"]] },
  { need: ["theo", "nettie"], lines: [["nettie", "Theo, you've got bark in your beard."], ["theo", "It's been there since spring.", "think"], ["nettie", "Leave it, then. It suits you.", "happy"]] },
  { need: ["odette", "cal"], lines: [["odette", "Cal, I need a fuel line looked at."], ["cal", "I fix water."], ["odette", "Fuel's just angry water."], ["cal", "...I'll look at it.", "think"]] },
  { need: ["ines", "juniper"], lines: [["ines", "Juniper, you have a lovely voice. I've heard you singing in the clinic."], ["juniper", "I do not sing in the clinic.", "blush"], ["ines", "Every morning, and twice on Tuesdays.", "happy"]] },
  { need: ["theo", "odette"], lines: [["odette", "Theo, how many fish today?"], ["theo", "Three."], ["odette", "I'll put it in the ledger.", "happy"], ["theo", "Why?", "think"], ["odette", "Because it happened.", "happy"]] },
  { need: ["juniper", "cal", "nettie"], lines: [["juniper", "What's everyone's first good memory?", "think"], ["cal", "My brother letting me hold the radio."], ["nettie", "Strawberries, warm from the sun. Walt's not even in it. Don't tell him.", "happy"]] }
];

var DREAM_Q = { who: "juniper", q: "What do you want this place to be?", choices: [
  { t: "Somewhere safe.", flag: "safe", reply: [["juniper", "Safe. I can help with safe.", "happy"]] },
  { t: "Somewhere loud and full.", flag: "loud", reply: [["juniper", "Loud, with kids yelling and pots clanging. I'd like that.", "happy"]] },
  { t: "Somewhere green.", flag: "green", reply: [["juniper", "Green. Then we'd better keep digging.", "happy"]] }
] };

var FORECAST = {
  clear: ["Clear skies. A good day to dig.", "Sunny, with a chance of worms. We can hope."],
  overcast: ["Grey but dry. Cool enough to work."],
  dust: ["Dust rolling in from the east. Fence your rows."],
  acid: ["Sour clouds moving in. The rain may sting."],
  rain: ["Clean rain on the way. Let it water for you."]
};
