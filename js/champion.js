/* Shared, deterministic selection rules. No policy weights or rewards are changed. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MTChampion=api;})(globalThis,function(){'use strict';
const RULES=[['ret','淨報酬率','≥ +50%',50,'min'],['win','交易勝率','≥ 45%',45,'min'],['pf','獲利因子 PF','≥ 1.50',1.5,'min'],['maxDD','最大回撤','≤ 20%',20,'max'],['n','交易筆數','≥ 300',300,'min'],['bullNet','牛市淨盈利','> 0 USD',0,'positive'],['bearNet','熊市淨盈利','> 0 USD',0,'positive']];
function gates(m={}){return RULES.map(([key,name,target,limit,op])=>{let v=m[key];return{key,name,target,value:Number.isFinite(v)?v:null,pass:Number.isFinite(v)&&(op==='min'?v>=limit:op==='max'?v<=limit:v>0)};});}
function rank(c){const m=c.metrics;return [gates(m).filter(x=>x.pass).length,Number.isFinite(m.pf)?m.pf:-1,Number.isFinite(m.ret)?m.ret:-Infinity,Number.isFinite(m.maxDD)?-m.maxDD:-Infinity];}
function better(a,b){if(!b)return true;const x=rank(a),y=rank(b);for(let i=0;i<x.length;i++){if(x[i]>y[i])return true;if(x[i]<y[i])return false;}return false;}
function splitTrades(trades){const x={bullNet:0,bearNet:0,bullN:0,bearN:0};for(const t of trades){if(!Number.isFinite(t.entryTime)||!Number.isFinite(t.net))throw Error('Invalid trade for cycle attribution');let k=t.entryTime<Date.parse('2021-11-08T00:00:00Z')?'bull':'bear';x[k+'Net']+=t.net;x[k+'N']++;}return x;}
function seed(base,g,i){let x=(base+Math.imul(g*3+i+1,0x9e3779b9))>>>0;x^=x>>>16;x=Math.imul(x,0x85ebca6b);x^=x>>>13;x=Math.imul(x,0xc2b2ae35);return (x^(x>>>16))>>>0||1;}
return{RULES,gates,better,splitTrades,seed};});
