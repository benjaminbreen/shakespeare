// Where the Rose finds a picture or font by file name. The offline pages
// carry their art as data URLs in window.art; the served pages fetch it
// from /art/.
export const art = (name) => window.art?.[name] || '/art/' + name
