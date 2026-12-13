import test from 'node:test';
import assert from 'node:assert/strict';
import { pose } from '../src/ui/pose.js';

const rest = Object.freeze({ grounded:true, x:0, y:0, vx:0, vy:0 });
test('gait follows travel and preserves facing after braking', () => {
  const a = pose(null,rest,0);
  const b = pose(a,{...rest,x:-10,vx:-160},.06);
  assert.ok(b.swing !== 0);
  assert.equal(b.face,-1);
  assert.equal(pose(b,{...rest,x:-10},.1).face,-1);
  assert.equal(pose(b,{...rest,x:500},.11).swing,0);
});
test('takeoff, descent and landing have distinct poses, no stale impacts', () => {
  const rise = pose(null,{...rest,grounded:false,vy:-300},0);
  const fall = pose(rise,{...rest,grounded:false,vy:500},.1);
  assert.ok(rise.air < 0 && fall.air > 0);
  const land = pose(fall,rest,.12);
  assert.ok(land.impact>0);
  assert.equal(pose(land,rest,.34).impact,0);
  assert.equal(pose(fall,rest,4).impact,0);
});
