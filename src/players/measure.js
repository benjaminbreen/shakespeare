import { MathUtils } from 'three'

const { clamp, lerp, smoothstep } = MathUtils

// The near and distant rigs use the same proportions, with a height
// of 177.5 cm as the reference before the figure scales to its wearer.
export function measure(d) {
  // Shorter adults have substantial heads, wrists and ribcages at the
  // smaller scale. Grade them separately from the length of the bones.
  const height = d.height / 177.5
  // As children grow, their limbs lengthen relative to the head. Only
  // use adult proportions for a short build as they approach adulthood.
  const youth = clamp((18 - (d.age ?? 30)) / 14, 0, 1)
  const compact = (1 - height) * (1 - smoothstep(youth, 0, 0.35))
  const breadth = (0.905 + (d.kind === 'will' ? 0.054 : 0) + 0.148 * d.shoulders + 0.054 * d.weight + 0.315 * compact) * (1 - 0.1 * youth)
  const waist = Math.min(1.47, 1 + 0.207 * d.waist + 0.225 * d.weight + 0.45 * compact + 0.05 * youth)
  const bulk = 0.994 + 0.17 * d.weight + 0.045 * d.shoulders + 0.42 * compact
  const hipSpan = (0.958 + 0.175 * d.hips + 0.105 * d.weight + 0.37 * compact) * (1 - 0.06 * youth)
  const arm = 0.941 + 0.126 * d.limbs + 0.084 * d.weight + 0.395 * compact
  const calfScale = 1.01 + 0.105 * d.limbs + 0.074 * d.weight + 0.375 * compact
  // At four the head has about 85% of its adult size. Blend throughout
  // childhood so the head grows gradually even on a shorter teenager.
  const headSize = lerp(
    1.055 + 0.56 * (1 - height),
    (1.055 * (1 - 0.15 * youth)) / height,
    smoothstep(youth, 0, 1),
  )
  const leg = (0.96 + 0.053 * d.legs - 0.114 * compact) * (1 - 0.09 * youth),
    L = 0.438 * leg,
    hip = 2 * L + 0.079
  const torso = 1 - (hip - 0.936 + 0.177 * (headSize - 1)) / 0.639
  return { height, youth, compact, breadth, waist, bulk, hipSpan, arm, calfScale, headSize, leg, L, hip, torso }
}
