/* v0.3.3: Deterministic champion inheritance, isolated from the trading engine.
   Parent brain weights and all prior checkpoints remain unchanged. */
import crypto from 'node:crypto';

const sha256 = value => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const MUTATION_RATES = Object.freeze([0.01, 0.035, 0.08]);

function generator(seed) {
  let x = (seed >>> 0) || 1;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return (x + 0.5) / 4294967296;
  };
}
function gaussian(random) {
  return Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
}
// Mouse A sees base(107)+account(7); B adds extra(11); C adds third(13).
// Transfer only matching semantic input positions. New inputs start at zero.
// This permits future champions A, B or C to seed all three descendants.
export const INPUT_LAYOUT = Object.freeze({base:107,extra:11,third:13,account:7});
const expectedSizes=[114,125,138];
export function projectParentWeights(parent, parentIndex, targetIndex) {
  if (![0,1,2].includes(parentIndex) || ![0,1,2].includes(targetIndex) ||
      parent.size !== expectedSizes[parentIndex]) throw Error('ABC 特徵尺寸與原架構不符');
  const {base,extra,third,account}=INPUT_LAYOUT;
  const hasExtra=parentIndex>=1, hasThird=parentIndex===2;
  return parent.W.map(row=>{
    const common=row.slice(0,base);
    let offset=base;
    const extras=hasExtra?row.slice(offset,offset+extra):Array(extra).fill(0);
    if(hasExtra)offset+=extra;
    const thirdParty=hasThird?row.slice(offset,offset+third):Array(third).fill(0);
    if(hasThird)offset+=third;
    const accountWeights=row.slice(offset,offset+account);
    if(accountWeights.length!==account || row.length!==offset+account)throw Error('冠軍輸入特徵對應失敗');
    return common.concat(targetIndex>=1?extras:[],targetIndex===2?thirdParty:[],accountWeights);
  });
}
function mutated(matrix, random, rate) {
  const values = matrix.flat(Infinity);
  const rms = Math.sqrt(values.reduce((sum, x) => sum + x * x, 0) / values.length);
  const sigma = Math.max(rms, 0.02) * rate;
  const map = x => Array.isArray(x) ? x.map(map) : x + gaussian(random) * sigma;
  return map(matrix);
}

/** Build three distinct direct offspring of the *selected* incumbent mouse. */
export function makeChildren({ championPack, champion, Brain, seed, generation, perRound, seedFor, sizes }) {
  if (!championPack || !champion || championPack.evolution?.winner !== champion.id)
    throw Error('冠軍 ID 不一致：停止演化，避免繼承錯誤大腦');
  if (!Array.isArray(championPack.brains) || championPack.brains.length !== 3 ||
      sha256(championPack.brains) !== champion.brainHash)
    throw Error('冠軍存檔雜湊不一致：停止演化');
  if (!Array.isArray(sizes) || sizes.some((n,i)=>n!==expectedSizes[i]) ||
      !Number.isInteger(generation) || generation <= champion.generation ||
      !Number.isInteger(seed) || !Number.isInteger(perRound) || perRound <= 0 ||
      typeof seedFor !== 'function')
    throw Error('冠軍繼承參數不正確');
  const parentIndex = championPack.evolution.mouse;
  if (parentIndex !== champion.mouse || ![0, 1, 2].includes(parentIndex))
    throw Error('冠軍 ABC 身分不一致');
  const parent = championPack.brains[parentIndex];
  Brain.load(parent); // Check shape without modifying the source file.
  if (!Number.isSafeInteger(parent.updates) || parent.updates < perRound)
    throw Error('冠軍學習更新次數異常');

  const parentsBefore = sha256(championPack.brains);
  const brains = MUTATION_RATES.map((rate, i) => {
    const childSeed = seedFor(seed, generation, i);
    const random = generator(childSeed);
    const adaptedWeights=projectParentWeights(parent,parentIndex,i);
    const child = Brain.load({ ...parent, size:sizes[i], W:adaptedWeights, seed:childSeed });
    for (const key of ['W', 'B', 'V', 'C']) child[key] = mutated(child[key], random, rate);
    if (child.updates !== parent.updates || child.size !== sizes[i])
      throw Error('子代大腦繼承驗證失敗');
    return child;
  });
  if (parentsBefore !== sha256(championPack.brains)) throw Error('冠軍大腦遭到改寫');
  if (new Set(brains.map(b => sha256(b.save()))).size !== 3 ||
      brains.some(b => sha256(b.save()) === sha256(parent)))
    throw Error('ABC 子代未產生三組不同權重');

  const lineage = {
    version: 1,
    mode: 'champion-inheritance',
    parentId: champion.id,
    parentGeneration: champion.generation,
    parentMouse: parentIndex,
    parentBrainHash: sha256(parent),
    parentPackHash: parentsBefore,
    featureMapping: 'aligned-input-v1',
    parentInputSize: parent.size,
    childInputSizes: brains.map(b=>b.size),
    baseUpdates: brains.map(b => b.updates),
    mutationRates: [...MUTATION_RATES],
    genesisHashes: brains.map(b => sha256(b.save()))
  };
  return { brains, lineage };
}

/** Validate legacy and offspring checkpoints, retaining actual lifetime updates. */
export function validCheckpoint(pack, epoch, perRound, sizes) {
  if (!pack || !Array.isArray(pack.brains) || pack.brains.length !== 3 ||
      !Number.isInteger(epoch) || epoch < 1 || epoch > 500 ||
      !Number.isInteger(perRound) || perRound < 1 || !Array.isArray(sizes) || sizes.length !== 3) return false;
  const lineage = pack.evolution?.inheritance;
  if (lineage && (
    lineage.version !== 1 || lineage.mode !== 'champion-inheritance' ||
    !/^G\d+-[ABC]$/.test(lineage.parentId || '') ||
    !/^[a-f0-9]{64}$/.test(lineage.parentBrainHash || '') ||
    !/^[a-f0-9]{64}$/.test(lineage.parentPackHash || '') ||
    lineage.featureMapping !== 'aligned-input-v1' ||
    !Array.isArray(lineage.childInputSizes) || lineage.childInputSizes.length !== 3 ||
    lineage.childInputSizes.some((n,i)=>n!==sizes[i]) ||
    !Array.isArray(lineage.baseUpdates) || lineage.baseUpdates.length !== 3 ||
    lineage.baseUpdates.some(n => !Number.isSafeInteger(n) || n < 0) ||
    !Array.isArray(lineage.mutationRates) || lineage.mutationRates.length !== 3 ||
    lineage.mutationRates.some(n=>!Number.isFinite(n)||n<=0) ||
    !Array.isArray(lineage.genesisHashes) || lineage.genesisHashes.length !== 3 ||
    lineage.genesisHashes.some(h=>!(/^[a-f0-9]{64}$/.test(h)))
  )) return false;
  return pack.brains.every((brain, i) =>
    brain.size === sizes[i] &&
    brain.updates === (lineage ? lineage.baseUpdates[i] : 0) + epoch * perRound
  );
}
