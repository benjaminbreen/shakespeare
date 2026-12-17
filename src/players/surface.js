// Surface finish shared by every figure. The values follow the Skin & cloth
// settings, so a change in the menu shows on the next frame.
import { S, settings } from '../settings.js'

export const look = Object.fromEntries(Object.entries(S.look).map(([key, value]) => [key, { value }]))
settings.on((key, value) => {
  if (key.startsWith('look.')) look[key.slice(5)].value = value
})
// Material of each piece of a costume, stored with its vertices.
export const kinds = { cloth: 0, velvet: 1, linen: 2, leather: 3, metal: 4, skin: 5, knit: 6 }
export function addLook(shader) {
  for (const [key, uniform] of Object.entries(look))
    shader.uniforms['look' + key[0].toUpperCase() + key.slice(1)] = uniform
}
export const lookUniforms = `
uniform float lookSkinTone,lookSkinGlow,lookEyeWhite,lookCatchlight,lookEyesIn;
uniform float lookVelvet,lookLeather,lookMetal,lookWeave,lookCreases,lookHairGloss;
vec3 skinTone(vec3 c){
  // Pull an orange skin toward a paler, pinker one as the strength falls.
  float y=dot(c,vec3(.3,.59,.11));
  return mix(vec3(y)*vec3(1.035,.985,.955),c,lookSkinTone);
}
`
