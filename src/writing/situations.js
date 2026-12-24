// Twelve dramatic situations for two players, each with open places for
// street ideas: two people, a matter between them, an aside to the yard, a
// best line (Shakespeare's quotation when an idea is Brilliant), and a plot
// twist when one of the ideas is a book. Every line has two wordings.

// Build one line with two wordings and optional idea attribution.
function cue(speaker, primary, alt, opts = {}) {
  const text = String(primary || '').trim()
  const second = String(alt || '').trim()
  const alts = second && second !== text ? [text, second] : [text]
  const out = {
    speaker,
    text,
    gesture: opts.gesture || 'speak',
    alts,
  }
  if (opts.ideaId) out.ideaId = opts.ideaId
  if (opts.quoted) out.quoted = true
  return out
}

// Wrap a spoken quotation or remark cleanly so it never doubles punctuation or quotes.
const quote = (s) => '“' + String(s || '').trim().replace(/^[“"']+|[”"']+$/g, '') + '”'

// Format a book twist as a spoken turn, or fall back when no book was picked.
function twistLine(ctx, leadA, leadB, fallbackA, fallbackB) {
  if (!ctx.twist) return [fallbackA, fallbackB]
  return [leadA + ctx.twist.clause, leadB + ctx.twist.clause]
}

// Format Will's aside remark, or fall back when no separate aside idea was picked.
function asideLine(ctx, fallbackA, fallbackB) {
  if (ctx.aside) {
    return [
      '(to the yard) ' + quote(ctx.aside.text),
      '(aside) ' + ctx.aside.text,
    ]
  }
  return [fallbackA, fallbackB]
}

// Format the scene's best line (Shakespeare's quotation or overheard line), with a
// second wording the player can try on the arrow beside it.
function bestLine(ctx, leadA, fallbackA, fallbackB) {
  if (ctx.best) {
    const raw = ctx.best.text
    if (ctx.best.quoted) {
      return {
        primary: raw,
        alt: leadA ? leadA + ' ' + raw : raw,
        ideaId: ctx.best.ideaId,
        quoted: true,
      }
    }
    return {
      primary: raw,
      alt: leadA ? leadA + ' ' + raw : fallbackB,
      ideaId: ctx.best.ideaId,
      quoted: false,
    }
  }
  return { primary: fallbackA, alt: fallbackB, ideaId: null, quoted: false }
}

export const situations = [
  {
    id: 'shut-door',
    title: 'The Shut Door',
    genre: 'Comedy',
    setting: 'A narrow threshold off Cheapside',
    theme: 'How long can a man pretend he is not at home?',
    conflict: 'One knocks with business that will not wait; the other answers from behind the bolt.',
    tags: ['money', 'secret', 'comedy', 'folly'],
    cast: ['alice', 'constable'],
    defaults: {
      first: 'Player',
      second: 'Moneylender',
      matter: 'an unpaid reckoning',
      motive0: 'Force the door open and settle what is owed.',
      motive1: 'Keep the bolt drawn until the caller gives up.',
    },
    action: (c) => `${c.first} knocks at the bolted door of ${c.theSecond} to settle ${c.matter}.`,
    build(c) {
      const a = asideLine(
        c,
        `(to the yard) Never trust ${c.aSecond} who answers through a keyhole.`,
        `(aside) Mark how ${c.theSecond} speaks loudest when swearing nobody is within.`,
      )
      const b = bestLine(
        c,
        'Hear me plain:',
        `Open the latch, ${c.secondLow}, before the whole lane hears of ${c.theMatter}.`,
        `A bolted door will not hide ${c.theMatter} till noon.`,
      )
      const [twA, twB] = twistLine(
        c,
        'Hold — there is one turn left in this: ',
        'Wait! What if we turn the whole affair: ',
        `Take ${c.theMatter} through the hatch, then, and leave me my peace.`,
        `I am sliding ${c.theMatter} under the door — now take yourself off!`,
      )
      return [
        cue(0, `Come out, ${c.secondLow}. I can hear you holding your breath.`, `Unbolt the door, ${c.secondLow}. Your shadow moved beneath the sill.`, { ideaId: c.firstIdeaId }),
        cue(1, 'There is no one at home.', 'You knock at an empty house. Come back at Michaelmas.', { ideaId: c.secondIdeaId }),
        cue(0, 'Then who said so?', 'An empty house with a very familiar voice.'),
        cue(0, a[0], a[1], { ideaId: c.aside?.ideaId }),
        cue(1, `Speak through the wood, ${c.firstLow}. What brings you to my step?`, `Name your errand from the street, ${c.firstLow}, and keep your voice down.`),
        cue(0, `You know well enough. I have come about ${c.matter}.`, `No more riddles — this concerns ${c.matter}, and it will not wait.`, { ideaId: c.matterIdeaId }),
        cue(1, 'Steps back from the keyhole, then listens again.', 'Peers through the crack and thinks twice.', { gesture: 'double' }),
        cue(0, b.primary, b.alt, { ideaId: b.ideaId, quoted: b.quoted }),
        cue(1, twA, twB, { ideaId: c.twist?.ideaId }),
      ]
    },
  },
  {
    id: 'wager',
    title: 'The Wager',
    genre: 'Comedy',
    setting: 'A timbered tavern room near Paul’s',
    theme: 'What will a proud wit risk to prove itself right?',
    conflict: 'Two sharp tongues lay a wager neither can afford to lose.',
    tags: ['money', 'folly', 'drink', 'comedy', 'love'],
    cast: ['hal', 'alice'],
    defaults: {
      first: 'Gambler',
      second: 'Suitor',
      matter: 'a doubtful promise',
      motive0: 'Win the wager and expose the boast.',
      motive1: 'Carry off the bet without paying a groat.',
    },
    action: (c) => `${c.first} and ${c.second} lay a rash wager over ${c.matter}.`,
    build(c) {
      const a = asideLine(
        c,
        `(to the yard) Watch ${c.theSecond} count winnings before the dice have stopped.`,
        `(aside) Every tavern has ${c.aSecond} who bets the shirt off another man’s back.`,
      )
      const b = bestLine(
        c,
        'Take this for your answer:',
        `I lay my purse upon it, ${c.secondLow}: ${c.theMatter} will undo you before supper.`,
        `Name your stakes, ${c.secondLow}, and let ${c.theMatter} judge between us.`,
      )
      const [twA, twB] = twistLine(
        c,
        'Double the stakes on one condition: ',
        'Wait — change the terms of the wager: ',
        'Shake on it, then, and let the drawer be our witness.',
        'Done! And whoever loses pays for the whole bench.',
      )
      return [
        cue(0, `Sit down, ${c.secondLow}. Put your coin where your boasting is.`, `Hold, ${c.secondLow} — if you are so certain, lay a crown on the board.`, { ideaId: c.firstIdeaId }),
        cue(1, `Against ${c.aFirst}? That is taking silver from a child.`, `Gladly, ${c.firstLow}. I never refuse easy money.`, { ideaId: c.secondIdeaId }),
        cue(0, `Let the room hear what we wager on: it is ${c.matter}.`, `Be plain before the company. Our bet hangs upon ${c.matter}.`, { ideaId: c.matterIdeaId }),
        cue(1, `Nothing simpler. You will lose before the candle burns an inch.`, `I know how ${c.theMatter} ends better than you know your own pockets.`),
        cue(0, a[0], a[1], { ideaId: c.aside?.ideaId }),
        cue(1, 'Raises a cup with a careless shrug.', 'Laughs and turns out an empty palm.', { gesture: 'shrug' }),
        cue(0, `Wait till you hear the other half, ${c.secondLow}.`, `Do not spend my silver yet, ${c.secondLow}.`),
        cue(0, b.primary, b.alt, { ideaId: b.ideaId, quoted: b.quoted }),
        cue(1, twA, twB, { ideaId: c.twist?.ideaId }),
      ]
    },
  },
  {
    id: 'wrong-letter',
    title: 'The Wrong Letter',
    genre: 'Comedy',
    setting: 'A quiet cloister beside St Helen’s',
    theme: 'Whose secret is a letter once the wax is broken?',
    conflict: 'A folded paper lands in the wrong hand and names what should have stayed sealed.',
    tags: ['secret', 'love', 'family', 'comedy'],
    cast: ['bess', 'hal'],
    defaults: {
      first: 'Maid',
      second: 'Courtier',
      matter: 'a misdirected letter',
      motive0: 'Read the truth aloud before it can be hidden.',
      motive1: 'Recover the paper without confessing what it says.',
    },
    action: (c) => `${c.first} opens a folded paper about ${c.matter} before ${c.theSecond} can reclaim it.`,
    build(c) {
      const a = asideLine(
        c,
        `(to the yard) A guilty face always runs faster than the ink dries.`,
        `(aside) Mark how pale ${c.theSecond} grows at a single folded sheet.`,
      )
      const b = bestLine(
        c,
        'Read the very line yourself:',
        `It is written plain enough, ${c.secondLow}: none of us escapes ${c.theMatter}.`,
        `Here stands the truth in black ink, ${c.secondLow}, and no wax will seal it again.`,
      )
      const [twA, twB] = twistLine(
        c,
        'Wait — before I burn the sheet, hear this: ',
        'Fold it back, and turn the whole plot instead: ',
        'Give me the paper, and I will swear I never knew the hand.',
        'Keep your tongue still till vespers, and the letter is yours.',
      )
      return [
        cue(1, `Give me that paper, ${c.firstLow}. The carrier mistook the door.`, `Wait — do not break that seal! It was never meant for ${c.aFirst}.`, { ideaId: c.secondIdeaId }),
        cue(0, `Too late, ${c.secondLow}. The wax cracked of its own accord.`, `Why such haste? My name is half as plain on the cover as yours.`, { ideaId: c.firstIdeaId }),
        cue(1, 'Lunges for the folded sheet and stops short.', 'Reaches out in alarm, then checks the hand.', { gesture: 'double' }),
        cue(0, `No wonder you ran. Every line of it speaks of ${c.matter}.`, `Ah — so this is why your hand shakes. It is all about ${c.matter}.`, { ideaId: c.matterIdeaId }),
        cue(1, 'That is a forgery — or a jest — or meant for another parish!', 'Read no further! A man may be ruined by a careless scribe.'),
        cue(0, a[0], a[1], { ideaId: c.aside?.ideaId }),
        cue(0, `Listen to the part you underlined twice, ${c.secondLow}.`, `Shall I read the postscript to the lane, or only to you?`),
        cue(0, b.primary, b.alt, { ideaId: b.ideaId, quoted: b.quoted }),
        cue(1, twA, twB, { ideaId: c.twist?.ideaId }),
      ]
    },
  },
  {
    id: 'debt-called',
    title: 'The Reckoning',
    genre: 'Tragedy',
    setting: 'A counting-house at dusk',
    theme: 'What is a bond worth when mercy runs dry?',
    conflict: 'The hour of payment strikes and the surety is far heavier than coin.',
    tags: ['money', 'law', 'death', 'tragedy'],
    cast: ['burbage', 'constable'],
    defaults: {
      first: 'Creditor',
      second: 'Debtor',
      matter: 'a signed forfeit',
      motive0: 'Enforce the letter of the bond without relenting.',
      motive1: 'Buy one more night before ruin falls.',
    },
    action: (c) => `${c.first} calls in the bond from ${c.theSecond}, with ${c.matter} hanging in the balance.`,
    build(c) {
      const a = asideLine(
        c,
        `(to the yard) Count the shillings twice when ${c.aFirst} smiles at quarter day.`,
        `(aside) A bond looks small on paper until the day it asks for blood.`,
      )
      const b = bestLine(
        c,
        'Then take my last word on it:',
        `You may take my coat and my roof, ${c.firstLow}, yet ${c.theMatter} will weigh heavier on you than on me.`,
        `Exact the full bond if you will, ${c.firstLow}; time keeps a stricter ledger than yours.`,
      )
      const [twA, twB] = twistLine(
        c,
        'Stay your hand — there is another way through this: ',
        'Wait before you call the bailiff: ',
        'The hour has struck. Meet me before the magistrate at dawn.',
        'Lock the chest, then. Tomorrow the whole City will judge which of us owes more.',
      )
      return [
        cue(0, `The bell has gone six, ${c.secondLow}. Have you brought what you swore to bring?`, `Your day is spent, ${c.secondLow}. Lay the reckoning on the table.`, { ideaId: c.firstIdeaId }),
        cue(1, `Give me until Friday, ${c.firstLow}. My ship has not yet cleared the Pool.`, `You know I have not half of it tonight, ${c.firstLow}. Show some patience.`, { ideaId: c.secondIdeaId }),
        cue(0, `Patience pays no rent. Our bond stands upon ${c.matter}.`, `We made no bargain for patience. We bargained over ${c.matter}.`, { ideaId: c.matterIdeaId }),
        cue(1, `You smiled when I signed! You called it mere sport.`, `I trusted your word when the ink was wet, and now you bring the law.`),
        cue(1, a[0], a[1], { ideaId: c.aside?.ideaId }),
        cue(0, 'Strikes the table with an angry palm.', 'Raises a hand to cut off all pleading.', { gesture: 'angry' }),
        cue(0, `Enough of pleading. Answer me straight, ${c.secondLow}.`, `I did not come for tears. Speak your mind and have done.`),
        cue(1, b.primary, b.alt, { ideaId: b.ideaId, quoted: b.quoted }),
        cue(0, twA, twB, { ideaId: c.twist?.ideaId }),
      ]
    },
  },
  {
    id: 'stolen-ring',
    title: 'The Missing Token',
    genre: 'Comedy',
    setting: 'The sunlit yard of an inn on Bankside',
    theme: 'Can a lie outrun the proof on your own finger?',
    conflict: 'A missing keepsake reappears in the wrong place and demands an explanation.',
    tags: ['love', 'secret', 'money', 'comedy'],
    cast: ['alice', 'kit'],
    defaults: {
      first: 'Wife',
      second: 'Lover',
      matter: 'a pledged ring',
      motive0: 'Trap the culprit into confessing how the token went astray.',
      motive1: 'Invent a story nimble enough to escape disgrace.',
    },
    action: (c) => `${c.first} catches ${c.theSecond} red-handed in an affair involving ${c.matter}.`,
    build(c) {
      const a = asideLine(
        c,
        `(to the yard) Three excuses in one breath — that means all three are lies.`,
        `(aside) Watch how ${c.theSecond} hides the left hand behind the cloak.`,
      )
      const b = bestLine(
        c,
        'Hear the truth of it:',
        `Hide your hand as you please, ${c.secondLow} — ${c.theMatter} speaks louder than your oaths.`,
        `No oath mends what ${c.theMatter} has already betrayed.`,
      )
      const [twA, twB] = twistLine(
        c,
        'Wait — before you call the watch, turn it thus: ',
        'Hold! I have a better ending than a quarrel: ',
        'Keep the token till supper, then, and pray your story improves by dark.',
        'Hand it back before I tell your neighbours where it spent the night.',
      )
      return [
        cue(0, `Stand still, ${c.secondLow}. Do not slip your hand into your sleeve.`, `Hold there, ${c.secondLow}! What is that glinting against your cuff?`, { ideaId: c.firstIdeaId }),
        cue(1, `Nothing at all, ${c.firstLow} — only a brass button I found by the stairs.`, `Your eyes play tricks in the sun, ${c.firstLow}. I carry nothing of yours.`, { ideaId: c.secondIdeaId }),
        cue(0, `Do not trifle with me. We both know it touches ${c.matter}.`, `Save your breath — I traced it all the way from ${c.matter}.`, { ideaId: c.matterIdeaId }),
        cue(1, 'Stumbles half a step backward, trying to smile.', 'Trips over a loose stone and bows too low.', { gesture: 'stumble' }),
        cue(1, `If I tell you the honest truth, ${c.firstLow}, you will laugh at how innocent it was.`, `I was keeping it safe for you! Could a friend do less?`),
        cue(0, a[0], a[1], { ideaId: c.aside?.ideaId }),
        cue(0, `Go on, then. Let me hear the best line you can muster.`, `Say your piece, ${c.secondLow}, and make it worthy of the stage.`),
        cue(0, b.primary, b.alt, { ideaId: b.ideaId, quoted: b.quoted }),
        cue(1, twA, twB, { ideaId: c.twist?.ideaId }),
      ]
    },
  },
  {
    id: 'rivals-part',
    title: 'The Rival’s Part',
    genre: 'Comedy',
    setting: 'The tiring-house of the Rose before the trumpet',
    theme: 'Who truly owns a scene — the writer or the player who shouts loudest?',
    conflict: 'Two players quarrel over the lead speech moments before the curtain parts.',
    tags: ['theatre', 'folly', 'comedy', 'money'],
    cast: ['ned', 'hal'],
    defaults: {
      first: 'Player',
      second: 'Playwright',
      matter: 'a cut speech',
      motive0: 'Claim the showpiece line and win the yard.',
      motive1: 'Keep the scene from turning into sheer uproar.',
    },
    action: (c) => `${c.first} and ${c.second} wrangle backstage over how to play ${c.matter} before the yard.`,
    build(c) {
      const a = asideLine(
        c,
        `(to the yard) Give ${c.aSecond} three lines and they will demand a crown and a drum.`,
        `(aside) The groundlings paid a penny for a play, and they are getting two quarrels free.`,
      )
      const b = bestLine(
        c,
        'Try delivering this instead:',
        `Give me the line as it stands, ${c.secondLow} — the yard wants ${c.theMatter}, not a sermon.`,
        `Speak it clean and loud, ${c.secondLow}, and ${c.theMatter} will bring down the gallery.`,
      )
      const [twA, twB] = twistLine(
        c,
        'Wait — before the trumpet blows, change the play: ',
        'Hold the curtain! One last change to the script: ',
        'The trumpet sounds! Take your mark and do not swallow my cue.',
        'Out you go — if the yard throws apples, you may catch them yourself.',
      )
      return [
        cue(0, `You have cut my best entrance, ${c.secondLow}! What am I supposed to say to the yard?`, `Stop everything, ${c.secondLow}. Half my part is missing from this roll.`, { ideaId: c.firstIdeaId }),
        cue(1, `You roared through four pages yesterday, ${c.firstLow}. The gallery could not hear the thunder.`, `Keep your voice down, ${c.firstLow} — the yard is already full to the rails.`, { ideaId: c.secondIdeaId }),
        cue(0, `They did not pay their penny for whispers. They came for ${c.matter}!`, `Cut whatever you like, but leave in ${c.matter} or they will hiss us off.`, { ideaId: c.matterIdeaId }),
        cue(1, `Very well — play it with some grace, not like a bear at a stake.`, `Then speak it without tearing the rafters down.`),
        cue(0, 'Bows grandly to an empty bench as if it were the Queen.', 'Makes an extravagant bow toward the yard.', { gesture: 'bow' }),
        cue(1, a[0], a[1], { ideaId: c.aside?.ideaId }),
        cue(0, `Listen now, and tell me this will not hush the pit.`, `Stand aside and hear how it rings on the boards.`),
        cue(0, b.primary, b.alt, { ideaId: b.ideaId, quoted: b.quoted }),
        cue(1, twA, twB, { ideaId: c.twist?.ideaId }),
      ]
    },
  },
  {
    id: 'broken-vow',
    title: 'The Broken Vow',
    genre: 'Tragedy',
    setting: 'Under the yew tree at dusk',
    theme: 'Can love survive what one of them swore to forget?',
    conflict: 'An old vow returns between two people who can neither mend it nor walk away.',
    tags: ['love', 'family', 'death', 'tragedy'],
    cast: ['anne', 'burbage'],
    defaults: {
      first: 'Lover',
      second: 'Bride',
      matter: 'a broken oath',
      motive0: 'Demand the truth behind the betrayal.',
      motive1: 'Defend a hard choice made out of necessity.',
    },
    action: (c) => `${c.first} confronts ${c.theSecond} at twilight over ${c.matter}.`,
    build(c) {
      const a = asideLine(
        c,
        `(to the yard) How lightly a vow sounds in the mouth of one who means to keep it no longer.`,
        `(aside) Every broken promise begins with someone saying it was for the best.`,
      )
      const b = bestLine(
        c,
        'Remember this much:',
        `Speak plainly, ${c.secondLow}: if ${c.theMatter} means nothing now, then neither did our summer.`,
        `Let ${c.theMatter} stand between us, then, until one of us learns to forget.`,
      )
      const [twA, twB] = twistLine(
        c,
        'No — before night closes in, turn our fate: ',
        'Wait — there is still one way to rewrite this parting: ',
        'Then take your hand back, and leave me to the dark.',
        'Go, before the bell rings us apart for good.',
      )
      return [
        cue(0, `You passed me in the street without turning your head, ${c.secondLow}.`, `I waited by the wall until the light went, ${c.secondLow}.`, { ideaId: c.firstIdeaId }),
        cue(1, `It was kinder not to stop, ${c.firstLow}. Too many eyes watch this lane.`, `Do not speak so loud, ${c.firstLow}. What was between us belongs to last year.`, { ideaId: c.secondIdeaId }),
        cue(0, `Last year? Have you forgotten what we swore over ${c.matter}?`, `You cannot bury it so easily. Everything turned upon ${c.matter}.`, { ideaId: c.matterIdeaId }),
        cue(1, `I have not forgotten. I only learned what it costs to keep a vow in this city.`, `We were younger then, and thought words could hold back the tide.`),
        cue(0, 'Stands still in disbelief for a long beat.', 'Holds silent, looking closely into the other’s face.', { gesture: 'silent' }),
        cue(0, a[0], a[1], { ideaId: c.aside?.ideaId }),
        cue(1, `Say what you came to say, ${c.firstLow}, and spare neither of us.`, `If you mean to curse me, ${c.firstLow}, do it before the watch passes.`),
        cue(0, b.primary, b.alt, { ideaId: b.ideaId, quoted: b.quoted }),
        cue(1, twA, twB, { ideaId: c.twist?.ideaId }),
      ]
    },
  },
  {
    id: 'jealous-watch',
    title: 'The Watch at Midnight',
    genre: 'Tragedy',
    setting: 'A lantern-lit lane after curfew',
    theme: 'Who is more dangerous in the dark — the suspect or the one who watches?',
    conflict: 'A midnight challenge turns suspicion into proof neither can take back.',
    tags: ['secret', 'night', 'love', 'law', 'tragedy'],
    cast: ['constable', 'kit'],
    defaults: {
      first: 'Jealous husband',
      second: 'Spy',
      matter: 'a whispered rumour',
      motive0: 'Catch the intruder in the act and force a confession.',
      motive1: 'Slip past the lantern without naming who sent them.',
    },
    action: (c) => `After curfew, ${c.first} halts ${c.theSecond} in the dark to uncover ${c.matter}.`,
    build(c) {
      const a = asideLine(
        c,
        `(to the yard) At midnight every shadow looks guilty to the man who holds the lantern.`,
        `(aside) Nothing feeds suspicion like an honest question answered half a beat too late.`,
      )
      const b = bestLine(
        c,
        'Hear what the dark teaches:',
        `Do not swear innocence in the dark, ${c.secondLow}; ${c.theMatter} has already reached my ear.`,
        `Stand in the lantern light, ${c.secondLow}, and answer for ${c.theMatter}.`,
      )
      const [twA, twB] = twistLine(
        c,
        'Wait — lower your weapon and hear a sharper turn: ',
        'Hold your hand! Before you cry treason, consider this: ',
        'Pass on, then — yet I shall remember your step in the dark.',
        'Put out the lantern. Dawn will show who was truly watched tonight.',
      )
      return [
        cue(0, `Who goes there? Halt, ${c.secondLow}, and show your face to the lantern!`, `Stand! No honest soul walks this alley at this hour, ${c.secondLow}.`, { ideaId: c.firstIdeaId }),
        cue(1, `Lower that light, ${c.firstLow}. You will wake every window in the ward.`, `I walk the Queen’s street as freely as ${c.aFirst}, though the hour be late.`, { ideaId: c.secondIdeaId }),
        cue(0, `Do not play innocent with me. I have waited two hours to learn of ${c.matter}.`, `Your cloak smells of haste. Tell me straight what you know of ${c.matter}.`, { ideaId: c.matterIdeaId }),
        cue(1, `Whoever whispered in your ear meant to make a fool of you.`, `You see plots in every doorway, ${c.firstLow}.`),
        cue(0, a[0], a[1], { ideaId: c.aside?.ideaId }),
        cue(0, 'Raises a hand sharply to bar the lane.', 'Steps forward in sudden anger, blocking the path.', { gesture: 'angry' }),
        cue(1, `Then judge me by daylight, not by shadows.`, `Say your worst, ${c.firstLow}, and let me pass.`),
        cue(0, b.primary, b.alt, { ideaId: b.ideaId, quoted: b.quoted }),
        cue(1, twA, twB, { ideaId: c.twist?.ideaId }),
      ]
    },
  },
  {
    id: 'borrowed-crown',
    title: 'The Borrowed Crown',
    genre: 'History',
    setting: 'A cold antechamber outside the council door',
    theme: 'Does power belong to the title or to the hand that dares take it?',
    conflict: 'While the true ruler is absent, two figures weigh a dangerous bid for command.',
    tags: ['king', 'war', 'law', 'death', 'history'],
    cast: ['burbage', 'kit'],
    defaults: {
      first: 'Old counsellor',
      second: 'Prince',
      matter: 'a disputed crown',
      motive0: 'Test whether the other has the nerve to seize the hour.',
      motive1: 'Weigh ambition against the price of treason.',
    },
    action: (c) => `Outside the council chamber, ${c.first} tempts ${c.theSecond} with ${c.matter}.`,
    build(c) {
      const a = asideLine(
        c,
        `(to the yard) A throne looks soft only to those who have never sat upon its thorns.`,
        `(aside) Mark how ${c.theSecond} glances twice at the council door.`,
      )
      const b = bestLine(
        c,
        'Weigh these words before you cross the threshold:',
        `Who reaches for ${c.theMatter}, ${c.secondLow}, must never let his hand tremble.`,
        `Take ${c.theMatter} tonight if you dare, ${c.secondLow}, for tomorrow another will wear it.`,
      )
      const [twA, twB] = twistLine(
        c,
        'Yet wait — reshape the chronicle before we enter: ',
        'Hold the council door! One twist alters the whole reign: ',
        'The lords are rising. Step inside and let England see your face.',
        'Put on a calm brow, then — the chamber door is opening.',
      )
      return [
        cue(0, `The chamber is half empty, ${c.secondLow}, and the seal lies unattended on the velvet.`, `Speak softly, ${c.secondLow}. The lords wait inside for someone to command them.`, { ideaId: c.firstIdeaId }),
        cue(1, `That is dangerous talk for ${c.aFirst}, even in a whisper.`, `Careful, ${c.firstLow}. Walls at court have longer ears than corridors.`, { ideaId: c.secondIdeaId }),
        cue(0, `Danger is already at our boots. The whole realm hangs upon ${c.matter}.`, `Pretend blindness if you will, yet every lord in London mutters of ${c.matter}.`, { ideaId: c.matterIdeaId }),
        cue(1, 'Glances toward the council door, then back in sudden unease.', 'Looks once at the closed door, then checks the hall.', { gesture: 'double' }),
        cue(0, a[0], a[1], { ideaId: c.aside?.ideaId }),
        cue(1, `And if I reach out and take it, what becomes of honour?`, `A man may climb too quickly and find no stair behind him.`),
        cue(0, `Honour is written by whoever holds the pen tomorrow, ${c.secondLow}.`, `Listen to the silence beyond that door — it is waiting for your voice.`),
        cue(1, b.primary, b.alt, { ideaId: b.ideaId, quoted: b.quoted }),
        cue(0, twA, twB, { ideaId: c.twist?.ideaId }),
      ]
    },
  },
  {
    id: 'disguised-messenger',
    title: 'The Borrowed Cloak',
    genre: 'Comedy',
    setting: 'A garden gate at the edge of the City',
    theme: 'How well does a disguise hold when the voice gives it away?',
    conflict: 'One arrives in borrowed clothes to test the other — who saw through the trick at once.',
    tags: ['secret', 'love', 'king', 'comedy', 'nature'],
    cast: ['bess', 'ned'],
    defaults: {
      first: 'Lady',
      second: 'Servant',
      matter: 'a secret errand',
      motive0: 'Lead the disguised visitor into betraying themselves.',
      motive1: 'Deliver the message without dropping the mask.',
    },
    action: (c) => `${c.second} arrives in disguise with word of ${c.matter}, while ${c.theFirst} plays along.`,
    build(c) {
      const a = asideLine(
        c,
        `(to the yard) A new hat and a deeper voice, yet the same old walk.`,
        `(aside) Never tell a disguised messenger you know them until they have told you everything.`,
      )
      const b = bestLine(
        c,
        'Now drop the cloak and hear me:',
        `Pull down your collar, ${c.secondLow} — I knew your voice before you named ${c.theMatter}.`,
        `A fine disguise, ${c.secondLow}, though ${c.theMatter} gave you away in the first breath.`,
      )
      const [twA, twB] = twistLine(
        c,
        'Wait — keep the cloak on a moment longer: ',
        'Before you laugh, let us turn the trick further: ',
        'Come inside out of the wind, then, and leave your false beard at the gate.',
        'You have earned your supper for the impudence alone — step in.',
      )
      return [
        cue(1, `Good day to you, ${c.firstLow}. I come from afar with urgent news.`, `By your leave, ${c.firstLow} — a stranger begs a word at your gate.`, { ideaId: c.secondIdeaId }),
        cue(0, `A stranger with a wonderfully familiar cloak. Speak on.`, `Welcome, good traveller! You wear your hat uncommonly low for October.`, { ideaId: c.firstIdeaId }),
        cue(1, `I am sent in strict haste to warn you concerning ${c.matter}.`, `My master bade me tell none but you the truth of ${c.matter}.`, { ideaId: c.matterIdeaId }),
        cue(0, `Indeed? And does your master also borrow your boots?`, `How grave! Tell me, does your master speak with your very cough?`),
        cue(1, 'Tugs the cloak awkwardly and shrugs.', 'Clears the throat and tries a deeper stance.', { gesture: 'shrug' }),
        cue(0, a[0], a[1], { ideaId: c.aside?.ideaId }),
        cue(1, `I swear by my beard I never set foot in this parish before!`, `Mock a poor messenger if you will, yet my errand is earnest.`),
        cue(0, b.primary, b.alt, { ideaId: b.ideaId, quoted: b.quoted }),
        cue(1, twA, twB, { ideaId: c.twist?.ideaId }),
      ]
    },
  },
  {
    id: 'lost-will',
    title: 'The Unsealed Will',
    genre: 'Tragedy',
    setting: 'A dim parlour with a locked iron chest',
    theme: 'When the dead leave two papers, which voice do the living obey?',
    conflict: 'Two claimants meet over an inheritance and suspect each other of tampering with the seal.',
    tags: ['family', 'money', 'death', 'law', 'tragedy'],
    cast: ['anne', 'constable'],
    defaults: {
      first: 'Heir',
      second: 'Uncle',
      matter: 'a rich man’s will',
      motive0: 'Prove the rightful claim before the chest is emptied.',
      motive1: 'Keep control of the estate by law or cunning.',
    },
    action: (c) => `${c.first} and ${c.second} stand over a locked chest, disputing ${c.matter}.`,
    build(c) {
      const a = asideLine(
        c,
        `(to the yard) How swiftly mourning turns to arithmetic when the key comes out.`,
        `(aside) Nothing sharpens a kinsman’s memory like an iron chest.`,
      )
      const b = bestLine(
        c,
        'Let this be read into the record:',
        `Keep the key if you must, ${c.secondLow}, yet ${c.theMatter} will outlive your scheming.`,
        `No locked chest hides the truth of ${c.theMatter} for long, ${c.secondLow}.`,
      )
      const [twA, twB] = twistLine(
        c,
        'Stay — read the last clause again, and turn it: ',
        'Wait before we break the lock: ',
        'Call the clerk, then, and let both papers be read in open day.',
        'Lay the key on the table. Neither of us leaves this parlour until the truth is read.',
      )
      return [
        cue(0, `Why is the wax on this parchment still soft, ${c.secondLow}?`, `Put down that key, ${c.secondLow}. The ink on your paper has scarcely dried.`, { ideaId: c.firstIdeaId }),
        cue(1, `Careful what you accuse me of, ${c.firstLow}. Grief makes the eyes wild.`, `I hold the lawful seal, ${c.firstLow}, whatever tales you tell the servants.`, { ideaId: c.secondIdeaId }),
        cue(0, `We were promised an honest reckoning of ${c.matter}.`, `Every soul in this house knows what was settled concerning ${c.matter}.`, { ideaId: c.matterIdeaId }),
        cue(1, `The dead change their minds before the last breath, and leave it to the wise to keep order.`, `Promises spoken by a fireside are not law in Westminster.`),
        cue(0, a[0], a[1], { ideaId: c.aside?.ideaId }),
        cue(1, 'Sets a hand firmly over the chest and glares.', 'Raises a hand in cold anger.', { gesture: 'angry' }),
        cue(0, `Then look me in the eye, ${c.secondLow}, and hear what stays in memory.`, `Swear it aloud before this room, if your tongue will let you.`),
        cue(0, b.primary, b.alt, { ideaId: b.ideaId, quoted: b.quoted }),
        cue(1, twA, twB, { ideaId: c.twist?.ideaId }),
      ]
    },
  },
  {
    id: 'overheard-boast',
    title: 'Behind the Arras',
    genre: 'History',
    setting: 'A gallery hung with faded tapestries',
    theme: 'How tall does a boaster stand when his audience steps into view?',
    conflict: 'One steps out from behind the hanging having heard every proud word the other spoke.',
    tags: ['war', 'king', 'folly', 'theatre', 'history'],
    cast: ['hal', 'burbage'],
    defaults: {
      first: 'Soldier',
      second: 'Lord',
      matter: 'a rash boast',
      motive0: 'Hold the boaster to every word spoken in private.',
      motive1: 'Turn an exposed brag into dignity before all is lost.',
    },
    action: (c) => `${c.first} steps from behind the arras after hearing ${c.theSecond} boast about ${c.matter}.`,
    build(c) {
      const a = asideLine(
        c,
        `(to the yard) A man is always ten feet tall until the listener walks out from behind the curtain.`,
        `(aside) Watch how quickly thunder turns into polite coughing.`,
      )
      const b = bestLine(
        c,
        'Repeat your own bold words now:',
        `Say it again to my face, ${c.secondLow}: what did you swear concerning ${c.theMatter}?`,
        `Your tongue ran briskly on ${c.theMatter}, ${c.secondLow} — let your courage keep pace with it.`,
      )
      const [twA, twB] = twistLine(
        c,
        'Hold — instead of drawing steel, take this turn: ',
        'Wait — let us give this gallery a stranger ending: ',
        'A fair hit. Let us settle it in the open yard where all may watch.',
        'Well caught, then — pour two cups, and I will tell you what I meant to say.',
      )
      return [
        cue(1, `Had they left the matter to me, I would have settled ${c.matter} before breakfast!`, `Let them whisper as they please — none here dare match me over ${c.matter}.`, { ideaId: c.matterIdeaId }),
        cue(0, `A stirring speech, ${c.secondLow}. Pray go on — the curtain was listening.`, `Bravo, ${c.secondLow}! I heard every syllable from behind the arras.`, { ideaId: c.firstIdeaId }),
        cue(1, 'Spins round, stares once, then stares again.', 'Starts back in shock and checks the hanging behind him.', { gesture: 'double' }),
        cue(1, `What business has ${c.aFirst} eavesdropping in my gallery?`, `A shabby trick, ${c.firstLow}, to hide behind cloth like a rat!`, { ideaId: c.secondIdeaId }),
        cue(0, a[0], a[1], { ideaId: c.aside?.ideaId }),
        cue(1, `I spoke in jest — any man of wit knows hyperbole when he hears it.`, `Words tossed to an empty room are no oath before witnesses.`),
        cue(0, `The room was not empty, ${c.secondLow}. And I have a sharp memory.`, `Then prove your wit now, while you have an audience of one.`),
        cue(0, b.primary, b.alt, { ideaId: b.ideaId, quoted: b.quoted }),
        cue(1, twA, twB, { ideaId: c.twist?.ideaId }),
      ]
    },
  },
]
