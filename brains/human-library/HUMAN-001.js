/* HUMAN-001 v0.2.0 — executable research lesson, not a trained brain or a trading engine. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MTHuman001=api;})(globalThis,function(){'use strict';
function config(p){if(!p||!Number.isFinite(p.alignmentTolerance)||p.alignmentTolerance<0||p.alignmentTolerance>=1||![p.confirmationBars,p.structureBars,p.rapidBars].every(n=>Number.isInteger(n)&&n>0))throw Error('Explicit research parameters required');return p;}
function check(bars){if(!Array.isArray(bars)||bars.some(b=>!b||!['o','h','l','c'].every(k=>Number.isFinite(b[k])&&b[k]>0)||b.h<Math.max(b.o,b.c)||b.l>Math.min(b.o,b.c)))throw Error('Invalid closed OHLC bars');}
function fib(p0,p1){if(!Number.isFinite(p0)||!Number.isFinite(p1)||p0<=0||p1<=p0)throw Error('Long Fibonacci anchors require 0 < P0 < P1');const at=r=>p0*Math.pow(p1/p0,r);return {p0,p1,tp1:at(1.236),tp2:[at(1.5),at(1.618)]};}
function levels(bars,params){const p=config(params);check(bars);const out=[];for(let i=0;i+1<bars.length;i++){const x=bars[i],y=bars[i+1],top=x.c>x.o&&y.c<y.o,bottom=x.c<x.o&&y.c>y.o;if(!top&&!bottom||Math.abs(y.o-x.c)/x.c>p.alignmentTolerance)continue;for(let j=i+1;j<=Math.min(i+p.confirmationBars,bars.length-1);j++){if(top?bars[j].c<x.l:bars[j].c>x.h){out.push({kind:top?'top':'bottom',price:x.c,sourceIndex:i,confirmedAt:j,sourceHigh:x.h,sourceLow:x.l});break;}}}return out.sort((a,b)=>a.confirmedAt-b.confirmedAt||a.sourceIndex-b.sourceIndex);}
function scanCore(bars,params,breakOnly=false){const p=config(params),ls=levels(bars,p),out=[],active=[];let k=0,pending=null;for(let i=0;i<bars.length;i++){const b=bars[i];while(k<ls.length&&ls[k].confirmedAt<i)active.push(ls[k++]);for(let j=active.length-1;j>=0;j--)if(active[j].sourceIndex<i-p.structureBars)active.splice(j,1);if(pending){if(pending.breakIndex===null){if(i-pending.sweepIndex>p.rapidBars)pending=null;else {pending.sweepLow=Math.min(pending.sweepLow,b.l);if(i>pending.sweepIndex&&b.c>pending.top.price){pending.breakIndex=i;if(breakOnly)out.push({...pending});}}}else if(i>pending.breakIndex){if(b.c<pending.sweepLow)pending=null;else if(b.c<bars[i-1].c){if(!breakOnly)out.push({...pending,pullbackIndex:i,pullbackClose:b.c,entryConfirmed:false,stopLoss:null,targets:null,status:'pullback-observed-await-entry-and-anchors'});pending=null;}}}if(!pending){const bottoms=active.filter(x=>x.kind==='bottom'&&b.l<x.price).sort((a,b)=>b.price-a.price||b.sourceIndex-a.sourceIndex);const bottom=bottoms[0];if(bottom){const tops=active.filter(x=>x.kind==='top'&&x.price>bottom.price&&x.sourceIndex>bottom.sourceIndex).sort((a,b)=>a.price-b.price||b.sourceIndex-a.sourceIndex);if(tops.length)pending={sweepIndex:i,sweepLow:b.l,bottom,top:tops[0],breakIndex:null};}}for(let j=active.length-1;j>=0;j--){const x=active[j];if(x.kind==='top'?b.c>x.price:b.l<x.price)active.splice(j,1);}}return out;}
function scan(bars,params){return scanCore(bars,params);}
function breakouts(bars,params){return scanCore(bars,params,true);}
// A plan is an observation at a CLOSED candle, never an order or a probability.
function plan(bars,setup,decisionIndex,options){
 const {p1,pullbackTolerance}=options||{};
 if(!Number.isFinite(pullbackTolerance)||pullbackTolerance<0||pullbackTolerance>=1)throw Error('Explicit pullback research tolerance required');
 const {sweepIndex,breakIndex,sweepLow,bottom,top}=setup||{};
 if(![sweepIndex,breakIndex,decisionIndex].every(Number.isInteger)||sweepIndex<0||breakIndex<=sweepIndex||decisionIndex<=breakIndex||decisionIndex>=bars.length||!Number.isFinite(bottom?.price)||bottom.price<=0||!Number.isFinite(top?.price))throw Error('Invalid causal setup');
 const past=bars.slice(sweepIndex,decisionIndex+1);check(past);
 if(bars[sweepIndex].l>=bottom.price||bars[breakIndex].c<=top.price||Math.min(...bars.slice(sweepIndex,breakIndex+1).map(b=>b.l))!==sweepLow)throw Error('Setup not confirmed by bars');
 const f=fib(sweepLow,p1),b=bars[decisionIndex],after=bars.slice(breakIndex+1,decisionIndex+1);
 const anchorIndex=sweepIndex+past.findIndex(b=>b.l===sweepLow),anchorBar=bars[anchorIndex];
 const sinceAnchor=bars.slice(anchorIndex+1,decisionIndex+1);
 const firstTouch=sinceAnchor.findIndex(b=>b.h>=f.tp1),tp1Touched=firstTouch!==-1;
 const targetSelectionUncertain=(!tp1Touched&&anchorBar.h>=f.tp1)||(tp1Touched&&anchorBar.h>=f.tp2[0]&&!sinceAnchor.some(b=>b.h>=f.tp2[0]));
 const target=tp1Touched?{kind:'tp2',low:f.tp2[0],high:f.tp2[1]}:{kind:'tp1',low:f.tp1,high:f.tp1};
 target.alreadyTouched=sinceAnchor.some(b=>b.h>=target.low);
 const low=bottom.price*(1-pullbackTolerance),high=bottom.price*(1+pullbackTolerance),near=b.l<=high&&b.l>=low;
 const invalidated=after.some(b=>b.l<=f.p0);
 const status=invalidated?'invalidated':targetSelectionUncertain?'anchor-touch-ambiguous':target.alreadyTouched?'target-already-touched':b.c>=target.low?'target-not-ahead':near?'preferred-pullback-observed':'outside-preferred-pullback';
 return {id:'HUMAN-001',decisionIndex,breakIndex,sweepIndex,anchorIndex,targetSelectionUncertain,anchor:{p0:f.p0,p1:f.p1},stopLoss:f.p0,target,tp1Touched,tp1FirstTouchIndex:tp1Touched?anchorIndex+1+firstTouch:null,pullback:{near,low,high,reference:bottom.price},status,entryConfirmed:false,guaranteed:false,probability:null,optional:true};
}
// An explicitly requested hypothetical next-open trial, not the student's actual trade.
// Stop/target in one OHLC bar: sequence unknown; no optimistic win assumption.
function review(bars,p,{through}={}){
 if(!p||!Number.isInteger(p.decisionIndex)||!Number.isInteger(through)||through<p.decisionIndex||through>=bars.length)throw Error('Invalid review horizon');
 const from=p.decisionIndex+1,base={decisionIndex:p.decisionIndex,through,hypothetical:true,upperZoneReached:false};
 if(p.status==='invalidated'||p.status==='anchor-touch-ambiguous'||p.status==='target-already-touched'||p.status==='target-not-ahead')return {...base,outcome:'no-entry',reason:p.status};
 if(from>through)return {...base,outcome:'unresolved',reason:'no subsequent bar'};
 const future=bars.slice(from,through+1);check(future);
 const entry=future[0].o;if(entry<=p.stopLoss||entry>=p.target.low)return {...base,outcome:'no-entry',reason:'next open outside stop/target interval'};
 for(let i=from;i<=through;i++){
  const b=bars[i],sl=b.l<=p.stopLoss,tp=b.h>=p.target.low;
  if(b.o<=p.stopLoss)return {...base,entry,at:i,outcome:'stop',gap:true};
  if(b.o>=p.target.low)return {...base,entry,at:i,outcome:p.target.kind==='tp2'?'target-zone-touched':'target-touched',upperZoneReached:b.o>=p.target.high,gap:true};
  if(sl&&tp)return {...base,entry,at:i,outcome:'ambiguous'};
  if(sl)return {...base,entry,at:i,outcome:'stop'};
  if(tp)return {...base,entry,at:i,outcome:p.target.kind==='tp2'?'target-zone-touched':'target-touched',upperZoneReached:b.h>=p.target.high};
 }
 return {...base,entry,outcome:'unresolved'};
}
return {id:'HUMAN-001',version:'0.2.0',fib,levels,scan,breakouts,plan,review};});
