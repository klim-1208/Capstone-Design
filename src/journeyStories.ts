/**
 * Branching placeholder copy per journey volume.
 * Replace `introSlides`, `choicePrompt`, and `choices` when final story arrives.
 */

export type StoryChoiceOption = {
  id: string
  label: string
  endingTitle: string
  /** One page per inner array; each page shows paragraphs in order */
  endingSlides: string[][]
}

export type JourneyBranchStory = {
  introSlides: string[][]
  choicePrompt: string
  choices: [StoryChoiceOption, StoryChoiceOption]
}

export type JourneySummary = {
  title: string
  lines: string[]
}

const stories: Record<string, JourneyBranchStory> = {
  'moonlit-garden': {
    introSlides: [
      [
        'The gate was only rust and moonlight, yet it opened when you breathed its name.',
        'Lavender brushed your sleeves—each bloom a quiet witness to nights you thought no one saw.',
      ],
      [
        'At the center of the garden a stone bench waited, cool as memory.',
        'Something small stirred beneath it: a ribbon tied once to a promise you never spoke aloud.',
      ],
      [
        'The wind carried two scents—rain far away, and paper folded thin as patience.',
        'Which door the story opens depends on what you choose to carry forward.',
      ],
    ],
    choicePrompt: 'The ribbon trembles. What do you decide?',
    choices: [
      {
        id: 'keep',
        label: 'Keep the ribbon',
        endingTitle: 'The Garden Keeps Its Witness',
        endingSlides: [
          [
            'You tuck the ribbon into your coat. The garden exhales—as if a debt were honored.',
            'Moonlight thickens along the path; every step leaves a softer echo than before.',
          ],
          [
            'Years later you will swear the lavender knew your name before you spoke it.',
            'Ending A — placeholder; swap when the real arc is ready.',
          ],
        ],
      },
      {
        id: 'release',
        label: 'Leave it on the bench',
        endingTitle: 'The Bench Under Empty Stars',
        endingSlides: [
          [
            'You step back. The ribbon loosens on its own and slips into shadow like a shy creature.',
            'The garden does not blame you; it simply waits for another night, another visitor.',
          ],
          [
            'Somewhere a promise completes itself without your hands—and that is its own kind of mercy.',
            'Ending B — placeholder; swap when the real arc is ready.',
          ],
        ],
      },
    ],
  },

  'tide-letters': {
    introSlides: [
      [
        'The tide delivers envelopes with no stamp—only salt at the corners and your first initial inside.',
        'Today’s letter reads shorter than usual, as if the sea had run out of polite introductions.',
      ],
      [
        'You recognize the handwriting: yours, but from a season you barely recognize.',
        'Each word asks one impossible thing—honesty without rehearsal.',
      ],
      [
        'Foam climbs the pier; gulls argue overhead like a distracted chorus.',
        'The next line is blank until you answer.',
      ],
    ],
    choicePrompt: 'How do you begin your reply?',
    choices: [
      {
        id: 'truth',
        label: 'Write the hardest truth first',
        endingTitle: 'Ink That Does Not Wash Away',
        endingSlides: [
          [
            'The pen shakes once, then steadies. The sea listens the way only large things can—without interrupting.',
            'When you seal the letter, the tide takes it before you can change your mind.',
          ],
          [
            'Tomorrow’s envelope arrives heavier. This time it thanks you by name.',
            'Ending A — placeholder.',
          ],
        ],
      },
      {
        id: 'gentle',
        label: 'Start with a small kindness',
        endingTitle: 'The Soft Opening',
        endingSlides: [
          [
            'You write about breakfast light and a neighbor’s dog—ordinary charms that hold the door open.',
            'The difficult lines arrive anyway, but they enter like guests invited, not intruders.',
          ],
          [
            'The horizon brightens a shade you cannot measure. The sea calls it enough.',
            'Ending B — placeholder.',
          ],
        ],
      },
    ],
  },

  'pink-lullaby': {
    introSlides: [
      [
        'The lullaby arrives without a singer—just pink dusk brushing the window glass.',
        'You hum along before you remember where you learned it.',
      ],
      [
        'A smaller version of you sits on the rug, knees tucked, listening without judgment.',
        'They ask only one question: did you forget them, or were you protecting them?',
      ],
      [
        'The melody splits—one half lulls, the other wakes.',
        'Night holds its breath.',
      ],
    ],
    choicePrompt: 'What do you offer the younger self?',
    choices: [
      {
        id: 'apology',
        label: 'An honest apology',
        endingTitle: 'The Room Finally Warms',
        endingSlides: [
          [
            'You say you were scared—not cruel. The child nods as if they always knew.',
            'The lullaby completes itself; the last note lingers like a hand on your shoulder.',
          ],
          [
            'Sleep comes without bargaining. Morning arrives unarmed.',
            'Ending A — placeholder.',
          ],
        ],
      },
      {
        id: 'song',
        label: 'The rest of the song',
        endingTitle: 'The Second Verse',
        endingSlides: [
          [
            'You sing what was missing. The words were never lost—only waiting for breath.',
            'Pink light spills across the floor; dust becomes confetti for a moment.',
          ],
          [
            'The child fades smiling, leaving you the tune to carry into daylight.',
            'Ending B — placeholder.',
          ],
        ],
      },
    ],
  },

  'ivory-compass': {
    introSlides: [
      [
        'The compass face is ivory-smooth, unmarked by north or south.',
        'When you lift it, the needle trembles toward a Tuesday you barely recall.',
      ],
      [
        'Maps fan out around you—routes you meant to take, detours that saved you.',
        'Kindness appears as a faint glow along one creased fold.',
      ],
      [
        'Footsteps sound behind you—not pursuit, but echo.',
        'Direction is no longer external.',
      ],
    ],
    choicePrompt: 'Where does the needle ask you to go?',
    choices: [
      {
        id: 'memory',
        label: 'Toward the kindest memory',
        endingTitle: 'True North Of The Heart',
        endingSlides: [
          [
            'You walk until the air smells like soup and rain on wool.',
            'Someone once loaned you courage here; you realize you never returned it—only grew into it.',
          ],
          [
            'The needle stills. The compass becomes ordinary again, which means you can trust yourself.',
            'Ending A — placeholder.',
          ],
        ],
      },
      {
        id: 'forward',
        label: 'Toward an unknown road',
        endingTitle: 'The Unmarked Route',
        endingSlides: [
          [
            'The path has no signs—only weather that argues with your boots.',
            'Each mile teaches you that kindness is also a practice of choosing again.',
          ],
          [
            'At dusk the needle points forward and backward at once: continuity, not contradiction.',
            'Ending B — placeholder.',
          ],
        ],
      },
    ],
  },

  'gold-feather': {
    introSlides: [
      [
        'A feather falls—not softly, but like a bell struck once.',
        'Gold threads catch sun and stitch a path across the plaza stones.',
      ],
      [
        'People step aside without knowing why. Even pigeons pause mid-peck.',
        'You feel both ridiculous and chosen—classic hero weather.',
      ],
      [
        'The feather leads to a stair you’ve climbed a hundred times as background.',
        'Today it feels like a launch.',
      ],
    ],
    choicePrompt: 'Do you follow the feather alone?',
    choices: [
      {
        id: 'alone',
        label: 'Yes—this path is mine',
        endingTitle: 'First Flight, Solo',
        endingSlides: [
          [
            'You climb until the city noise thins to a hum.',
            'The feather dissolves into warmth against your ribs—no wings, only certainty.',
          ],
          [
            'You leap metaphorically; your legs stay grounded, your fear does not.',
            'Ending A — placeholder.',
          ],
        ],
      },
      {
        id: 'together',
        label: 'No—call someone to come',
        endingTitle: 'Shared Altitude',
        endingSlides: [
          [
            'A friend arrives breathless, skeptical, then grinning.',
            'The feather splits—gold dust for both of you, enough light to share.',
          ],
          [
            'You discover courage multiplies when witnessed without performance.',
            'Ending B — placeholder.',
          ],
        ],
      },
    ],
  },

  'lavender-bell': {
    introSlides: [
      [
        'The bell hangs where no rope should reach—lavender vines pretending to be chains.',
        'One ring is said to soften memories; the second returns a face you ache to see.',
      ],
      [
        'Your hand hesitates. The metal is cool, patient, nonjudgmental.',
        'Wind threads through the blooms like someone practicing what to say.',
      ],
      [
        'You hear your pulse instead of chimes—anticipation wearing your ribs.',
        'The story splits on what you are willing to hear.',
      ],
    ],
    choicePrompt: 'Which ring do you dare?',
    choices: [
      {
        id: 'soften',
        label: 'Ring once—for softer sorrow',
        endingTitle: 'The Quiet Bell',
        endingSlides: [
          [
            'The sound is lavender-colored—if sound could stain air gently.',
            'Heavy memories thin like mist; not erased, just survivable.',
          ],
          [
            'You breathe deeper than you have in months. The garden thanks you in pollen.',
            'Ending A — placeholder.',
          ],
        ],
      },
      {
        id: 'return',
        label: 'Ring twice—for a returning face',
        endingTitle: 'The Second Peal',
        endingSlides: [
          [
            'The second ring pulls light into a shape—familiar eyes, shy smile.',
            'They speak your nickname wrong on purpose, the way they always did.',
          ],
          [
            'Goodbye is still goodbye, but now it carries a door instead of a wall.',
            'Ending B — placeholder.',
          ],
        ],
      },
    ],
  },

  'blue-lantern': {
    introSlides: [
      [
        'Lanterns hang along the wood path—blue glass, steady flames that shouldn’t survive the breeze.',
        'Each one marks a decision you almost forgot.',
      ],
      [
        'The forest listens with pine needles and patience.',
        'At the last lantern the trail stops; beyond is only dark that feels intentional.',
      ],
      [
        'A plaque reads: “The path means what you decide it meant.”',
        'Your boots are mud-heavy; your chest is lighter than expected.',
      ],
    ],
    choicePrompt: 'What does the path mean to you?',
    choices: [
      {
        id: 'lesson',
        label: 'It taught me endurance',
        endingTitle: 'Lantern Of Lessons',
        endingSlides: [
          [
            'You thank the dark for teaching contrast.',
            'The blue flames nod—as much as flames can—and one lantern detaches into your palm as a charm.',
          ],
          [
            'Endurance without bitterness—rare alloy. You pocket it carefully.',
            'Ending A — placeholder.',
          ],
        ],
      },
      {
        id: 'gift',
        label: 'It was a gift I didn’t deserve yet',
        endingTitle: 'Lantern Of Grace',
        endingSlides: [
          [
            'Humility opens like a door without hinges.',
            'The wood exhales; somewhere an owl agrees.',
          ],
          [
            'You leave the forest carrying lightness that doesn’t insult your past struggles.',
            'Ending B — placeholder.',
          ],
        ],
      },
    ],
  },

  'pink-promise': {
    introSlides: [
      [
        'You collect today’s small kindnesses like postage stamps—tiny, cumulative, surprisingly strong.',
        'Pink paper waits on the desk; the pen feels heavier with possibility.',
      ],
      [
        'Tomorrow’s self is a stranger you’ve been borrowing courage from for years.',
        'Each line you write is a bridge plank.',
      ],
      [
        'The window shows dusk practicing its gentle close.',
        'One sentence remains—and it changes the tone of everything before it.',
      ],
    ],
    choicePrompt: 'How do you close the letter to tomorrow?',
    choices: [
      {
        id: 'hope',
        label: 'With hope, even if thin',
        endingTitle: 'Thin Hope, Strong Thread',
        endingSlides: [
          [
            'You admit you do not know what comes next—only that you will meet it.',
            'The promise seals with a heart drawn badly on purpose.',
          ],
          [
            'Morning mail includes one inexplicable petal. You take it as an answer.',
            'Ending A — placeholder.',
          ],
        ],
      },
      {
        id: 'trust',
        label: 'With trust in small steps',
        endingTitle: 'Measured Trust',
        endingSlides: [
          [
            'You list three doable things—water, walk, one brave sentence aloud.',
            'Tomorrow receives instructions it can actually follow.',
          ],
          [
            'The shelf of unfinished dreams shifts; something settles.',
            'Ending B — placeholder.',
          ],
        ],
      },
    ],
  },
}

const summaries: Record<string, JourneySummary> = {
  'moonlit-garden': {
    title: 'Moonlit Garden Summary',
    lines: [
      'A forgotten gate opens under lavender light, inviting you to face a promise left behind.',
      'The garden offers a choice: keep the ribbon of memory or let it rest on the bench.',
      'Either way, the path softens, and the night remembers your name.',
    ],
  },
  'tide-letters': {
    title: 'Letters From The Tide Summary',
    lines: [
      'The sea delivers letters written in your own hand, asking for honesty without rehearsal.',
      'You answer with truth or kindness, and the tide carries your reply without judgment.',
      'By morning, the horizon feels lighter, as if it listened all along.',
    ],
  },
  'pink-lullaby': {
    title: 'Pink Lullaby Summary',
    lines: [
      'A dusk lullaby calls a younger self into the room, waiting for your offering.',
      'You answer with apology or song, finishing what the night once interrupted.',
      'The melody closes the distance between then and now.',
    ],
  },
  'ivory-compass': {
    title: 'Ivory Compass Summary',
    lines: [
      'An ivory compass points not north, but toward the kindest hour you lived.',
      'You choose to revisit that memory or walk into an unknown road with new grace.',
      'Direction becomes a practice of choosing kindness again.',
    ],
  },
  'gold-feather': {
    title: 'Gilded Feather Summary',
    lines: [
      'A gold feather marks a path that feels like a first flight waiting to happen.',
      'You climb the familiar stairs alone or with a friend who shares the light.',
      'Courage rises, whether carried solo or witnessed together.',
    ],
  },
  'lavender-bell': {
    title: 'Lavender Bell Summary',
    lines: [
      'A bell offers two rings: one to soften sorrow, another to invite a beloved return.',
      'You choose which sound to release, and the garden answers in its own quiet way.',
      'The echo leaves you with a door instead of a wall.',
    ],
  },
  'blue-lantern': {
    title: 'Path Of Blue Lanterns Summary',
    lines: [
      'Blue lanterns mark the trail of choices you almost forgot.',
      'You name the path as endurance or grace, and the forest accepts your meaning.',
      'Lightness replaces the weight you expected to carry.',
    ],
  },
  'pink-promise': {
    title: 'Promise To Tomorrow Summary',
    lines: [
      'You gather small kindnesses and write a letter to tomorrow with a steady hand.',
      'Hope, even thin, becomes the thread that holds the message together.',
      'Morning answers softly, as if it had been waiting for your line.',
    ],
  },
}

const defaultSummary: JourneySummary = {
  title: 'Summary',
  lines: [
    'A gentle journey unfolds, guided by a quiet promise and a steady heart.',
    'Choices shape the path, and the ending carries a soft light forward.',
  ],
}

export function getJourneySummary(bookId: string): JourneySummary {
  return summaries[bookId] ?? defaultSummary
}

export function getJourneyStory(bookId: string): JourneyBranchStory | undefined {
  return stories[bookId]
}
