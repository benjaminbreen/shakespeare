// Direct visits need a finished scene now. On foot, the road loader
// advances the same builder a few steps per frame.
export function finishBuild(job) {
  for (;;) {
    const step = job.next()
    if (step.done) return step.value
  }
}
