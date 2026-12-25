'use strict';
const assert=require('node:assert/strict');
const {IntroTimeline,introProject,ceremonyLayout,bubblePosition,meteorDestination}=require('../src/intro.js');
const timeline=new IntroTimeline();
assert.equal(timeline.phase,'MeteorShower');
for(let i=0;i<26;i++)timeline.update(.1);
assert.equal(timeline.phase,'CameraApproach');
const before=timeline.elapsed;
timeline.update(.1,true);assert.equal(timeline.elapsed,before,'Background tabs pause');
timeline.update(100);assert.ok(timeline.elapsed-before<=.101,'Long frames cannot jump the opening');
let camera=timeline.cameraZ;
while(timeline.active){
  timeline.update(.05);assert.ok(timeline.cameraZ>=camera-1e-12);camera=timeline.cameraZ;
  assert.ok(timeline.reveal>=0&&timeline.reveal<=1);
}
assert.equal(timeline.phase,'InteractiveTree');assert.equal(timeline.reveal,1);
for(const [t,phase] of [[4.9,'WaterImpact'],[6.4,'BubbleRise'],[9,'TreeFormation'],[12.1,'Starlight']]){
  timeline.elapsed=t;assert.equal(timeline.phase,phase);
}
timeline.skip();assert.ok(Math.abs(timeline.treeCamera-3.85)<1e-12);
timeline.replay();assert.equal(timeline.elapsed,0);assert.equal(timeline.cameraZ,0);assert.equal(timeline.reveal,0);
timeline.update(.1);timeline.skip();assert.equal(timeline.active,false);assert.equal(timeline.reveal,1);
timeline.skip();assert.equal(timeline.active,false,'Skip is idempotent');
const reduced=new IntroTimeline(true);assert.equal(reduced.active,false);
reduced.replay();assert.equal(reduced.active,false,'Reduced motion never starts a moving camera');
for(const fps of [15,30,60,120]){
  const t=new IntroTimeline();for(let n=0;n<4*fps;n++)t.update(1/fps);
  assert.ok(Math.abs(t.elapsed-4)<1e-10,'Frame-rate independent clock');
  assert.ok(Math.abs(t.cameraZ-newCameraAtFour())<1e-9);
}
function newCameraAtFour(){const t=new IntroTimeline();t.elapsed=4;return t.cameraZ;}
const near={},far={},close={};
assert.ok(introProject(2,1,12,0,1280,720,near));
assert.ok(introProject(2,1,30,0,1280,720,far));
introProject(2,1,12,5,1280,720,close);
assert.ok(near.scale>far.scale,'Stars have actual depth');
assert.ok(close.x-near.x>0,'Camera approach changes perspective');
assert.equal(introProject(1,1,5,5,390,844,{}),false,'Near-plane clipping');
for(const [w,h] of [[320,568],[390,844],[1280,720]]){
  const p={};assert.ok(introProject(1,1,14,8.4,w,h,p));assert.ok(Number.isFinite(p.scale));
  const L={w,h,cx:w*(w/h>1.1?.56:.5),cy:h*.51,scale:Math.min(h*.65,w*.91)};
  const first=ceremonyLayout(L,4.8,{}),last=ceremonyLayout(L,13.2,{});
  assert.ok(Math.abs(last.cx-L.cx)<1e-8);assert.ok(Math.abs(last.cy-L.cy)<1e-8);
  const base=L.cy+L.scale*.5;
  assert.ok(Math.abs(first.cy+L.scale*.5-base)<1e-8,'Emitter starts at the final tree base');
  for(const t of [4.8,6.2,8.2,11.9,13.2]){
    const view=ceremonyLayout(L,t,{});
    assert.equal(view.cx,L.cx);assert.equal(view.cy,L.cy,'No moving water base');
  }
  const D=meteorDestination(L,{}),impact={},entry={};
  introProject(D.x,D.y,12.1,8.4,w,h,impact);
  introProject(D.x-11,D.y-3.6,14.7,0,w,h,entry);
  assert.ok(Math.abs(impact.x-L.cx)<1e-8&&Math.abs(impact.y-base)<1e-8,'Meteor hits the stationary water / tree base');
  assert.ok(entry.x<impact.x,'Leading meteor flies from left to right');
}
let chosen=0;
for(let i=0;i<1000;i++){
  const seed=i/1000,B=bubblePosition(seed,6,{});
  assert.equal(B.visibility,0);assert.equal(B.y,.5,'Bubbles originate on the water');
  bubblePosition(seed,8.1,B);assert.ok(B.y<=.5&&B.y>=-.53);
  if(B.selected)chosen++;
  bubblePosition(seed,11.9,B);assert.ok(Math.abs(B.formation-1)<1e-12);assert.equal(B.visibility,1);
  for(const val of [B.x,B.y,B.z])assert.ok(Number.isFinite(val));
}
assert.ok(chosen>25&&chosen<60,'Denser, bounded bubble density');
console.log('Passed full ceremony phases, time, pause, skip/replay, reduced motion, camera, emitter and bubble handoff tests.');
