// Run with "node tests/mobile.cjs". No camera, additional packages or network.
'use strict';
const assert = require('node:assert/strict');
const camera = require('./hand.cjs');
const sample = require('./silhouettes.cjs');
let cases=0;
for (const h of [54,72,96,128,160]) {
  for (const r of [9,15,21]) {
    for (const hand of ['fist','open']) {
      for (const direction of [-1,1]) {
        for (const [frames,dt] of [[6,85],[12,45]]) {
          const cam=camera(h,dt), start=direction===1 ? .12 : .88;
          const opt={r,hand,noise:6};
          const label=JSON.stringify({h,r,hand,direction,frames,dt});
          cam.still(9);
          cam.still(3,start,opt);
          cam.sweep(start,1-start,frames,opt);
          cam.still(22);
          assert.deepEqual(cam.hits,[direction],label);
          cases++;
        }
      }
    }
  }

  // Hand shape, colour and a visible wrist are not requirements.
  for (const skin of [[78,50,37],[242,210,186],[39,46,81]]) {
    const cam=camera(h);
    cam.still(8);
    cam.sweep(.88,.12,10,{r:14,hand:'open',skin,withArm:false,noise:7});
    cam.still(15);
    assert.deepEqual(cam.hits,[-1]);
    cases++;
  }
  const phone=camera(h);
  for(let i=0;i<95;i++){
    const faceX=48+Math.round(8*Math.sin(i*.44));
    phone.frame(.5,{faceX,faceY:h*.46+Math.round(3*Math.cos(i*.24)),
      tone:Math.round(24*Math.sin(i*.5)),noise:9});
  }
  assert.deepEqual(phone.hits,[], 'Face motion, exposure and noise');
  const vertical=camera(h);
  vertical.still(8);
  for(let i=0;i<40;i++){
    vertical.frame(.76,{hand:'open',y:h*(.7+.49*Math.cos(i*.35))});
  }
  assert.deepEqual(vertical.hits,[], 'Raising and lowering a hand on one side');
}

const cam=camera(128);
cam.still(10);
cam.sweep(.08,.34,6,{hand:'open'});
const rotated=cam.tracker.update(sample({w:96,h:54,hand:'none'}),940);
assert.equal(rotated.phase,'readying');
assert.equal(cam.tracker.history.length,0);
console.log('Passed',cases,'synthetic swipes, face movement, lighting, vertical motion and rotation tests.');
