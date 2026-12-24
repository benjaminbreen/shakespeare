// Everyone Will speaks to here is invented. Keep the date of an event
// separate from the day the player happens to reach the door.
import { clock } from '../world/clock.js'
import { octoberEvening, serviceAt } from './day.js'
import { streetSound } from '../sound.js'

const calendar = 'https://folgerpedia.folger.edu/images/1/1a/ECDbD_1593.pdf#page='
const folger = 'Marion E. Colthorpe · The Elizabethan Court Day by Day'
const gallery = 'https://historicengland.org.uk/listing/the-list/list-entry/1006996'

export function errands(game, state, staff, windsor, save, swing) {
  const { display, close, say } = game
  const finish = (message) => {
    close()
    save()
    say(message)
  }
  function speak(g, role, line, choices = []) {
    g.focus = staff[role]
    display(
      role === 'usher' && !state.doors.service ? 'evidence' : 'speech',
      g.focus.trade,
      g.focus.name,
      '<p>“' + line + '”</p>',
      [...choices, ['Take leave', close]],
    )
  }
  function dress() {
    const buttons = []
    if (!windsor && state.pan === 'stand')
      buttons.push([
        'Take the coat and the smoking pan',
        () => {
          state.pan = 'carried'
          state.coat = true
          finish('Across the court, through the screen. Look for the hearth.')
        },
      ])
    buttons.push([
      state.coat ? 'Put the coat back' : 'Borrow the coat',
      () => {
        state.coat = !state.coat
        finish(state.coat ? 'A little short in the sleeve.' : 'In your own clothes again.')
      },
    ])
    if (state.pan === 'carried')
      buttons.push([
        'Return the pan',
        () => {
          state.pan = 'stand'
          finish('The coals are still live.')
        },
      ])
    display(
      'evidence',
      windsor ? 'Servants’ lodging' : 'Crosby Place',
      'A coat on a peg',
      windsor
        ? '<p>There is a loose blue thread at the cuff. The same thread binds the linen on the chest.</p>'
        : '<p>The lining smells of rosemary. A scrap pinned inside reads “For the hall. See the coals safe in the chimney.”</p>',
      [...buttons, ['Leave it', close]],
    )
  }
  function porter(g) {
    if (!windsor) {
      if (state.coat) state.porterSaw = staff.porter.name
      save()
      return speak(
        g,
        'porter',
        state.porterSaw === staff.porter.name
          ? 'You were a little taller when I let you in. Come, whose coat is that?'
          : 'Our perfumer’s man is gone to dinner. He hath left his coat within the gate, there by the pan. Will you have his wages too?',
        [
          [
            'Which way to the hall?',
            () =>
              speak(
                g,
                'porter',
                'Straight on, and turn to the left through the screen. The chimney is on your right hand, over against the great bay.',
              ),
          ],
          [
            'Who else has come?',
            () =>
              speak(g, 'porter', 'Two with a letter between them. One asked for ink, the other for a light.'),
          ],
        ],
      )
    }
    const choices = [
      [
        'Ask for a bed',
        () =>
          speak(
            g,
            'porter',
            'The harbinger must first allow it. Ask in the lodging on the east side for the man that lies in the town.',
          ),
      ],
      [
        'Ask about the order against plague',
        () =>
          game.record({
            subject: 'Lodging near the court',
            text: 'On 15 September 1593 a proclamation restricted the taking of lodgers within five miles of Windsor. The harbingers had to approve. The names on our lodging list are inventions.',
            url: calendar + '30',
            credit: folger,
          }),
      ],
    ]
    if (state.list && clock.minutes < octoberEvening) {
      const wait = octoberEvening - clock.minutes
      const days = Math.floor(wait / 1440),
        hours = Math.floor((wait % 1440) / 60)
      choices.push([
        'Take lodgings until 13 October, 6 pm · ' +
          (days ? days + 'd ' : '') +
          hours +
          'h ' +
          (wait % 60) +
          'm',
        () => {
          clock.spend(wait)
          state.admitted = false
          state.coat = false
          state.service = false
          state.linen = 'stand'
          state.doors.closet = state.doors.service = state.doors.presence = false
          game.remember()
          finish('Saturday evening · A muddy horse has been brought in alone.')
        },
      ])
    }
    speak(
      g,
      'porter',
      state.list
        ? 'The harbinger hath allowed you the other half of Hugh’s bed. Have a care of his feet.'
        : 'Up with the linen? The women keep it in the east range. The stair is over against it, across the court.',
      choices,
    )
  }
  function keeper(g) {
    if (windsor && state.linen === 'returned')
      return speak(g, 'keeper', 'Your tally is clear. The coat goes back on its peg.')
    if (windsor && state.linen === 'foul')
      return speak(g, 'keeper', 'Lay it down. Two sheets. A towel. And what did you pick up besides?', [
        [
          'Give back the bundle. Keep their counsel.',
          () => {
            state.linen = 'returned'
            state.silence = true
            finish('“You will do well here. Your eyes are open, and your mouth is shut.”')
          },
        ],
        ...(state.heard['answer-1'] || state.heard['bed-1']
          ? [
              [
                'Give her the bundle and repeat the last thing you heard.',
                () => {
                  state.linen = 'returned'
                  state.silence = false
                  save()
                  speak(
                    g,
                    'keeper',
                    state.heard['answer-1']
                      ? 'She may give Mr Bacon the place, or she may keep him a year waiting. Who will tell me what is become of my napkin?'
                      : 'Across the door, was it? Then I know how he took cold in his back.',
                  )
                },
              ],
            ]
          : []),
      ])
    if (windsor)
      return speak(
        g,
        'keeper',
        state.linen === 'delivered'
          ? 'What, come again so soon? You have left the linen with Nicholas, I hope.'
          : 'Two fine sheets and a towel. Count them yourself. There was a napkin wanting last Tuesday, and I paid for it.',
        [
          [
            'Who will take them?',
            () =>
              speak(
                g,
                'keeper',
                'Nicholas. Turn left at the stair head. He knows Hugh’s coat, but he will ask you where you lie. Read the paper beside the bed.',
              ),
          ],
        ],
      )
    const job = state.coat && (state.pan === 'carried' || state.pan === 'hearth')
    const recognised = state.keeperSaw
    state.keeperSaw = true
    save()
    if (state.trusted)
      return speak(g, 'keeper', 'Once is enough. I would have the hall smell sweet, and not the whole parish.')
    speak(
      g,
      'keeper',
      recognised
        ? 'I know you, sir, though I like the coat. What are you come for this time?'
        : 'My man hath a scar above his eye. What business have you in his coat, or out of it?',
      [
        [
          'Relief for the perfumer. To sweeten the hall.',
          () => {
            if (!job) return speak(g, 'keeper', 'Then fetch his coat and his pan. You left both at the gate.')
            state.trusted = true
            finish('“The coals in the chimney, look you. Leave the gentlemen to their business.”')
          },
        ],
        [
          'A letter for the great chamber.',
          () =>
            speak(
              g,
              'keeper',
              'Go about with it by the Close. And if you burn my stair, I shall know who did it.',
            ),
        ],
      ],
    )
  }
  function service(g, door) {
    if (state.service || (state.admitted && state.linen !== 'carried')) return swing(door)
    const ready = state.coat && state.linen === 'carried'
    if (!ready)
      return speak(
        g,
        'usher',
        state.linen === 'carried'
          ? 'The bundle is well enough. Fetch the coat that belongs to it. I’ll answer for no strangers.'
          : 'I can take the linen here. The linen, friend. Go down again and ask Mistress Kent.',
      )
    const choices = [
      [
        'In the castle, beside the other men.',
        () => {
          state.caught = true
          save()
          speak(g, 'usher', 'I filled that chamber myself. Look again at the paper by the bed.')
        },
      ],
    ]
    if (state.list)
      choices.unshift([
        'Hugh’s fellow. We lie in town, over the cooper’s.',
        () => {
          state.linen = 'delivered'
          state.admitted = true
          state.service = true
          swing(door)
          finish('“Leave it with me. Go through to the gallery and bring back the foul.”')
        },
      ])
    speak(
      g,
      'usher',
      state.caught
        ? 'What, again? Let me have a plain answer this time. Where do you lie?'
        : 'Whose fellow are you, and where do you lie?',
      choices,
    )
  }
  function presence(g, door) {
    if (state.admitted) return swing(door)
    const choices = []
    if (state.marks?.seal && state.linen !== 'carried')
      choices.push([
        'Finch sent me back. There’s a fault in the seal.',
        () =>
          display(
            'evidence',
            'At the stair head',
            'The voice comes nearer',
            '<p>“If you saw it, tell me. Which way do the horns of the moon point?”</p>',
            [
              ['To the left.', () => finish('“That’s the ring, man. You never saw the wax.”')],
              [
                'To the right.',
                () => {
                  state.admitted = true
                  swing(door)
                  finish('“Go in, then. Tell Mr Hales to seal his own letters.”')
                },
              ],
              ['Withdraw', close],
            ],
          ),
      ])
    if (state.goodWord)
      choices.push([
        'Name the person who vouched for you.',
        () => {
          state.admitted = true
          swing(door)
          finish('“I know that hand. You may go in.”')
        },
      ])
    if (state.list && !state.coat && state.linen !== 'carried')
      choices.push([
        'I wait upon Barnaby. He sent for me from town.',
        () => {
          state.admitted = true
          swing(door)
          finish('“Stand by the gallery door until he comes.”')
        },
      ])
    choices.push(['Go back', close])
    display(
      'evidence',
      'At the stair head',
      'A voice at the door',
      state.coat || state.linen === 'carried'
        ? '<p>“Tradesmen to the other door. Turn about.”</p>'
        : '<p>“Whom do you wait upon?”</p><p>A gentleman’s man has a bed in the lodging below. His name would serve.</p>',
      choices,
    )
  }
  function paper() {
    streetSound('paper', 1, 0)
    state.list = true
    save()
    display(
      'evidence',
      'Windsor · A lodging list',
      'Three places to sleep',
      '<p><i>Barnaby</i> &nbsp; A gentleman’s man. Half a bed here. His fellow to wait on him at the gallery.</p>' +
        '<p><i>Hugh</i> &nbsp; Linen. In town over the cooper’s. One more allowed.</p>' +
        '<p><i>Nicholas</i> &nbsp; On duty. A pallet within. To be taken up by daylight.</p>',
      [
        ['Fold the paper', close],
        [
          'Ask how the list was made',
          () =>
            game.record({
              subject: 'Who slept inside?',
              text: 'Burghley proposed recording where attendants lodged in August 1593. Essex paid for his servants to lodge in Windsor. This paper and its three men are imagined.',
              url: calendar + '26',
              credit: folger,
            }),
        ],
      ],
    )
  }
  function closet(g) {
    const begun = serviceAt(clock.minutes).key === 'translation'
    const line = begun
      ? 'A woman reads the Latin twice. The pen waits for her English.'
      : 'A pen rests across a clean sheet. There is ink on the feather where a hand has turned it.'
    display(
      'evidence',
      'Windsor · A writing closet',
      begun ? 'Boethius' : 'A clean sheet',
      '<p>' + line + '</p>',
      [
        [
          'Look closely at the miniature',
          () => {
            g.focus = { view: [-15.38, 5.39, 4.35], focus: [-15.38, 5.199, 4.83] }
            display(
              'object',
              'A limning in a case',
              'Elizabeth',
              '<p>A face the size of a coin. The case can shut over it at a touch.</p><div class="notes"><a href="https://www.vam.ac.uk/articles/nicholas-hilliard-an-introduction" target="_blank" rel="noopener noreferrer">An imagined likeness · V&amp;A on Hilliard ↗</a></div>',
              [['Close the case', close]],
            )
          },
        ],
        [
          'Keep the observation',
          () => {
            g.writing.houseEntry({
              id: 'windsor-closet-' + begun,
              kind: 'observation',
              title: begun ? 'The translation' : 'A clean sheet',
              text: line,
              place: 'Windsor',
              tags: ['pen', 'court'],
              source: 'Imagined scene in a conjectural room',
            })
            close()
          },
        ],
        [
          'Read the evidence',
          () =>
            game.record({
              subject: 'The Queen at work',
              text: 'Windebank dates the start of Elizabeth’s translation of Boethius at Windsor to 10 October. The room and the words heard here are invented. The Royal Closet at St George’s Chapel was a different place.',
              url: calendar + '34',
              credit: folger,
            }),
        ],
        ['Withdraw', close],
      ],
    )
  }
  return {
    dress,
    porter,
    keeper,
    service,
    presence,
    paper,
    closet,
    linen() {
      state.linen = state.linen === 'stand' ? 'carried' : 'stand'
      streetSound('bump', 1, 0)
      finish(
        state.linen === 'carried'
          ? 'Two sheets and a towel · Cross the court to the stair.'
          : 'Counted and laid back.',
      )
    },
    washing() {
      state.linen = 'foul'
      streetSound('bump', 1, 0)
      finish('Two sheets and a towel. Take them back to Mistress Kent.')
    },
    pan() {
      state.pan = state.pan === 'carried' ? 'hearth' : 'carried'
      finish(
        state.pan === 'hearth'
          ? 'The coals are safe. One end of the hanging stirs.'
          : 'Smouldering rosemary. The smoke rises above your head.',
      )
    },
    guest(g) {
      speak(
        g,
        'guest',
        state.service
          ? 'You have your errand. Keep to the wall.'
          : 'My fellow hath a wart by his nose. Will you have one of those too?',
        [
          [
            'What are they waiting for?',
            () =>
              speak(
                g,
                'guest',
                clock.minutes >= octoberEvening
                  ? 'A word from her Majesty. One will have it that she gave her consent, and the other will have it that she did not.'
                  : 'A place. There are more men at court than there are places. That is why we stand.',
              ),
          ],
        ],
      )
    },
    chamberer(g) {
      speak(
        g,
        'chamberer',
        state.service
          ? 'The foul linen is in the last window bay, past the chimney. Go by the chair, and keep to the left hand for the gallery. The first door on your left is the closet. Be quick.'
          : 'Carry your linen to Nicholas. I cannot answer for a stranger in the closet.',
      )
    },
    watch(g) {
      speak(
        g,
        'watch',
        windsor
          ? 'We walk the gallery in turns. When I come to the chimney, the light of the windows is all in my eyes.'
          : 'Through the little door by the bay, and over the court again. So you need not pass Mistress Agnes twice.',
      )
    },
    answer(g) {
      const line = windsor
        ? clock.minutes >= octoberEvening
          ? 'Print the one answer on the one side, and the other on the back, and you shall be right which way soever it fall.'
          : 'Laugh, sir. You never lay across the door of a man that had the stone.'
        : state.exposed
          ? 'You might as well have been at table with us. Your nose was there.'
          : 'You have the words. Let us see you prove I spoke them.'
      speak(g, 'clerk', line, [
        [
          'Keep that line',
          () => {
            g.writing.keep('A clerk', line, 'voice', true)
            finish('The clerk looks away.')
          },
        ],
        ...(windsor && clock.minutes >= octoberEvening
          ? [
              [
                'Read the court record',
                () =>
                  game.record({
                    subject: 'Saturday evening, 13 October',
                    text: 'Essex pressed Elizabeth to make Francis Bacon Attorney General. He described their conversation in a letter to Anthony Bacon endorsed 19 October. The room, the two listeners and what they say here are inventions.',
                    url: calendar + '34',
                    credit: folger,
                  }),
              ],
            ]
          : []),
      ])
    },
    bedding() {
      game.record({
        subject: 'The night watch',
        text: 'A rolled mattress takes up little space by day. A pallet spread at night leaves just enough room to pass. The arrangement here draws on a noble household’s rules from 1595. The owner and position of this bed are invented.',
        url: 'https://elizabethan.org/book-of-orders-and-rules/A-Book-of-Orders-and-Rules-by-Anthony-Viscount-Montague-1595.pdf#page=36',
        credit: 'Viscount Montague · Orders and Rules, pp. 36–37',
      })
    },
    lodging() {
      display(
        'evidence',
        'North lodging',
        'Two beds, one pair of shoes',
        '<p>One pair stands between the beds, toes towards the door. Whoever goes out first will have dry feet.</p><p>From the passage outside you can go straight to the Close. The door opposite leads to the parlour.</p>',
        [['Return', close]],
      )
    },
    kitchen() {
      display(
        'evidence',
        'Kitchen · Crosby Place',
        'Hot coals',
        '<p>“Mind how you lay the rosemary. A little on the coals makes the hall sweet. A handful brings the roof down coughing.”</p>',
        [
          ['Where does the perfumer hide?', jobsHistory],
          ['Return', close],
        ],
      )
    },
    history: jobsHistory,
  }
  function jobsHistory() {
    game.record(
      windsor
        ? {
            subject: 'The gallery at Windsor',
            text: 'The surviving chimneypiece is dated 1583. The gallery looked north. The hanging, the doors and the people in the room are conjectures.',
            url: gallery,
            credit: 'Historic England · Windsor Castle',
          }
        : {
            subject: 'A place to listen',
            text: 'In Much Ado About Nothing Borachio says he was smoking a musty room when he slipped behind the arras. The later play suggests the trick. No record puts Will here.',
            url: 'https://www.folger.edu/explore/shakespeares-works/much-ado-about-nothing/read/1/3/',
            credit: 'Folger Shakespeare Library · Much Ado, 1.3',
          },
    )
  }
}
