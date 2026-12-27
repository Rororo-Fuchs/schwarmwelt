import {test} from 'node:test';
import assert from 'node:assert/strict';
import {World,RNG,SCENARIOS} from '../model.mjs';
test('valid seed and scenario controls',()=>{
  assert.throws(()=>new World(-1));assert.throws(()=>new World(1,'unknown'));
  assert.equal(new World(23,'baseline').spec.previous,true);
  assert.equal(new World(23,'noSequence').spec.previous,false);
  assert.equal(new World(23,'imitation').spec.estimate,false);
  assert.equal(new World(23,'imitation').spec.expression,false);
  assert.equal(new World(23,'mixing').spec.permeability,1);
  assert.equal(new World(23,'trace').spec.trace,true);
});
test('fixed sequence in the JS adapter; snapshot does not change RNG or model',()=>{
  const a=new World(23),b=new World(23),c=new World(24);
  for(let i=0;i<60;i++){a.step();a.snapshot();b.step();c.step()}
  assert.deepEqual(a.snapshot(),b.snapshot());assert.notDeepEqual(a.snapshot(),c.snapshot());
  assert.deepEqual(a.agents,b.agents);
  const x=new RNG(23),y=new RNG(23);for(let i=0;i<100;i++)assert.equal(x.gauss(1),y.gauss(1));
});
for(const scenario of Object.keys(SCENARIOS))test('48 agents, disjoint actual pairs and 8 pulses: '+scenario,()=>{
  const w=new World(23,scenario);
  for(let n=0;n<150;n++){
    const pairs=w.step(),ids=new Set();
    assert.equal(w.agents.length,48);
    for(const a of w.agents){
      assert.ok(a.x>=0&&a.x<1&&a.y>=0&&a.y<1);assert.ok(a.va>=-1&&a.va<=1&&a.vb>=0&&a.vb<=1);
      const belief=a.beliefs[(a.id+1)%48];
      assert.ok(Math.abs(belief.reduce((s,v)=>s+v,0)-1)<1e-12);
    }
    for(const p of pairs){assert.ok(!ids.has(p.left)&&!ids.has(p.right));ids.add(p.left);ids.add(p.right);
      assert.equal(w.agents[p.left].zone,p.zone);assert.equal(w.agents[p.right].zone,p.zone);assert.equal(p.pulses.length,8);
      for(const q of p.pulses){assert.ok(Number.isInteger(q.a)&&q.a>=0&&q.a<5);assert.ok(Number.isInteger(q.b)&&q.b>=0&&q.b<5);assert.ok(q.estimateA>=0&&q.estimateA<4)}
    }
  }
  assert.equal(w.tick,150);assert.ok(w.history.length<=300);
  if(scenario==='trace'){assert.ok(w.traces.size>0);for(const row of w.traces.values())for(const x of row)assert.ok(Math.abs(x)<=6)}
  else assert.equal(w.traces.size,0);
});
test('turnover uses six slots, resets private state and reciprocal beliefs',()=>{
  const w=new World(23);w.tick=1199;w.step();assert.equal(w.turnovers,1);assert.equal(w.replaced.length,6);
  for(const id of w.replaced){assert.equal(w.agents[id].age,0);for(const a of w.agents)assert.deepEqual(a.beliefs[id],[.25,.25,.25,.25]);}
  w.step();assert.equal(w.replaced.length,0);for(const a of w.agents)assert.ok(a.age>=1);
});
test('a change in previous-symbol availability actually selects different policy indices',()=>{
  const a=new World(23),b=new World(23,'noSequence'),c=new World(23,'imitation');
  assert.notEqual(a.logits(a.agents[0],1,2),a.logits(a.agents[0],1,3));
  assert.equal(b.logits(b.agents[0],1,2),b.logits(b.agents[0],1,3));
  assert.equal(c.logits(c.agents[0],1,2),c.logits(c.agents[0],3,2));
});
