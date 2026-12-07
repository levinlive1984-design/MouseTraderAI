/* Optional integration for the separate MouseTraderAI MCP Worker.
 * This is NOT the existing Worker entrypoint. Use a frozen brain and its actual decision.
 * Read-only; no training or trade execution. */
import '../../js/adaptive-confidence.js';
const Q=globalThis.MTConfidence;
export async function adaptiveQuality({championPack,decision,symbol,modelRef='main',repository,state,brainSHA256,fetcher=fetch}){
  const p=championPack,i=p?.evolution?.mouse,brain=p?.brains?.[i];
  if(!brain||decision?.model!==p.evolution?.winner||decision?.modelSavedAt!==p.savedAt||!Number.isFinite(decision?.score))return {status:'stale',score:null,verified:false};
  if(!/^(main|[0-9a-f]{40})$/.test(modelRef))return {status:'unavailable',score:null,verified:false};
  const m={id:p.evolution.winner,savedAt:p.savedAt,weightKey:Q.weightKey(brain)};
  const s={...decision,state:state??decision.state};
  if(s.direction==='wait'||!['BTC','BTC_USDT_PERP'].includes(symbol))return Q.evaluate(null,m,s,symbol);
  if(typeof repository!=='string'||! /^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(repository))return {status:'unavailable',score:null,verified:false};
  const root='https://raw.githubusercontent.com/'+repository+'/';
  try{const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),10000);let pack;try{const res=await fetcher(root+modelRef+'/brains/adaptive-confidence.json',{signal:ac.signal,cache:'no-store'});if(!res.ok)throw Error('HTTP '+res.status);pack=await res.json();}finally{clearTimeout(timer);}if(brainSHA256&&pack.provenance?.championSHA256!==brainSHA256)return {status:'stale',score:null,verified:false};return Q.evaluate(pack,m,s,symbol);}catch{return {status:'unavailable',score:null,verified:false};}
}
