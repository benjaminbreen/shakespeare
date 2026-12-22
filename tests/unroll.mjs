// Written-out shader loops say the same as the loops did.
import assert from 'node:assert/strict'
import { unroll } from '../src/world/unroll.js'

const flat = (s) => s.replace(/\s+/g, '')
assert.equal(flat(unroll('a;for(int i=0;i<2;i++){b[i]+=float(i);}c;')), 'a;{{b[0]+=float(0);}{b[1]+=float(1);}}c;')
assert.equal(flat(unroll('for(int i=-1;i<1;i++) for(int j=0;j<2;j++) s+=f(i,j);')),
  '{{{{s+=f((-1),0);}{s+=f((-1),1);}}}{{{s+=f(0,0);}{s+=f(0,1);}}}}')
assert.equal(flat(unroll('for(int i=0;i<1;i++){if(a(i)>1.) continue;b;if(c) d;else e;}')), '{{if(!(a(0)>1.)){b;if(c)d;elsee;}}}')
// A name that only holds the letter is left alone.
assert.equal(flat(unroll('for(int i=0;i<1;i++){mix(i,in_i);}')), '{{mix(0,in_i);}}')
assert.throws(() => unroll('for(int i=0;i<3;i++){if(a) break;b;}'), /break/)
console.log('Shader loops are written out as they were')
