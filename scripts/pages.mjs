// Each standalone shortcut reuses its parent bundle. The second field
// sets the initial scene. An optional third field replaces the page title.
export const pages = {
  'rose.html': [
    ['The Rose'],
  ],
  'index.html': [
    ['Shakespeare in Trouble'],
    ['The Writing Lab', 'data-tour="helen" data-writing="book"', 'The Writing Lab · Shakespeare in Trouble'],
    ['London and Environs', 'data-tour="city"'],
    ['A Day in Cheapside', 'data-tour="city"', 'A Day in Cheapside · October 1593'],
    ['The Western Walk', 'data-tour="city" data-stop="west"', 'The Western Walk · October 1593'],
    ['Will at Home', 'data-tour="helen"', 'Will at Home · St Helen’s, October 1593'],
    ['Essex at Windsor', 'data-tour="windsor" data-stop="audience" data-audience="13"', 'Essex at Windsor · Saturday, 13 October 1593'],
    ['The Magpie', 'data-tour="magpie" data-stop="start"', 'The Magpie · October 1593'],
    ['Crosby Place', 'data-tour="helen" data-stop="crosby"', 'Crosby Place · October 1593'],
    ['Windsor Castle', 'data-tour="windsor" data-stop="court"', 'Windsor Castle · October 1593'],
    ['White Greyhound', 'data-tour="city" data-room="greyhound"', 'The White Greyhound · October 1593'],
    ['Pauls Head', 'data-tour="city" data-room="paulshead"', 'Paul’s Head · October 1593'],
  ],
  'lab.html': [
    ['Character Lab'],
    ['The Street', 'data-street'],
    ['Workshop', 'data-workshop'],
  ],
}
