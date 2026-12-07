const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const B = require('../js/brain.js');
const C = require('../js/champion.js');
const M = require('../js/market.js');
const E = require('../vendor/monitor-engine.js');
const hash = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const championPack = JSON.parse(fs.readFileSync('brains/champion.json'));
const status = JSON.parse(fs.readFileSync('evolution/status.json'));
const {makeChildren,validCheckpoint,MUTATION_RATES,projectParentWeights} = require('../tools/inheritance.mjs');
const parentIndex=championPack.evolution.mouse;
const parent=championPack.brains[parentIndex];
const data = { championPack,champion:status.champion,Brain:B.Brain,seed:20261206,generation:Math.max(status.generation,status.champion.generation+1),perRound:8585,seedFor:C.seed,sizes:[114,125,138] };

test('current champion parent is pinned by actual incumbent pack hash and ABC identity',()=>{
  assert.match(status.champion.id,/^G\d+-[ABC]$/);
  assert.ok(status.generation>status.champion.generation);
  assert.equal(championPack.evolution.winner,status.champion.id);
  assert.equal(championPack.evolution.mouse,status.champion.mouse);
  assert.equal(hash(championPack.brains),status.champion.brainHash);
});
test('three offspring retain actual champion weights, history and lifetime updates',()=>{
  const before=hash(championPack);
  const {brains,lineage}=makeChildren(data);
  assert.equal(hash(championPack),before);
  assert.equal(lineage.parentId,status.champion.id);
  assert.equal(lineage.parentBrainHash,hash(parent));
  assert.equal(lineage.parentPackHash,status.champion.brainHash);
  assert.deepEqual(lineage.baseUpdates,[parent.updates,parent.updates,parent.updates]);
  assert.deepEqual(lineage.mutationRates,MUTATION_RATES);
  assert.equal(new Set(brains.map(b=>hash(b.save()))).size,3);
  assert.ok(brains.every((b,i)=>b.updates===parent.updates&&b.size===data.sizes[i]));
  for(let k=0;k<3;k++){
    const projection=projectParentWeights(parent,parentIndex,k);
    assert.deepEqual(projection[0].slice(0,107),parent.W[0].slice(0,107));
    assert.deepEqual(projection[0].slice(-7),parent.W[0].slice(-7));
  }
  assert.ok(brains.every(b=>b.W.some((row,j)=>row.some((x,k)=>x!==parent.W[j][k]))));
});
test('mutation repeatable per generation, next generation differs, champion untouched',()=>{
  const x=makeChildren(data).brains.map(b=>hash(b.save()));
  const y=makeChildren(data).brains.map(b=>hash(b.save()));
  const z=makeChildren({...data,generation:data.generation+1}).brains.map(b=>hash(b.save()));
  assert.deepEqual(x,y);
  assert.notDeepEqual(x,z);
  assert.equal(hash(championPack.brains),status.champion.brainHash);
});
test('reject mismatched winner, wrong pack hash and altered champion index',()=>{
  assert.throws(()=>makeChildren({...data,champion:{...status.champion,id:'G999-A'}}),/冠軍 ID/);
  assert.throws(()=>makeChildren({...data,championPack:{...championPack,brains:championPack.brains.toReversed()}}),/雜湊/);
  assert.throws(()=>makeChildren({...data,champion:{...status.champion,mouse:(parentIndex+1)%3}}),/身分/);
});
test('old 500-round checkpoints and inherited 25/500-round checkpoints both validate',()=>{
  const {brains,lineage}=makeChildren(data);
  const sizes=brains.map(b=>b.size),perRound=8585;
  assert.equal(validCheckpoint(championPack,500,perRound,sizes),true);
  for(const epoch of [25,50,500]){
    const pack={epoch,evolution:{generation:data.generation,inheritance:lineage},brains:brains.map(b=>({...b.save(),updates:b.updates+epoch*perRound}))};
    assert.equal(validCheckpoint(pack,epoch,perRound,sizes),true);
    pack.brains[0].updates--;
    assert.equal(validCheckpoint(pack,epoch,perRound,sizes),false);
  }
  assert.equal(validCheckpoint({epoch:25,brains:brains.map(b=>b.save())},25,perRound,sizes),false);
});
test('real BTCUSD full first-round training continues from current champion weights without mutating parent',()=>{
  const before=hash(championPack.brains);
  const {brains}=makeChildren(data);
  const raw=JSON.parse(fs.readFileSync('data/BTCUSD_4H.json','utf8'));
  const bars=M.validate(raw);
  assert.equal(M.fingerprint(bars),'862dd8af-32719');
  const rows=M.prepare(bars.filter(b=>b.t<M.T2),E);
  const session=new B.Session(rows,brains,'train',{fee:.001,slip:.0003});
  while(!session.done)session.step();
  assert.ok(session.i===session.end);
  assert.ok(brains.every(b=>b.updates===parent.updates+8585));
  assert.ok(session.accounts.every(a=>Number.isFinite(a.summary(rows[session.i].b.c).ret)));
  assert.equal(hash(championPack.brains),before);
});
test('future A or C champion can also seed every architecture without changing network or feature order',()=>{
  for(const mouse of [0,2]){
    const pack=structuredClone(championPack);
    const id=`G${String(status.champion.generation).padStart(3,'0')}-${'ABC'[mouse]}`;
    pack.evolution={...pack.evolution,winner:id,mouse};
    const champion={...status.champion,id,mouse,brainHash:hash(pack.brains)};
    const before=hash(pack);
    const {brains,lineage}=makeChildren({...data,championPack:pack,champion});
    assert.deepEqual(brains.map(x=>x.size),[114,125,138]);
    assert.deepEqual(lineage.baseUpdates,[parent.updates,parent.updates,parent.updates]);
    assert.equal(lineage.parentMouse,mouse);
    assert.equal(hash(pack),before);
    for(let target=0;target<3;target++){
      const projected=projectParentWeights(pack.brains[mouse],mouse,target);
      assert.equal(projected.length,20);
      assert.ok(projected.every(row=>row.length===data.sizes[target]));
      assert.deepEqual(projected[0].slice(-7),pack.brains[mouse].W[0].slice(-7));
      assert.deepEqual(projected[0].slice(0,107),pack.brains[mouse].W[0].slice(0,107));
    }
  }
});
