import type { CharacterId, VillaRoom } from "@/lib/types";

/** How a line is delivered: "rage" shouts with both arms, "cheer" celebrates */
export type Mood = "calm" | "rage" | "cheer";

/** [who speaks (index in the scene's cast), what they say, how] */
export type Line = readonly [number, string, Mood?];
export type Script = readonly Line[];

/* ------------------------------------------------ Floor 0: a café table */

export const CAFE_CAST: readonly CharacterId[] = ["pepe", "bonk"];

export const CAFE_SCRIPTS: readonly Script[] = [
  [
    [0, "You bonked the sugar jar. In MY café."],
    [1, "The jar looked at me first."],
    [0, "I came here for one rare, quiet coffee."],
    [1, "Quiet coffee is just sad soup, Pepe."],
    [0, "I'm charging you rent for my feelings.", "rage"],
    [1, "Put it on my tab. And a cookie. Two cookies."],
  ],
  [
    [1, "Be honest. Did you sleep last night?"],
    [0, "I lay down and watched the chart breathe."],
    [1, "That's not sleep. That's a hobby."],
    [0, "It moved one percent and I felt everything."],
    [1, "I slept nine hours. Dreamed of a bigger bat."],
    [0, "Of course you did."],
  ],
  [
    [0, "Who's winning upstairs? I can hear the ring."],
    [1, "Shib and Doge again. Wojak bet his lunch."],
    [0, "He bets his lunch every day."],
    [1, "And every day he's hungry by noon."],
    [0, "We should send him a croissant."],
    [1, "I ate the croissant."],
  ],
  [
    [1, "What's in your cup? It's green."],
    [0, "Matcha. It matches my outlook."],
    [1, "Your outlook is a sad frog in a hoodie."],
    [0, "A RARE sad frog in a hoodie."],
    [1, "Okay, that's fair. Cheers."],
  ],
];

/* ------------------------------------------ Floor 1: a bout and two fans */

/** Two boxers, then the fan of the first and the fan of the second */
export const GYM_CAST: readonly CharacterId[] = [
  "doge",
  "shib",
  "wojak",
  "floki",
];

/** Before the bell: placing bets */
export const GYM_BETS: readonly Script[] = [
  [
    [3, "500 candles on Shib. Right now!"],
    [2, "Doge. All of it. My whole bag!", "rage"],
    [3, "Your whole bag is one sandwich, Wojak."],
    [2, "It's a GOOD sandwich!", "rage"],
  ],
  [
    [2, "Double or nothing. I can feel it this time."],
    [3, "You felt it last time. You cried."],
    [2, "Those were WINNING tears!", "rage"],
    [3, "Shib in this round. I swear on my helmet!"],
  ],
  [
    [3, "My helmet says Shib wins!", "rage"],
    [2, "Your helmet lost me my bus money!", "rage"],
    [3, "Then bet the bus!"],
  ],
];

/** While they fight */
export const GYM_FIGHT: readonly Script[] = [
  [
    [2, "HIT HIM, DOGE! That's my rent in there!", "rage"],
    [3, "SHIB! LEFT! YOUR OTHER LEFT!", "rage"],
    [2, "That was a foul! Where's the referee?!", "rage"],
    [3, "There is no referee. There is only Shib."],
    [2, "I can't watch. Tell me what's happening."],
    [3, "Your sandwich is getting destroyed!", "rage"],
  ],
  [
    [3, "FOR VALHALLA! Finish it, Shib!", "rage"],
    [2, "Doge, please. I have a family. I have a cat.", "rage"],
    [3, "You don't have a cat!"],
    [2, "I was GOING to get one if he won!", "rage"],
    [3, "Hahaha! Say goodbye to the cat!", "rage"],
  ],
  [
    [2, "Is he even blocking?! BLOCK! BLOCK!", "rage"],
    [3, "He blocks with his face. Very brave."],
    [2, "Take that back about my boxer!", "rage"],
    [3, "Make me, paper hands!", "rage"],
    [2, "I'm holding! I'm literally still holding!", "rage"],
  ],
];

/** After the bell, when the first boxer wins and when the second does */
export const GYM_RESULT: readonly [readonly Script[], readonly Script[]] = [
  [
    [
      [0, "Such knockout. Very gloves. Wow.", "cheer"],
      [2, "I WON! I never win! What do I do now?!", "cheer"],
      [3, "RIGGED! I want to see the gloves!", "rage"],
    ],
    [
      [2, "PAY UP, VIKING! Every single candle!", "cheer"],
      [3, "Best of three! No! Best of NINE!", "rage"],
      [0, "Much win. Many naps now.", "cheer"],
    ],
  ],
  [
    [
      [1, "Loyal to the end. And faster.", "cheer"],
      [3, "SKÅL! Hand over the sandwich!", "cheer"],
      [2, "NOOO! My sandwich! My whole bag!", "rage"],
    ],
    [
      [3, "VICTORY! Sing with me, Wojak!", "cheer"],
      [2, "I'm fine. This is fine. I'M NOT FINE!", "rage"],
      [1, "Fashionably late, but I showed up.", "cheer"],
    ],
  ],
];

/* --------------------------------------- Floor 2: the sofas in the centre */

export const SOFA_CAST: readonly CharacterId[] = ["brett", "andy", "mog"];

export const SOFA_SCRIPTS: readonly Script[] = [
  [
    [0, "Best seat in the villa. I'm never leaving."],
    [1, "You said that yesterday. You didn't leave."],
    [0, "See? A man of his word."],
    [2, "The sofa has gained your aura. Sadly."],
    [1, "Can a sofa lose aura?"],
    [2, "It just did."],
  ],
  [
    [1, "Hot take. I'm the main character."],
    [0, "Andy, you brought everyone snacks."],
    [1, "Main characters bring snacks."],
    [2, "Main characters ARE the snack."],
    [0, "He's got you there, buddy."],
    [1, "I'm taking my snacks back."],
  ],
  [
    [0, "They're still fighting downstairs."],
    [1, "Should we stop them?"],
    [2, "Never interrupt free entertainment."],
    [0, "Floki's shouting so loud the lamp shook."],
    [1, "Maybe he lost."],
    [0, "Maybe he won. It sounds the same."],
  ],
  [
    [2, "Someone sat in my spot this morning."],
    [1, "It was me. It was warm. I'm sorry."],
    [2, "I walked past. I said nothing. You felt it."],
    [1, "I DID feel it. I moved instantly."],
    [0, "This is why I bring my own cushion."],
  ],
];

/* ------------------------------------- Floor 2: friends touring the rooms */

export const DUOS: readonly (readonly [CharacterId, CharacterId])[] = [
  ["spx", "neiro"],
  ["pistacio", "popcat"],
];

export type TourRoom = Extract<
  VillaRoom,
  | "library"
  | "pump-arcade"
  | "candle-deck"
  | "park-bench"
  | "dance-rug"
  | "observatory"
>;

/** One conversation per room and duo, in the order of DUOS */
export const ROOM_SCRIPTS: Record<TourRoom, readonly [Script, Script]> = {
  library: [
    [
      [1, "What are you reading?"],
      [0, "'How to Believe in Something', volume nine."],
      [1, "How does it end?"],
      [0, "It doesn't. You just keep believing."],
      [1, "I'll wait for the picture book."],
    ],
    [
      [0, "Shh. It's a library."],
      [1, "Pop."],
      [0, "That's exactly what I mean."],
      [1, "...pop."],
      [0, "Quieter. Better. Thank you."],
    ],
  ],
  "pump-arcade": [
    [
      [0, "I don't lose. I delay winning."],
      [1, "You've been dead for a minute."],
      [0, "Conviction, Neiro. Watch."],
      [1, "You're holding it upside down."],
      [0, "And STILL top ten.", "cheer"],
    ],
    [
      [1, "Pop pop pop pop pop!"],
      [0, "How are you this fast?!", "rage"],
      [1, "Timing."],
      [0, "Forty clicks a second is not timing!"],
      [1, "Pop. New high score.", "cheer"],
    ],
  ],
  "candle-deck": [
    [
      [1, "The fire is so pretty."],
      [0, "It's a candle that believed in itself."],
      [1, "Did you just make that up?"],
      [0, "I've been waiting all day to say it."],
      [1, "It was worth it."],
    ],
    [
      [0, "Nice up here. Warm. Quiet."],
      [1, "Pop."],
      [0, "Was that you or the fire?"],
      [1, "Yes."],
    ],
  ],
  "park-bench": [
    [
      [0, "One day they'll name this bench after me."],
      [1, "They named it after a park."],
      [0, "Then I'll become a park."],
      [1, "You know what? I believe you."],
      [0, "See? It's contagious.", "cheer"],
    ],
    [
      [0, "I like trees. They grow without posting."],
      [1, "I like when birds go pop."],
      [0, "Birds go tweet."],
      [1, "Not the ones I know."],
    ],
  ],
  "dance-rug": [
    [
      [1, "Is this the right step?"],
      [0, "There are no wrong steps. Only early ones.", "cheer"],
      [1, "I'm bouncing. I only know bouncing!"],
      [0, "Bouncing is the whole chart, my friend."],
    ],
    [
      [1, "Pop! Pop! Pop!", "cheer"],
      [0, "You ARE the beat!"],
      [1, "I am always the beat."],
      [0, "Okay, my turn. Nobody film this."],
    ],
  ],
  observatory: [
    [
      [0, "Look. The moon. Our next stop."],
      [1, "It looks far."],
      [0, "Everything is far until you round up."],
      [1, "Can we bring snacks?"],
      [0, "Obviously. We're not animals."],
    ],
    [
      [0, "I can see my house from here."],
      [1, "We live here."],
      [0, "Right. It's a very good telescope."],
      [1, "Pop."],
    ],
  ],
};
