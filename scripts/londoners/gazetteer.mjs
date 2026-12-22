// Where a record's place words fall on the surveyed streets, and which
// shop a recorded trade keeps. Used by people.mjs.
//
// A parish is given the surveyed streets that lay wholly or mostly in it.
// This is from Stow's Survey (1598) and the usual parish maps, set down
// from memory and kept to cases that are not in doubt. A long street
// shared by many parishes (Thames Street, Cheapside) is left out, and so
// is any parish whose streets are not in the survey. A person placed by
// parish stands at a door in one of these streets; which door is not
// recorded.

export const parishes = {
  city: {
    'St Andrew Holborn': ['Holborn', 'Gray’s Inn Lane', 'Leather Lane', 'Shoe Lane'],
    'St Dunstan in the West': ['Fleet Street', 'Fetter Lane', 'Chancery Lane', 'Ram Alley'],
    'St Bride': ['Fleet Street', 'Bride Lane', 'Salisbury Court', 'Popyngay Alley', 'Hanging Sword Court', 'Hanging Sword Alley', 'St Bride’s Churchyard'],
    'St Sepulchre': ['Snow Hill', 'Giltspur Street', 'Old Bailey', 'Cock Lane', 'Cow Lane', 'Hosier Lane', 'Chick Lane', 'West Smithfield', 'Turnagain Lane', 'Seacoal Lane', 'Fleet Lane'],
    'St Bartholomew the Great': ['Bartholomew Close', 'Cloth Fair', 'Long Lane'],
    'St Bartholomew the Less': ['St Bartholomew’s Hospital'],
    'St Botolph without Aldersgate': ['Aldersgate Street', 'Little Britain'],
    'St Giles without Cripplegate': ['Redcross Street', 'Whitecross Street', 'Grub Street', 'Golden Lane', 'Barbican', 'Beech Lane', 'Fore Street', 'Chiswell Street'],
    'St Botolph without Bishopsgate': ['Houndsditch'],
    'St Botolph without Aldgate': ['Houndsditch', 'The Minories', 'Aldgate Street', 'East Smithfield', 'Hog Lane'],
    'St Katharine by the Tower': ['St Katherine’s', 'St Katherine’s Lane'],
    'St Olave Hart Street': ['Hart Street', 'Seething Lane', 'Crutched Friars', 'Woodroffe Lane'],
    'All Hallows Barking': ['Tower Street', 'Seething Lane', 'Beer Lane', 'Tower Hill', 'Petty Wales'],
    'St Dunstan in the East': ['St Dunstan’s Hill', 'Tower Street', 'Harp Lane', 'Mincing Lane'],
    'St Mary at Hill': ['St Mary at Hill'],
    'St Botolph Billingsgate': ['Billingsgate', 'Botolph Alley'],
    'St Margaret Pattens': ['Rodd Lane'],
    'St Andrew Hubbard': ['Philpot Lane'],
    'St Gabriel Fenchurch': ['Fenchurch Street'],
    'St Dionis Backchurch': ['Fenchurch Street', 'Lime Street'],
    'All Hallows Staining': ['Mark Lane'],
    'St Katherine Coleman': ['Fenchurch Street'],
    'St Katharine Cree': ['Leadenhall Street', 'Creechurch Lane', 'Billiter Lane'],
    'St Andrew Undershaft': ['Leadenhall Street', 'St Mary Axe', 'Lime Street'],
    'All Hallows London Wall': ['London Wall'],
    'St Peter le Poer': ['Broad Street'],
    'St Stephen Coleman Street': ['Coleman Street'],
    'St Michael Bassishaw': ['Basinghall Street'],
    'St Mary Aldermanbury': ['Aldermanbury'],
    'St Lawrence Jewry': ['St Lawrence Lane', 'Cateaton Street'],
    'St Alban Wood Street': ['Wood Street', 'Addle Street', 'Love Lane'],
    'St Michael Wood Street': ['Wood Street'],
    'St Mary Staining': ['Staining Lane'],
    'St Olave Silver Street': ['Silver Street', 'Monkwell Street'],
    'St John Zachary': ['Maiden Lane', 'Noble Street'],
    'St Anne and St Agnes': ['St Anne’s Lane', 'Noble Street'],
    'St Leonard Foster Lane': ['Foster Lane'],
    'St Vedast Foster Lane': ['Foster Lane', 'Gutter Lane'],
    'St Peter Westcheap': ['Wood Street', 'Gutter Lane'],
    'St Mary Magdalen Milk Street': ['Milk Street'],
    'St Martin Ludgate': ['Ludgate Hill', 'Ave Maria Lane'],
    'St Gregory by St Paul’s': ['Creed Lane'],
    'St Andrew by the Wardrobe': ['St Andrew’s Hill'],
    'St Anne Blackfriars': ['Blackfriars'],
    'St Faith under St Paul’s': ['Paternoster Row'],
    'St Michael le Querne': ['Paternoster Row'],
    'Christ Church Newgate Street': ['Newgate Street', 'Greyfriars', 'Christ’s Hospital', 'Warwick Lane'],
    'St Martin le Grand': ['St Martin’s le Grand'],
    'St Benet Gracechurch': ['Gracechurch Street'],
    'All Hallows Lombard Street': ['Lombard Street', 'Gracechurch Street'],
    'St Edmund Lombard Street': ['Lombard Street'],
    'St Mary Woolnoth': ['Lombard Street'],
    'St Clement Eastcheap': ['St Clement’s Lane'],
    'St Margaret Lothbury': ['Lothbury'],
    'St Martin Pomary': ['Ironmonger Lane'],
    'St Clement Danes': ['The Strand', 'Milford Lane', 'Shire Lane'],
    'St James Clerkenwell': ['Turnmill Street', 'St John Street', 'St John’s Lane', 'Cow Cross Street'],
  },
  bank: {
    'St Olave Southwark': ['St Olave’s Street', 'The Maze', 'Horsleydown', 'Battle stairs'],
    'St George Southwark': ['Kent Street', 'Blackman Street'],
    'St Thomas Southwark': ['Hospital yard'],
    'St Mary Magdalen Bermondsey': ['Bermondsey Street', 'Long Lane'],
    // St Saviour's is left out: its Boroughside alleys in the token books
    // (Swan Alley, Pike's Alley, Horse Head Alley) are not in the survey.
  },
}

// Other ways the catalogue writes a parish, in the plain form `plain` gives.
export const aliases = {
  'st andrew in holborn': 'St Andrew Holborn',
  'st bride fleet street': 'St Bride',
  'st bridget': 'St Bride',
  'st brides': 'St Bride',
  'st sepulchre without newgate': 'St Sepulchre',
  'st sepulchre newgate': 'St Sepulchre',
  'st sepulchres': 'St Sepulchre',
  'st botolph aldersgate': 'St Botolph without Aldersgate',
  'st giles cripplegate': 'St Giles without Cripplegate',
  'st botolph bishopsgate': 'St Botolph without Bishopsgate',
  'st botolph aldgate': 'St Botolph without Aldgate',
  'st botolph without algate': 'St Botolph without Aldgate',
  'st katherine by the tower': 'St Katharine by the Tower',
  'st katharine by the tower': 'St Katharine by the Tower',
  'st katherine near the tower': 'St Katharine by the Tower',
  'all hallows barking by the tower': 'All Hallows Barking',
  'st botolph near billingsgate': 'St Botolph Billingsgate',
  'st botolph by billingsgate': 'St Botolph Billingsgate',
  'st gabriel': 'St Gabriel Fenchurch',
  'st gabriel fenchurch street': 'St Gabriel Fenchurch',
  'st dionis backchurch': 'St Dionis Backchurch',
  'st katherine creechurch': 'St Katharine Cree',
  'st katherine cree': 'St Katharine Cree',
  'st katherine christchurch': 'St Katharine Cree',
  'all hallows on the wall': 'All Hallows London Wall',
  'all hallows the wall': 'All Hallows London Wall',
  'st peter le poor': 'St Peter le Poer',
  'st peter the poor': 'St Peter le Poer',
  'st lawrence old jewry': 'St Lawrence Jewry',
  'st lawrence in the old jewry': 'St Lawrence Jewry',
  'st anne aldersgate': 'St Anne and St Agnes',
  'st anne within aldersgate': 'St Anne and St Agnes',
  'st anne and agnes': 'St Anne and St Agnes',
  'st vedast': 'St Vedast Foster Lane',
  'st foster': 'St Vedast Foster Lane',
  'st vedast alias foster': 'St Vedast Foster Lane',
  'st peter cheap': 'St Peter Westcheap',
  'st peter in cheap': 'St Peter Westcheap',
  'st gregory': 'St Gregory by St Paul’s',
  'st gregory by st paul': 'St Gregory by St Paul’s',
  'st gregory by pauls': 'St Gregory by St Paul’s',
  'st gregory by st pauls': 'St Gregory by St Paul’s',
  'st gregory near st pauls': 'St Gregory by St Paul’s',
  'blackfriars': 'St Anne Blackfriars',
  'st ann blackfriars': 'St Anne Blackfriars',
  'st faith': 'St Faith under St Paul’s',
  'st faith the virgin': 'St Faith under St Paul’s',
  'st faith under st pauls': 'St Faith under St Paul’s',
  'st faith under pauls': 'St Faith under St Paul’s',
  'christchurch': 'Christ Church Newgate Street',
  'christ church': 'Christ Church Newgate Street',
  'christchurch newgate street': 'Christ Church Newgate Street',
  'christ church newgate': 'Christ Church Newgate Street',
  'st martins le grand': 'St Martin le Grand',
  'st edmund the king': 'St Edmund Lombard Street',
  'st edmund lombard street': 'St Edmund Lombard Street',
  'st edmund the king and martyr': 'St Edmund Lombard Street',
  'st martin ironmonger lane': 'St Martin Pomary',
  'clerkenwell': 'St James Clerkenwell',
  'st james at clerkenwell': 'St James Clerkenwell',
  'st olave in southwark': 'St Olave Southwark',
  'st olaves southwark': 'St Olave Southwark',
  'st george the martyr southwark': 'St George Southwark',
  'st george in southwark': 'St George Southwark',
  'st thomas the apostle southwark': 'St Thomas Southwark',
  'st thomas in southwark': 'St Thomas Southwark',
  'bermondsey': 'St Mary Magdalen Bermondsey',
  'st mary magdalen bermondsey': 'St Mary Magdalen Bermondsey',
}

// Streets the records name in another form than the survey's.
export const streetNames = {
  'west smithfield': ['city', 'West Smithfield'],
  'smithfield': ['city', 'West Smithfield'],
  'east smithfield': ['city', 'East Smithfield'],
  'st johns street': ['city', 'St John Street'],
  'the minories': ['city', 'The Minories'],
  'minories': ['city', 'The Minories'],
  'grays inn lane': ['city', 'Gray’s Inn Lane'],
  'the old bailey': ['city', 'Old Bailey'],
  'strand': ['city', 'The Strand'],
  'the strand': ['city', 'The Strand'],
  'st martins le grand': ['city', 'St Martin’s le Grand'],
  'st katherines': ['city', 'St Katherine’s'],
  'kent street': ['bank', 'Kent Street'],
  'bermondsey street': ['bank', 'Bermondsey Street'],
  'barmondsey street': ['bank', 'Bermondsey Street'],
  'st olaves street': ['bank', 'St Olave’s Street'],
  'horsleydown': ['bank', 'Horsleydown'],
  'horsey down': ['bank', 'Horsleydown'],
}

// A recorded style and the shop it keeps (src/london/folk/kinds.js `shops`).
// 'shop' is a plain shop that takes the person's own style as its title.
// A member of one of the great companies is entered by his company; under
// the custom of London he might follow another trade.
export const shopOf = {
  goldsmith: 'goldsmith',
  mercer: 'mercer', silkman: 'mercer',
  draper: 'draper', 'woollen draper': 'draper', 'linen draper': 'draper',
  stationer: 'stationer', bookseller: 'stationer',
  butcher: 'butcher',
  fishmonger: 'fish',
  cook: 'cook',
  vintner: 'tavern',
  innholder: 'alehouse', innkeeper: 'alehouse', victualler: 'alehouse',
  ironmonger: 'ironmonger',
  founder: 'founder',
  fletcher: 'fletcher', bowyer: 'fletcher',
  scrivener: 'scrivener', scrivenor: 'scrivener',
  tanner: 'tanner',
  grocer: 'grocer',
  haberdasher: 'haberdasher',
  tailor: 'tailor', taylor: 'tailor',
  cutler: 'cutler',
  'tallow chandler': 'chandler', chandler: 'chandler', 'wax chandler': 'chandler', waxchandler: 'chandler',
  baker: 'baker', 'white baker': 'baker', whitebaker: 'baker', 'brown baker': 'baker',
  cordwainer: 'shoemaker', shoemaker: 'shoemaker',
  blacksmith: 'smith', smith: 'smith', farrier: 'smith',
}
// Trades with no shop of their own in the game: a plain shop under the
// person's style. They are placed only where the record gives a street or
// parish.
export const plainShop = [
  'merchant tailor', 'merchant taylor', 'clothworker', 'cloth worker', 'salter', 'skinner', 'leatherseller', 'leather seller',
  'girdler', 'pewterer', 'dyer', 'joiner', 'armourer', 'carpenter', 'cooper', 'embroiderer', 'saddler', 'sadler', 'feltmaker',
  'barber surgeon', 'barber', 'surgeon', 'brewer', 'beer brewer', 'ale brewer', 'painter stainer', 'plumber', 'bricklayer', 'glover',
  'upholder', 'upholster', 'poulterer', 'fruiterer', 'woodmonger', 'weaver', 'silk weaver', 'turner', 'glazier', 'plasterer',
  'currier', 'basket maker', 'apothecary', 'hosier', 'cloth worker', 'pinner', 'wheelwright', 'coachmaker', 'gunmaker', 'hatband maker',
  'freemason', 'mason', 'tiler', 'shipwright', 'cooper', 'combmaker', 'spurrier', 'loriner', 'pouchmaker', 'pointmaker', 'pin maker',
  'needlemaker', 'goldbeater', 'gold wire drawer', 'jeweller', 'clockmaker', 'printer', 'bookbinder', 'limner', 'musician', 'minstrel',
]
// Styles of those who keep a house and no shop.
export const houseStyles = [
  'gentleman', 'gent', 'esquire', 'knight', 'widow', 'wife', 'yeoman', 'merchant', 'merchant stranger', 'alderman', 'doctor',
  'doctor of physic', 'physician', 'clerk', 'minister', 'parson', 'mariner', 'sailor', 'waterman', 'citizen', 'notary', 'notary public',
  'writer', 'gentlewoman', 'merchant adventurer', 'attorney', 'proctor', 'schoolmaster', 'preacher',
]
// Not householders, or not to be placed at a door.
export const skipStyles = ['servant', 'late servant', 'apprentice', 'prentice', 'spinster', 'single woman', 'singlewoman', 'husbandman', 'labourer', 'soldier']

export const plain = (s) =>
  s.toLowerCase().replace(/\bsaint\b/g, 'st').replace(/[’'.]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
