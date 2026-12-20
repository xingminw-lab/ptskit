// Change one offset at a time. Hold entry vehicles and other signals fixed.
// Run with node examples/offset-scan.cjs [--rows] [seed], no dependencies.
const model=require('../interactive/arterial.js')(Number(process.argv.find((v,i)=>i>1 && /^\d+$/.test(v)) || 2026));
function compare(plan) {
  const p=model.forecast(plan,false), s=model.replay(plan);
  return {predicted:p.delay, simulated:s.delay, stopsP:p.stops, stopsS:s.stops,
          error:p.delay-s.delay, absolutePct:100*Math.abs(p.delay-s.delay)/s.delay,
          stopPct:100*Math.abs(p.stops-s.stops)/s.stops,
          southError:p.paths[0].delay-s.paths[0].delay, northError:p.paths[1].delay-s.paths[1].delay};
}
const raw=[], decisions=[];
const argmin=(rows,k)=>rows.reduce((a,b)=>b[k]<a[k]-1e-9?b:a);
const round=(_,v)=>typeof v==='number'?Number(v.toFixed(5)):v;
const ref=compare(model.base);
for(let i=0;i<6;i++){
  const rows=[];
  for(let t=-22;t<=22;t++){
    const plan=model.base.slice();
    plan[i]=model.mod(plan[i]+t);
    const row={site:'ABCDEF'[i],shift:2*t,...(t===0?ref:compare(plan))};
    rows.push(row);
    if(i===0||t!==0)raw.push(row);
  }
  const a=argmin(rows,'predicted'), b=argmin(rows,'simulated');
  decisions.push({site:a.site,pick:a.shift,simPick:b.shift,regret:a.simulated-b.simulated});
}
const summary={};
for(const key of ['absolutePct','error','stopPct']){
  const sorted=raw.map(r=>r[key]).sort((a,b)=>a-b);
  const q=x=>sorted[Math.ceil(x*sorted.length)-1];
  summary[key]={min:sorted[0],median:q(.5),p95:q(.95),max:q(1)};
}
const best=argmin(raw,'predicted'), simBest=argmin(raw,'simulated');
console.log(JSON.stringify({cycles:model.cycles,vehicles:model.streams.map(stream=>stream.length),
  count:raw.length,summary,decisions,best,simBest,ref,search:compare(model.improve(model.base)),
  ...(process.argv.includes('--rows')?{rows:raw}:{})},round,2));
