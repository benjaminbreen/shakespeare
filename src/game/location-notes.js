// Load the full source register only when a reader downloads it.
// The portable build embeds the same text in its single HTML file.
import courtNotes from '../../Windsor-court.md?raw'
import dressNotes from '../houses/Dress.md?raw'
import jewelsNotes from '../houses/Jewels.md?raw'
import tokensNotes from '../houses/Tokens.md?raw'
import likenessNotes from '../houses/Likenesses.md?raw'
import houseNotes from '../../Crosby-and-Windsor.md?raw'
import locationNotes from '../../London-sources.md?raw'
import goldNotes from '../west/Gold.md?raw'
import conduitNotes from '../west/Conduit.md?raw'
import cathedralNotes from '../west/Cathedral.md?raw'
import greyhoundNotes from '../west/Greyhound.md?raw'
import vintnerNotes from '../south/Vintner.md?raw'

export function sourceRegister(lodgingsNote) {
  const notes = [
    locationNotes, goldNotes, conduitNotes, cathedralNotes, greyhoundNotes, vintnerNotes,
    lodgingsNote, houseNotes, courtNotes, dressNotes, jewelsNotes, tokensNotes, likenessNotes,
  ]
  return notes.join('\n\n')
}
