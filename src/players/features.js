import { random } from './random.js'

// A row describes one head in the same units as the lab controls. Blend
// whole heads before fitting the eyes, nose and mouth into the result.
//                     breadth length   jaw  chin cheeks   eye  lids  brow nose bridge mouth
// prettier-ignore
const heads = [
  /* oval          */ [ 0.00,  0.15, -0.25,  0.10,  0.20,  0.10,  0.20,  0.15, -0.15,  0.05,  0.00],
  /* long oval     */ [-0.60,  0.85, -0.16,  0.36, -0.18, -0.35, -0.25,  0.50, -0.35,  0.80, -0.24],
  /* round         */ [ 0.87, -0.74,  0.42, -0.35,  0.92,  0.55,  0.60,  0.12,  0.43, -0.64,  0.55],
  /* square        */ [ 0.72, -0.14,  1.00,  0.63,  0.05, -0.15, -0.56, -0.83,  0.55,  0.31,  0.26],
  /* high cheeks   */ [ 0.22,  0.23, -0.68,  0.36,  0.75,  0.46, -0.50,  0.46,  0.05,  0.60,  0.05],
  /* heart         */ [ 0.48, -0.41, -0.98, -0.15,  0.56,  0.67,  0.63,  0.62, -0.65, -0.38, -0.38],
  /* oblong        */ [-0.60,  0.88,  0.64,  0.83, -0.39, -0.50, -0.44, -0.50, -0.23,  0.70,  0.31],
  /* tapered       */ [-0.43,  0.07, -0.75, -0.39,  0.16,  0.14,  0.85,  0.38, -0.40, -0.42, -0.37],
  /* full jaw      */ [ 0.36,  0.31,  0.92,  0.31,  0.57, -0.40,  0.00, -0.61,  0.90, -0.31,  0.80],
  /* fine bones    */ [-0.86,  0.36, -0.56,  0.00, -0.55, -0.11,  0.34,  0.82, -0.73,  0.31, -0.64],
  /* broad brow    */ [ 0.54,  0.05, -0.22,  0.20, -0.55,  0.60, -0.12, -0.78,  0.66,  0.32,  0.25],
  /* short square  */ [ 0.18, -0.83,  0.72, -0.19,  0.18, -0.28,  0.62, -0.19,  0.45, -0.74, -0.21],
]

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))

export function features(d, id, age, youth, wear) {
  const roll = random(id ^ 0x5bd1e995)
  const pick = () => heads[Math.floor(roll() * heads.length)]
  const a = pick(), b = pick(), blend = 0.42 * roll()
  const jitter = () => roll() + roll() - 1
  const input = (key) => clamp(Number(d[key]) || 0, -1, 1)
  // Hand-set proportions belong to the sitter. A generated face uses
  // its sliders for individual differences within a related set of forms.
  const authored = d.kind === 'will' || (d.personalSeed == null && d.seed === d.slot) || !d.kind
  const set = ['faceWidth', 'length', 'jaw', 'chin', 'cheeks', 'eyes', 'lids', 'brow', 'nose', 'bridge', 'mouth']
  const [width, length, jaw, chin, cheeks, space, lids, brow, nose, bridge, lips] = set.map((key, i) => {
    const value = input(key)
    if (authored) return value
    // Averaging two heads and the sliders pulled almost everyone toward
    // the middle. Keep the stronger family likeness through the blend.
    const family = a[i] + blend * (b[i] - a[i])
    return clamp(0.68 * family + 0.62 * value, -1, 1)
  })
  const soft = d.female ? 1 : 0
  const mature = 1 - youth
  const strength = (1 - soft * 2) * mature
  const arch = 0.75 * bridge + 0.25 * length
  const lower = 0.7 * jaw + 0.3 * chin
  const mass = 0.7 * cheeks + 0.3 * width
  // Give the proportions of the middle and lower face separate controls.
  // Use another stream so changing one of these never rerolls the eyes.
  const proportions = random(id ^ 0x16c29e39)
  const vary = () => 2 * proportions() - 1
  const flesh = clamp(0.56 * cheeks + 0.44 * input('weight'), -1, 1)
  const hood = clamp(0.38 - 0.29 * lids + 0.18 * wear + 0.25 * vary(), 0, 1)
  const midface = (0.010 * vary() - 0.008 * arch + 0.005 * chin) * (1 - 0.5 * youth)
  const eyeWidth = 0.0301 + 0.0026 * lids + 0.0026 * jitter() + 0.0011 * soft + 0.0018 * youth - 0.001 * age
  // Width here is half the opening. Leave room for both inner lids and
  // for the bridge, including when the lab sliders are at opposite stops.
  const eye = clamp(0.061 + 0.0072 * space + 0.002 * jitter() - 0.002 * width, 1.045 * eyeWidth + 0.018, 0.111 - eyeWidth)
  return {
    youth,
    faceBreadth: 0.122 * width + 0.011 * strength + 0.016 * flesh,
    faceLength: (0.112 * length - 0.026 * width) * (1 - 0.46 * youth) + 0.021 * strength,
    midface,
    crownWidth: 0.014 * jitter() + 0.022 * youth,
    skull: 0.025 * jitter() - 0.025 * youth,
    bossing: 0.004 * jitter() + 0.003 * soft + 0.010 * youth,
    chin: 0.112 * jaw - 0.062 + 0.042 * strength - 0.053 * youth,
    chinHeight: 0.011 * chin + 0.004 * jitter() - 0.004 * soft,
    chinWidth: 0.099 * lower + 0.026 * strength + 0.032 * jitter(),
    chinDepth: 0.011 * lower + 0.006 * chin + 0.003 * strength - 0.006 * youth,
    jawAngle: 0.053 * jaw + 0.017 * strength - 0.024 * youth,
    jawPlane: clamp(0.52 + 0.34 * jaw + 0.17 * strength + 0.18 * vary() - 0.28 * youth, 0, 1),
    cleft: Math.max(0, vary()) ** 2 * (1 - youth),
    jowls: wear * (0.02 + 0.013 * jitter()),
    snout: 0.006 * jitter() + 0.005 * lips - 0.003 * youth,
    cheekbone: 0.088 + 0.008 * cheeks + 0.008 * jitter() - 0.008 * age,
    // Leave room above a square jaw even with both width controls at minimum.
    cheekWidth: Math.max(-0.03, 0.041 * mass + 0.021 * youth + 0.017 * flesh),
    cheek: 0.011 + 0.01 * cheeks + 0.005 * youth,
    fullness: 0.012 * flesh + 0.015 * youth - 0.009 * wear,
    eye, eyeWidth, hood,
    socket: 0.013 + 0.003 * jitter() + 0.003 * wear + 0.002 * strength - 0.003 * youth,
    tilt: 0.0014 + 0.005 * input('tilt') + 0.0015 * jitter() - 0.0016 * wear,
    lid: 1.03 + (0.22 - 0.065 * youth) * lids + 0.086 * jitter() - 0.085 * wear + 0.09 * youth,
    lidRest: Math.max(0, 0.045 - 0.046 * lids + 0.083 * wear - 0.035 * youth),
    brow: 0.008 + 0.008 * brow + 0.004 * soft + 0.003 * jitter(),
    browWeight: 1.09 + 0.26 * strength - 0.19 * brow + 0.31 * jitter() - 0.22 * youth,
    browTilt: 0.007 * jitter() + 0.007 * brow,
    browDepth: 0.011 - 0.004 * brow + 0.003 * strength - 0.003 * youth,
    browPeak: 0.58 + 0.18 * vary(),
    browLevel: 0.0038 * vary() - 0.002 * strength - 0.004 * wear,
    noseWidth: 1 + 0.247 * nose + 0.044 * strength - 0.065 * youth,
    // A low bridge still has to clear the hollows of the eye sockets.
    bridge: Math.max(0.012, 0.025 + 0.012 * arch + 0.003 * strength + 0.003 * jitter() - 0.009 * youth),
    ridge: 0.007 * bridge + 0.009 * jitter(),
    // On a short face keep some bridge between the nose and the inner lids.
    noseDrop: 0.008 * arch + 0.004 * jitter() + 0.003 * age - 0.005 * youth +
      (0.46 * Math.max(0, midface) + 0.004 * Math.max(0, -length)) * (1 - youth),
    tip: 0.049 + (0.014 * arch + 0.005 * nose) * (1 - 0.54 * youth) +
      0.004 * strength + 0.006 * jitter() - 0.016 * youth,
    tipWidth: 1 + 0.14 * nose + 0.126 * jitter(),
    tipLift: 0.008 * jitter() - 0.004 * arch + 0.004 * youth - 0.002 * age,
    nostrils: 1 + 0.085 * nose + 0.065 * jitter(),
    mouth: 0.055 + 0.012 * lips + 0.003 * jitter() + 0.001 * strength - 0.006 * youth,
    lipFullness: Math.max(0.48, 0.91 + 0.18 * lips + 0.11 * soft + 0.18 * jitter() - 0.18 * wear),
    lipRatio: 0.9 + 0.24 * vary(),
    skew: 0.0037 * jitter(),
    rest: 0.0004 + 0.009 * jitter() - 0.005 * wear,
  }
}
