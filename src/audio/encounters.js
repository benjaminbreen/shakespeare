// Pick only when the previous piece and its rest have finished.
export function preferred(e, state) {
  if (e.writing || state.atDesk) return 'copy'
  if (e.ride) return 'penny'
  if (e.id === 'magpie') return 'magpie'
  if (e.room === 'paulshead' || e.room === 'inn' || (e.trade === 'inn' && e.tradeGain > .3)) return 'ordinary'
  if (e.id === 'windsor') return 'fourth'
  if (e.room) return 'home'
  if (e.night) return 'watch'
  if (e.id === 'bank' && Math.hypot(e.x, e.z - 50) < 24) return 'rose'
  if (e.id === 'city' && e.x > -220 && e.x < 30 && e.z < -80 && e.z > -226) return 'chain'
  if (e.bridge || e.river > .58) return 'river'
  return e.tune
}
