// The filter receives only events, never a vehicle ID, hidden arrival or future delay.
// Half-second positions are delivered up to the physical clock only.
// A stop needs two equal consecutive fixes. The filter indexes events by
// projected arrival, without access to future passage time or vehicle rank.
function observe(points,step){
  const now=step*2;
  const fixes=[];
  for(const [s,x] of points){
    if(s>now)break;
    fixes.push([s,x]);
  }
  let event=null;
  for(let i=0;i<fixes.length;i++){
    const [s,x]=fixes[i];
    if(x!==0 && x!==fixes[i+1]?.[1])continue;
    const t=Math.round((s+x/15)/2);
    if(t<=step)event=[t,Math.round(x/7.5)];
    break;
  }
  return {fixes,event};
}
const opportunities=[1,3,5,10];
function probeUpdate(prior,t,report,a=.5,phi=.2){
  const green=t>4, rate=opportunities.includes(t)?a:0;
  const weights=Array(prior.length+1).fill(0);
  for(const [before,w] of prior.entries()){
    for(const arrives of [0,1]){
      const after=Math.max(0,before+arrives-Number(green));
      const seen=arrives?phi:0;
      const cell=green&&before===0?0:before+1;
      const match=report===null?1-seen:report===cell?seen:0;
      weights[after]+=w*(arrives?rate:1-rate)*match;
    }
  }
  const likelihood=weights.reduce((x,y)=>x+y,0);
  if(likelihood<=0)throw new RangeError('Impossible observation');
  return {likelihood,post:weights.map(w=>w/likelihood)};
}
function opening(a=.5,phi=.2){
  let prior=[1];
  for(let t=1;t<=4;t++)prior=probeUpdate(prior,t,null,a,phi).post;
  return {prior,events:[null,0,2,3].map(cell=>probeUpdate(prior,5,cell,a,phi))};
}
function replayReports(reports,until=10,a=.5,phi=.2){
  let p=[1];
  return Array.from({length:until},(_,i)=>{
    const t=i+1;
    const report=reports.find(entry=>entry[0]===t)?.[1]??null;
    const update=probeUpdate(p,t,report,a,phi);
    p=update.post;
    const quantile=level=>{let z=0;return p.findIndex(v=>(z+=v)>=level-1e-12)};
    return {t,report,p,likelihood:update.likelihood,
      y:p.reduce((s,v,j)=>s+j*v,0),lo:quantile(.1),hi:quantile(.9),p0:p[0]};
  });
}
function physicalProbe(t,n){
  const at=2*t, distance=n*7.5;
  const cross=n?2*(4+n):at;
  return [[at-6,90],[at-distance/15,distance],[cross-distance/15,distance],[cross,0]];
}
if(typeof module!=='undefined' && module.exports)module.exports={observe,probeUpdate,opening,replayReports,physicalProbe};
