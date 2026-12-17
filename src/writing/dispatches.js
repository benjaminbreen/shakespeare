// Source dates, not an assertion that the report was in circulation in London.
// A notice retains its own date on subsequent days. Page numbers are PDF pages.
const entries = [
  [
    0,
    32,
    'A scrivener in Essex',
    'At Aveley, Wilfred Lutey is accused of calling the Queen’s men in the Low Countries rebels against their true king, the King of Spain.',
    'Essex assizes · Lutey was acquitted',
  ],
  [
    4,
    32,
    'A passage from Dover',
    'Storms have driven the Vidame de Chartres ashore in Kent. The French envoy has at last put to sea again, this time from Dover.',
    'Gorges to Cecil and editorial note',
  ],
  [
    6,
    32,
    'The Queen defends an envoy',
    'Elizabeth writes to Henri IV in defence of de Mouy. None, she says, could have pleaded more earnestly for aid for France.',
    'Elizabeth to Henri IV',
  ],
  [
    7,
    33,
    'A new nest of verses',
    'The Stationers have entered a book known as The Phoenix Nest. Among its pieces is a quarrel between Constancy and Inconstancy, once played before the Queen.',
    'Stationers’ Register · The Phoenix Nest',
  ],
  [
    8,
    33,
    'A prisoner from the north',
    'John Boste, a priest brought south to London, has been examined.',
    'Topcliffe to Puckering, 10 October',
  ],
  [
    9,
    34,
    'A royal translator',
    'At Windsor the Queen has begun turning Boethius’s Consolation of Philosophy from Latin into English.',
    'Thomas Windebank’s memoranda',
  ],
  [
    12,
    34,
    'The new Earl of Derby',
    'Ferdinando Stanley writes to Sir Robert Cecil that he intends to come to court on the morrow. He hopes for an audience with the Queen.',
    'Derby to Cecil',
  ],
  [
    13,
    34,
    'A lord dies in debt',
    'Lord Grey of Wilton is dead. In his will he acknowledges substantial debts, both to the Queen and to others.',
    'Grey’s will',
  ],
  [
    17,
    34,
    'A bond with France',
    'At Windsor the Queen makes a bond of friendship with the King of France.',
    'Bond of Amity',
  ],
  [
    18,
    34,
    'A journey interrupted',
    'Anthony Bacon writes that a painful attack of the stone has stopped his journey to court. He took shelter at Eton.',
    'Anthony Bacon to Lady Bacon',
  ],
  [
    23,
    35,
    'Fears for Ostend',
    'The Council at Windsor fears an attack upon Ostend. The English garrison there is to be strengthened.',
    'Privy Council correspondence',
  ],
  [
    24,
    35,
    'London loses its mayor',
    'Sir William Roe, Lord Mayor of London, has died of plague with only three days of his term remaining.',
    'London · death of the mayor',
  ],
  [
    35,
    34,
    'The last page of Boethius',
    'A court memorandum dates the completion of the Queen’s English Boethius to this week. Work began in October at Windsor.',
    'Windebank · dates differ in the records',
  ],
  [
    40,
    36,
    'A siege denied',
    'John Townshend writes in haste from London that Ostend is not under siege. The fear that it might be had drawn noblemen to the coast.',
    'Townshend to Bacon',
  ],
  [
    43,
    36,
    'An envoy at Windsor',
    'Beringham, a gentleman of the French king’s chamber, has come from Dieppe on a mission to Elizabeth.',
    'Cecil to Edmondes',
  ],
  [
    47,
    36,
    'Accession Day',
    'The bells of St Olave Jewry ring for the Queen’s accession. The parish accounts allow sixteen pence for the ringing.',
    'St Olave Jewry · parish accounts',
  ],
  [
    50,
    39,
    'Plague at Windsor',
    'A page in Lady Scrope’s service has died of plague at Windsor.',
    'Court record · Windsor',
  ],
  [
    51,
    39,
    'The tilt in print',
    'The Stationers have registered a work celebrating the tilt held for the anniversary of the Queen’s accession.',
    'Stationers’ Register',
  ],
  [
    54,
    40,
    'A trial at St Albans',
    'Richard Hesketh has confessed to a plot against the Queen. The court at St Albans has sentenced him to death for treason.',
    'Hesketh’s trial',
  ],
  [
    59,
    40,
    'Execution at St Albans',
    'Richard Hesketh has been executed at St Albans, five days after his trial.',
    'Hesketh’s execution',
  ],
  [60, 41, 'A mission to France', 'Sir Robert Sidney begins a special embassy to France.', 'Royal embassy'],
]
export function newsFor(index) {
  const row = entries.filter(([d]) => d <= index).at(-1)
  if (!row) return null
  const [d, p, title, text, credit] = row
  return {
    date:
      (d < 31 ? d + 1 + ' October' : d - 30 + ' November') + ' 1593' + (d < index ? ' · Earlier notice' : ''),
    title,
    text,
    credit: credit + ' · Folger, p. ' + p,
    link: 'https://folgerpedia.folger.edu/images/1/1a/ECDbD_1593.pdf#page=' + p,
  }
}
