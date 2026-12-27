// Timber used inside a house. Texture coordinates run with the stock, so
// the grain follows a turned stool or a diagonal brace. Distances to the
// four cut edges let the light catch a small bevel without subdividing it.
import * as T from 'three'
import { photograph } from '../world/photographs.js'

const { min, max } = Math

export function oakMaterial() {
  // Red is the tone, green the height of the pores and blue the shine
  // (scripts/surfaces/make.mjs).
  const map = photograph('photo-oak.webp')
  const m = new T.MeshPhongMaterial({
    side: T.DoubleSide, vertexColors: true, map, bumpMap: map, specular: 0x4f3d29, shininess: 26,
  })
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec4 edges; varying vec4 cut;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncut=edges*0.000244140625;')
    s.fragmentShader = 'varying vec4 cut; uniform float closely;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `
        vec3 oak=texture2D(map,vMapUv).rgb;
        if(closely>0.) oak=clamp(oak+(texture2D(map,vMapUv*vec2(3.9,5.3)+.37).rgb-.5)*vec3(.42,.7,.4)*closely,0.,1.);
        vec2 cuts=min(cut.xy,cut.zw);
        float edge=min(cuts.x,cuts.y);
        float width=max(.00025,fwidth(edge));
        float bevel=(1.-smoothstep(.0003,.0045+width*.54,edge))/(1.+width*96.);
        float rub=(1.-smoothstep(0.,.021,edge))*(.45+.55*oak.g);
        float endgrain=(1.-smoothstep(.0,.017,cuts.x))*(1.-rub);
        float tone=oak.r-.5;
        diffuseColor.rgb*=vec3(.88,.84,.795)+vec3(1.43,1.59,1.75)*tone;
        diffuseColor.rgb*=1.-.22*endgrain+.19*rub;
        diffuseColor.rgb+=vec3(.046,.026,.012)*rub*(.4+oak.g);
      `)
      .replace('#include <normal_fragment_maps>', `
        vec2 slope=vec2(dFdx(edge),dFdy(edge))/width;
        vec2 relief=vec2(dFdx(oak.g),dFdy(oak.g));
        normal=perturbNormalArb(-vViewPosition,normal,.51*bevel*slope+.32*relief,faceDirection);
      `)
      .replace('#include <specularmap_fragment>', `
        #include <specularmap_fragment>
        specularStrength*=.35+.28*oak.b+.34*rub+.67*bevel;
      `)
  }
  return m
}

// BoxGeometry is six groups of four corners, each with its own UVs.
// Copy only a small list of offsets and dimensions during construction.
export function cutBoards(geometry, stock) {
  const uv = geometry.attributes.uv
  const edge = new Uint16Array(4*uv.count)
  edge.fill(65535)
  for(let i=0; i<stock.length; i+=4) {
    const start=stock[i], x=stock[i+1], y=stock[i+2], z=stock[i+3]
    const box = z>0
    const phase=(start*0.618033989)%1, offset=(start*0.4342585)%1
    for(let side=0; side<(box?6:1); side++) {
      const w=box && side<2 ? z : x, h=side===2 || side===3 ? z : y
      const across=h>w
      for(let j=0;j<4;j++){
        const k=start+4*side+j
        const u=box ? j%2 : +(j===1||j===2), v=box ? +(j<2) : +(j>=2)
        const along=across?v*h:u*w, cross=across?u*w:v*h
        uv.setXY(k, phase + along*.52, offset + cross*1.22 + side*.173)
        edge[k*4]=min(65535,along*4096)
        edge[k*4+1]=min(65535,cross*4096)
        edge[k*4+2]=min(65535,(max(w,h)-along)*4096)
        edge[k*4+3]=min(65535,(min(w,h)-cross)*4096)
      }
    }
  }
  geometry.setAttribute('edges',new T.BufferAttribute(edge,4))
}

// Bare tin, brass and worn iron pick up a broad, cool window above a
// warmer room. The same window appears as a thin line on turned glaze.
export function finishVessels(mat, noise, evening, glazed) {
  mat.customProgramCacheKey = () => glazed ? 'lead-glaze' : 'burnished-metal'
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms,{ patina: { value: noise }, evening })
    s.vertexShader = 'varying vec3 turned;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nturned=position;')
    s.fragmentShader = 'varying vec3 turned;uniform sampler2D patina;uniform float evening;\n'+
      s.fragmentShader.replace('#include <specularmap_fragment>',`
        #include <specularmap_fragment>
        vec2 coord=vec2(turned.x+.73*turned.z,turned.y);
        vec2 mottling=vec2(texture2D(patina,coord*.79).r,texture2D(patina,coord*vec2(1.7,7.)).r)-.5;
        diffuseColor.rgb*=1.+dot(mottling,vec2(.5,.16));
        specularStrength*=.78+.67*mottling.x;
      `).replace('#include <opaque_fragment>',`
        vec3 eye=normalize(vViewPosition);
        vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float rim=1.-clamp(dot(normal,eye),0.,1.);
        float sky=smoothstep(-.08,.68,ray.y+.13*mottling.x);
        float lightLine=1.-smoothstep(.013,.105,abs(ray.x+ray.z*.39+.056*mottling.y));
        vec3 skyColor=mix(vec3(.69,.83,1.),vec3(.48,.25,.094),evening);
        vec3 light=reflectedLight.indirectDiffuse+reflectedLight.directDiffuse;
        float visible=clamp(.11+dot(light,vec3(1.65)),.11,1.);
        ${glazed ? `
          outgoingLight+=visible*skyColor*(.024*sky+.18*rim*rim*rim+.28*lightLine*sky);
        ` : `
          vec3 tint=sqrt(max(vec3(0.),diffuseColor.rgb));
          outgoingLight*=.74+.23*sky;
          outgoingLight+=visible*tint*(skyColor*(.31*sky+.36*lightLine*sky+.29*rim*rim)
              +vec3(.26,.12,.048)*smoothstep(.4,.85,-ray.y));
        `}
        #include <opaque_fragment>
      `)
  }
}
