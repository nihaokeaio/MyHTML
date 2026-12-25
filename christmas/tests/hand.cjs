// Offline motion tests. All pixels come from the synthetic scene generator.
'use strict';
const assert = require('node:assert/strict');
const sample = require('./silhouettes.cjs');
const mock = {
  drawImage(img, x, y, w, h) {
    assert.equal(img.width, w);
    assert.equal(img.height, h);
    this.image = img;
  },
  getImageData() { return this.image; },
  clearRect() { this.image = null; }
};
global.document = {createElement: () => ({getContext: () => mock})};
global.window = {};
require('../src/hand-tracker.js');

// Display coordinates increase from left to right in the mirrored preview.
function camera(h = 72, dt = 50) {
  const tracker = new window.HandTracker(), hits = [];
  const w = 96;
  let now = 0, index = 0, last;
  function frame(x, opt = {}, gap = dt) {
    const img = sample({w, h, x:w*(1-x), y:h*.53, r:12, faceX:w/2, faceY:h*.46,
      hand:'none', frame:index++, ...opt});
    now += gap;
    last = tracker.update(img, now);
    if (last.toggle) hits.push(last.direction);
    return last;
  }
  function still(frames, x=.5, opt={}) {
    for (let i=0; i<frames; i++) frame(x,opt);
    return last;
  }
  function sweep(from, to, n, opt) {
    for (let i=0; i<=n; i++) frame(from+(to-from)*i/n, opt);
    return last;
  }
  return {tracker, frame, still, sweep, hits};
}
module.exports = camera;

if (require.main === module) {
  const cam = camera();
  const hand = {hand:'open'};
  assert.equal(cam.still(8).phase, 'ready');
  cam.sweep(.1, .9, 10, hand);
  assert.deepEqual(cam.hits, [1]);
  // An immediate return is part of the same gesture.
  cam.sweep(.9, .1, 8, hand);
  assert.deepEqual(cam.hits, [1]);
  assert.equal(cam.still(22, .1, hand).phase, 'ready');
  cam.sweep(.1, .9, 10, hand);
  assert.deepEqual(cam.hits, [1,1]);
  cam.still(22, .9, hand);
  cam.sweep(.9, .1, 11, hand);
  cam.still(28);
  assert.deepEqual(cam.hits, [1,1,-1]);

  const quiet = camera();
  for(let i=0; i<80; i++){
    const phase=i%24;
    quiet.frame(.5, {
      hand:phase<8?'none':phase<16?'fist':'open',
      faceX:48+Math.round(5*Math.sin(i*.28)), noise:7, tone:Math.round(8*Math.cos(i*.26))
    });
  }
  assert.deepEqual(quiet.hits, [], 'Static poses and a moving face must not toggle');

  const stale = camera();
  stale.still(9);
  stale.sweep(.10, .31, 4, hand);
  stale.still(12, .86, hand);
  assert.deepEqual(stale.hits, [], 'Two isolated changes do not form a swipe');
  stale.still(8);
  stale.sweep(.1, .36, 4, hand);
  assert.equal(stale.frame(.64, hand, 700).phase, 'readying');
  stale.sweep(.64, .91, 4, hand);
  assert.deepEqual(stale.hits, [], 'A stalled video must break the stroke');
  const buffer=stale.tracker.prev;
  stale.tracker.clear();
  assert.ok(buffer.every(v=>v===0));
  assert.equal(stale.tracker.prev,null);
  assert.equal(stale.tracker.history.length,0);
  assert.equal(mock.image,null);
  console.log('Passed bidirectional swipe, pause, release, static pose and stale frame tests.');
}
