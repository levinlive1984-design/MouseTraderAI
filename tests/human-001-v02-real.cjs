// Research only: unchanged fixed Bitstamp training partition, no validation/exam bars.
const H=require('../brains/human-library/HUMAN-001.js'),p=require('../brains/human-library/HUMAN-001.json').researchParameters;
const M=require(require('path').resolve(process.argv[2])),raw=require(require('path').resolve(process.argv[3]));const bars=M.validate(raw).filter(b=>b.t<M.T1),days=[];
for(const b of bars){const t=Math.floor(b.t/M.D)*M.D;let d=days.at(-1);if(!d||d.t!==t)days.push({...b,t,n:1});else{d.h=Math.max(d.h,b.h);d.l=Math.min(d.l,b.l);d.c=b.c;d.v+=b.v;d.n++;}}
const assert=require('node:assert/strict');
for(const [tf,bs] of [['1D',days.filter(b=>b.n===6&&b.t>=M.T0)],['4H',bars.filter(b=>b.t>=M.T0)]]){
 const setups=H.breakouts(bs,p);let observations=0,near=0,withoutNear=0,earlyTouch=0,invalid=0,ambiguous=0,anchorsSkipped=0;const outcomes={};
 for(const s of setups){assert.deepEqual(H.breakouts(bs.slice(0,s.breakIndex+1),p),setups.filter(x=>x.breakIndex<=s.breakIndex));const p1=s.top.sourceHigh;if(p1<=s.sweepLow){anchorsSkipped++;continue;}let firstNear=null,seenNear=false,early=false,hasInvalid=false;
  for(let i=s.breakIndex+1;i<=Math.min(s.breakIndex+10,bs.length-1);i++){const x=H.plan(bs,s,i,{p1,pullbackTolerance:p.pullbackTolerance});assert.deepEqual(x,H.plan(bs.slice(0,i+1),s,i,{p1,pullbackTolerance:p.pullbackTolerance}));assert.equal(x.stopLoss,s.sweepLow);assert.equal(x.entryConfirmed,false);assert.equal(x.guaranteed,false);observations++;if(x.status==='invalidated'){hasInvalid=true;break;}if(x.targetSelectionUncertain)ambiguous++;if(!seenNear&&x.tp1Touched&&!x.pullback.near)early=true;if(x.pullback.near){seenNear=true;if(!firstNear&&x.status==='preferred-pullback-observed')firstNear=x;}}
  if(seenNear)near++;else withoutNear++;if(early)earlyTouch++;if(hasInvalid)invalid++;
  if(firstNear){const r=H.review(bs,firstNear,{through:Math.min(firstNear.decisionIndex+20,bs.length-1)});outcomes[r.outcome]=(outcomes[r.outcome]||0)+1;}
 }
 console.log(JSON.stringify({tf,bars:bs.length,breakouts:setups.length,observations,near,withoutNear,earlyTouch,invalid,ambiguous,anchorsSkipped,hypotheticalOutcomes:outcomes,actualEntries:0}));
}
