const test = require('node:test');
const assert = require('node:assert/strict');
const { maps, terrain, shortest, trainable, update } = require('./model.js');

test('grid boundaries and obstacles block movement without row wrapping',()=>{
  const world = terrain(['..#.', '....']);
  assert.deepEqual(world.next[1],[1,1,5,0]);
  assert.deepEqual(world.next[4],[0,5,4,4]);
  assert.deepEqual(world.next[3],[3,3,7,3]);
});
test('BFS finds a detour and reports an isolated goal',()=>{
  assert.deepEqual(shortest(terrain(['....','..#.','....'])).length,6);
  assert.deepEqual(shortest(terrain(['.#.','.#.'])),[]);
});
test('terminal rewards have no bootstrap term',()=>{
  assert.equal(update(4,30,999,true,.5),17);
  assert.equal(update(4,-1,10,false,.5,.5),4);
});
test('an unreachable episode terminates at the time limit',()=>{
  const a=trainable(terrain(['.#.','.#.']));
  const episode=a.episode();
  assert.equal(episode.steps,24);
  assert.equal(episode.success,false);
});
test('evaluation distinguishes unknown states, cycles and arrival',()=>{
  const a=trainable(terrain(['..','..']));
  assert.equal(a.evaluate().status,'unseen');
  a.q[2][1]=2;
  a.q[3][3]=2;
  assert.equal(a.evaluate().status,'loop');
  a.q[3][0]=3;
  assert.deepEqual(a.evaluate(),{route:[2,3,1],status:'arrived'});
});
test('inspecting a policy cannot change future training',()=>{
  const world=terrain(maps[0]);
  const a=trainable(world),b=trainable(world);
  for(let n=0;n<60;n++) {
    a.episode(); a.evaluate(); b.episode();
  }
  assert.deepEqual(a.q,b.q);
});
maps.forEach((rows,i)=>test('default training solves terrain '+(i+1)+' at BFS length',()=>{
  const world=terrain(rows);
  const a=trainable(world);
  for(let n=0;n<250;n++) a.episode();
  const {route,status}=a.evaluate();
  assert.equal(status,'arrived');
  assert.equal(route.length,shortest(world).length);
  assert.equal(route.length-1,[16,18,18][i]);
  route.slice(1).forEach((s,j)=>assert.ok(world.next[route[j]].includes(s)));
}));
