// Leaves between the eye and Will thin out, so that a bough or a bush never
// hides him. camera.js says each frame where he stands in the picture, and
// the leaf materials drop the points that fall in a cone round that line.
import { Vector4 } from 'three'

// What must stay in sight, in the camera's own axes. w is how much room it
// needs: 1 for a man, less for a thing looked at closely, 0 for nothing.
const kept = new Vector4()
// Where the picture begins, in metres from the eye.
const lens = { value: 0.1 }
export const clearUniforms = { uKept: { value: kept }, uLens: lens }

export function keepInSight(camera, at, room = 1) {
  lens.value = camera.near
  if (!at) return void (kept.w = 0)
  camera.updateMatrixWorld()
  kept.set(at.x, at.y, at.z, 1).applyMatrix4(camera.matrixWorldInverse)
  kept.w = room
}

export const clearGLSL = `
uniform vec4 uKept;
uniform float uLens;
// A limb that comes at the lens melts away, and is not cut across.
float atLens(){ return smoothstep(uLens*1.01,uLens*1.12,vViewPosition.z); }
// grain is a number from 0 to 1 that differs from leaf to leaf, so that
// whole leaves go and not a stipple of points.
void keepClear(float grain){
  // Nothing hangs right before the lens.
  float room=uKept.w>0.?uKept.w:1.;
  float open=min(atLens(),smoothstep(.5*room,1.5*room,vViewPosition.z));
  if(uKept.w>0.){
    vec3 at=-vViewPosition;
    float t=dot(at,uKept.xyz)/dot(uKept.xyz,uKept.xyz);
    float off=distance(at,uKept.xyz*clamp(t,0.,1.));
    float ring=uKept.w*mix(.5,1.,clamp(t,0.,1.));
    open=min(open,max(smoothstep(ring*.75,ring*1.5,off),smoothstep(.86,1.,t)));
  }
  if(open<=grain*.98+.01) discard;
}
`
