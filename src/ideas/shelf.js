// Books other than his own that a look can end on (looks.js). Each was in
// print or on the stage by October 1593, so Will could have known it.
//
// The quotations are in modern spelling. tests/world/shelf-sources.json has
// each one as it was printed, with its number in Early English Books, and
// tests/world/ideas.mjs compares the two word by word.
export const shelf = {
  vaux: ['Lord Vaux, in Songs and Sonnets', '1557'],
  fulke: ['William Fulke, A Goodly Gallery', '1563'],
  harman: ['Thomas Harman, A Caveat for Common Cursitors', '1567'],
  howell: ['Thomas Howell, The Arbour of Amity', '1568'],
  gascoigne: ['George Gascoigne, The Posies', '1575'],
  euphues: ['John Lyly, Euphues', '1578'],
  gosson: ['Stephen Gosson, The School of Abuse', '1579'],
  lupton: ['Thomas Lupton, A Thousand Notable Things', '1579'],
  north: ['Plutarch’s Lives, in North’s translation', '1579'],
  england: ['John Lyly, Euphues and His England', '1580'],
  howard: ['Henry Howard, against false prophecies', '1583'],
  delights: ['A Handful of Pleasant Delights', '1584'],
  morando: ['Robert Greene, Morando', '1584'],
  sappho: ['John Lyly, Sappho and Phao', '1584'],
  change: ['Simon Robson, The Choice of Change', '1585'],
  nothing: ['The Praise of Nothing', '1585'],
  pilkington: ['Bishop Pilkington, on Bishop Hatto of Mainz', '1585'],
  academy: ['The French Academy', '1586'],
  princes: ['Queen Elizabeth, in a speech', '1586'],
  churchyard: ['Thomas Churchyard, The Worthiness of Wales', '1587'],
  holinshed: ['Holinshed’s Chronicles', '1587'],
  ireland: ['Holinshed’s Chronicles, on Ireland', '1587'],
  percival: ['Richard Harvey, Plain Percival', '1590'],
  astrophel: ['Sir Philip Sidney, Astrophel and Stella', '1591'],
  endymion: ['John Lyly, Endymion', '1591'],
  marriage: ['Henry Smith, A Preparative to Marriage', '1591'],
  ruins: ['Edmund Spenser, The Ruins of Time', '1591'],
  weather: ['Adam Fouleweather, a mock almanac', '1591'],
  cony: ['The Defence of Cony-catching', '1592'],
  pierce: ['Thomas Nashe, Pierce Penniless', '1592'],
  edward: ['Christopher Marlowe, Edward II', 'about 1592'],
  orders: ['The Queen’s orders against the plague', '1593'],
  wilton: ['Thomas Nashe, The Unfortunate Traveller', 'finished in June 1593'],
}

// The book that an idea's source names, if it is one of these.
export const onShelf = (source) => Object.values(shelf).find(([title, date]) => source === title + ', ' + date)
