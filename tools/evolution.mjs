import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';import crypto from 'node:crypto';
const require=createRequire(import.meta.url),M=require('../js/market.js'),B=require('../js/brain.js'),C=require('../js/champion.js'),L=require('../js/learning.js'),E=require('../vendor/monitor-engine.js');
const O=require('../js/observer.js');
import {makeChildren, validCheckpoint} from './inheritance.mjs';
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');const dir=process.env.MT_STATE_DIR||base;
const read=(f,optional=false)=>{try{return JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));}catch(e){if(optional&&e.code==='ENOENT')return null;throw e;}};
function write(f,v){const p=path.join(dir,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p+'.tmp',JSON.stringify(v));fs.renameSync(p+'.tmp',p);}
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const cfg=read('evolution/config.json');if(!Number.isInteger(cfg.roundsPerCheckpoint)||cfg.roundsPerCheckpoint<1||cfg.roundsPerCheckpoint>100||cfg.roundsPerGeneration!==500||!Number.isSafeInteger(cfg.maxGenerations)||cfg.maxGenerations<1||!Number.isFinite(cfg.maxComputeHours)||cfg.maxComputeHours<=0||cfg.fee!==.001||cfg.slip!==.0003||!Number.isSafeInteger(cfg.seed))throw Error('Invalid configuration; 500 rounds and fixed costs required');
const opts={fee:cfg.fee,slip:cfg.slip},raw=JSON.parse(fs.readFileSync(path.join(base,'data/BTCUSD_4H.json'))),bars=M.validate(raw),finger=M.fingerprint(bars);if(raw.source!=='bitstamp'||finger!=='862dd8af-32719'||!M.coverage(bars).fullTrain||!M.coverage(bars).fullValidation)throw Error('Pinned market mismatch');
const original=read('brains/original-500.json');if(original.version!==1||original.source!=='bitstamp'||original.modelFlavor!=='sstate'||original.finger!==finger||original.epoch!==500||original.examStarted||original.examDone||original.settings.fee!==opts.fee||original.settings.slip!==opts.slip||original.brains.length!==3)throw Error('Incompatible original brain');
const originalHash=hash(original.brains),policyHash=hash({rounds:cfg.roundsPerGeneration,seed:cfg.seed,opts,finger,originalHash,rules:C.RULES,engine:['js/brain.js','js/market.js','vendor/monitor-engine.js','js/champion.js'].map(f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(base,f))).digest('hex'))});
let state=read('evolution/status.json',true)||{schema:1,policyHash,finger,generation:1,epoch:0,computeSeconds:0,history:[],champion:null,phase:'ready'};
if(state.policyHash!==policyHash)throw Error('Experiment identity changed; do not mix histories');
let incumbent=read('brains/champion.json',true),active=read('brains/challenger.json',true);
if(state.champion&&(!incumbent||incumbent.evolution?.winner!==state.champion.id||hash(incumbent.brains)!==state.champion.brainHash))throw Error('Champion checkpoint mismatch');
function publish(phase){state.phase=phase;state.updatedAt=new Date().toISOString();write('evolution/status.json',state);console.log(JSON.stringify({phase,generation:state.generation,epoch:state.epoch,champion:state.champion?.id??null,computeSeconds:state.computeSeconds}));}
function allowed(){return cfg.enabled&&state.phase!=='graduated'&&state.generation<=cfg.maxGenerations&&state.computeSeconds<cfg.maxComputeHours*3600;}
if(process.argv.includes('--status')){console.log(allowed()?'continue':'stop');process.exit(0);}
if(state.phase==='graduated'){console.log('Graduated; no further training');process.exit(0);}
if(!cfg.enabled){publish('paused');process.exit(0);}if(!allowed()){publish('budget');process.exit(0);}
const started=Date.now(); // Only prepare pre-exam rows; test data never enters selection or training.
const rows=M.prepare(bars.filter(b=>b.t<M.T2),E),sizes=rows.find(r=>r.ready).features.map(x=>x.length+7);const updates=new B.Session(rows,sizes.map((s,i)=>new B.Brain(s,i+1)),'train',opts);const perRound=updates.end-updates.start;
function models(p,epoch){if(!p||p.finger!==finger||p.dataFinger!==finger||p.epoch!==epoch||p.brains.length!==3||!validCheckpoint(p,epoch,perRound,sizes))throw Error('Checkpoint shape/round mismatch');return p.brains.map(B.Brain.load);}
function replay(bs,mode,capture=false){const s=new B.Session(rows,bs,mode,opts),frames=[];if(capture)frames.push(O.frame(s));while(!s.done){s.step();if(capture&&(s.done||(s.i-s.start)%60===0))frames.push(O.frame(s));}const summary=s.accounts.map(a=>a.summary(rows[s.i].b.c));return {s,summary,frames};}
function candidatePack(bs,g,epoch,learningHistory,history=[],inheritance=null){return{version:1,source:'bitstamp',finger,dataFinger:finger,modelFlavor:'sstate',epoch,validated:false,examStarted:false,examDone:false,history,learningHistory,rules:[[],[],[]],brains:bs.map(b=>b.save()),liveBrains:null,liveBase:0,settings:opts,session:null,savedAt:new Date().toISOString(),evolution:{generation:g,...(inheritance?{inheritance}:{})}};}
function evaluate(p,g){const bs=models(p,500),before=hash(bs.map(b=>b.save())),{s,summary,frames}=replay(bs,'validation',true);state.observer={mode:'validation',generation:g,round:500,frames};if(hash(bs.map(b=>b.save()))!==before)throw Error('Frozen validation changed weights');const candidates=summary.map((m,i)=>({id:`G${String(g).padStart(3,'0')}-${'ABC'[i]}`,generation:g,mouse:i,metrics:{...m,...C.splitTrades(s.accounts[i].trades)},brainHash:before}));let best=candidates.reduce((a,b)=>C.better(b,a)?b:a);let won=C.better(best,state.champion);if(won){const validationRecord={mode:'validation',epoch:500,from:rows[s.start].b.t,to:rows[s.i].b.t,summary,buyhold:(rows[s.i].b.c/rows[s.start].b.c-1)*100};incumbent={...p,history:[...p.history,validationRecord].slice(-100),rules:p.rules.map((rr,i)=>rr.map(z=>({...z,validation:B.evaluateRule(z,s.accounts[i].trades)}))),validated:C.gates(best.metrics).every(x=>x.pass),session:null,liveBrains:null,liveBase:0,evolution:{...p.evolution,generation:g,winner:best.id,mouse:best.mouse,graduated:C.gates(best.metrics).every(x=>x.pass)},savedAt:new Date().toISOString()};write('brains/champion.json',incumbent);state.champion=best;}state.history.push({generation:g,method:p.evolution?.inheritance?.mode||'legacy-random',parentId:p.evolution?.inheritance?.parentId||null,candidates,winner:best.id,promoted:won,champion:state.champion.id,championMetrics:state.champion.metrics,learningHistory:L.restore(p.learningHistory,p.history,500)});console.log('VALIDATION',JSON.stringify(candidates.map(c=>({id:c.id,ret:c.metrics.ret,pf:c.metrics.pf,win:c.metrics.win,maxDD:c.metrics.maxDD,gates:C.gates(c.metrics).filter(x=>x.pass).length}))));return C.gates(state.champion.metrics).every(x=>x.pass);}
if(!state.history.length||(process.env.GITHUB_ACTIONS==='true'&&!state.cloudBaselineVerified&&state.generation===1&&state.epoch===0&&state.history.length===1)){models(original,500);state.history=[];state.champion=null;const grad=evaluate(original,0);state.cloudBaselineVerified=process.env.GITHUB_ACTIONS==='true';state.computeSeconds+=(Date.now()-started)/1000;publish(grad?'graduated':'ready');process.exit(0);}
const g=state.generation;
let bs,history=[],learningHistory=[],inheritance=null;
if(state.epoch){
  if(active?.evolution?.generation!==g)throw Error('Challenger generation mismatch');
  if(g>=21 && active.evolution?.inheritance?.mode!=='champion-inheritance')
    throw Error('G021 起只能續跑冠軍繼承存檔；拒絕將舊隨機存檔冒充子代');
  bs=models(active,state.epoch);
  inheritance=active.evolution?.inheritance??null;
  learningHistory=L.restore(active.learningHistory,active.history,state.epoch);
  history=active.history;
}else if(state.champion){
  const children=makeChildren({championPack:incumbent,champion:state.champion,Brain:B.Brain,seed:cfg.seed,generation:g,perRound,seedFor:C.seed,sizes});
  bs=children.brains;inheritance=children.lineage;
  state.evolutionMethod='champion-inheritance-v1';
  console.log('INHERITED',JSON.stringify({generation:g,parent:inheritance.parentId,baseUpdates:inheritance.baseUpdates,mutationRates:inheritance.mutationRates,parentHash:inheritance.parentBrainHash}));
}else{
  // New experiment before the G000 incumbent is available; never reset an existing champion.
  throw Error('No verified champion available for offspring');
}
let finalRules=null;const limit=Math.min(500,state.epoch+cfg.roundsPerCheckpoint);while(state.epoch<limit){const {s,summary,frames}=replay(bs,'train',true);state.observer={mode:'train',generation:g,round:state.epoch+1,frames};history.push({mode:'train',epoch:state.epoch,from:rows[s.start].b.t,to:rows[s.i].b.t,summary,buyhold:(rows[s.i].b.c/rows[s.start].b.c-1)*100});if(history.length>100)history.shift();state.epoch++;if(state.epoch===500)finalRules=s.accounts.map(a=>B.discovery(a.trades));learningHistory.push({round:state.epoch,ret:summary.map(m=>m.ret)});if((state.epoch%5)===0)console.log(`G${g} ${state.epoch}/500`);if(Date.now()-started>15*60*1000||state.computeSeconds+(Date.now()-started)/1000>=cfg.maxComputeHours*3600)break;}
active=candidatePack(bs,g,state.epoch,learningHistory,history,inheritance);if(finalRules)active.rules=finalRules;write('brains/challenger.json',active);let phase='training';if(state.epoch===500){const grad=evaluate(active,g);state.generation++;state.epoch=0;phase=grad?'graduated':'ready';}state.computeSeconds+=(Date.now()-started)/1000;if(phase!=='graduated'&&(state.generation>cfg.maxGenerations||state.computeSeconds>=cfg.maxComputeHours*3600))phase='budget';publish(phase);
