const test=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {queueDiagram}=require('../interactive/residual');
const counter=require('../interactive/pts-sample')();
const model=require('../interactive/inference')();
const sum=xs=>xs.reduce((a,b)=>a+b,0);
function close(x,y,tol=1e-10){assert.ok(Math.abs(x-y)<tol,x+' != '+y)}
test('All trajectory segments, queue lengths and table highlights agree with weighted FIFO histories',()=>{
 for(const a of [counter.base(6),counter.base(10),[0,.05,1,.55,.2,0,1,.9,.75,.65],
                  Array(10).fill(1),Array(10).fill(0),Array(10).fill(.5)]){
  const n=a.length;
  for(let red=1;red<n;red++){
   const h=counter.histories(a,red);
   const mass=fn=>sum(h.filter(fn).map(item=>item.p));
   const rows=queueDiagram(red,n-red,a,n);
   close(mass(()=>true),1);
   let last=[1];
   for(const row of rows){
    const {t,total,g}=row;
    const occ=h.map(item=>item.cars.filter(c=>c.arrive<=t&&c.pass>t).length);
    for(let k=0;k<=n;k++){
     close(total[k]||0,mass((_,i)=>occ[i]===k));
     if(k===0)continue;
     const move=row.enter[k]+row.exit[k];
     close(move,mass(item=>counter.hits(item,t,k,'move')));
     close(row.wait[k],mass(item=>counter.hits(item,t,k,'wait')));
     close(row.wait[k],k<=g?0:sum(total.slice(k-g)));
     close(move,k<=g?1-last[0]*(1-a[t-1]):a[t-1]*sum(last.slice(0,k-g-(g?0:1))));
    }
    last=total;
   }
  }
 }
});
test('Six-slot example distinguishes a tail from a point probability',()=>{
 const rows=queueDiagram(3,3,counter.base(6),6);
 assert.deepEqual(rows[2].total,[1/8,3/8,3/8,1/8]);
 close(rows[2].wait[2],4/8);
 close(rows[2].enter[3],3/8);
 close(2*sum(rows.map(r=>r.q))/1.5,5);
});
test('Arrival draws, stop observations, empirical frequencies and both posterior grids reproduce Python',()=>{
 const {draws,obs,expected,arr}=JSON.parse(execFileSync('python3',['-c',[
  'import json',
  'from ptskit.lesson import sample,posterior,experiment_draws',
  'cycles=list(sample())',
  'obs=[row["reports"] for row in cycles]',
  'res={n:[posterior(obs[:n],r) for r in (False, True)] for n in (20,80,320)}',
  'print(json.dumps(dict(draws=list(experiment_draws()),obs=obs,expected=res,arr=[row["arrivals"] for row in cycles])))'
 ].join('\n')],{cwd:require('node:path').resolve(__dirname,'..'),env:{...process.env,PYTHONPATH:'src'}}));
 const batch=model.generate(draws,320,.5,.2);
 assert.deepEqual(batch.map(c=>c.reports),obs.map(l=>l.map(([t,k])=>[t,k])));
 assert.deepEqual(batch.map(c=>c.cars),arr.map(a=>a.flatMap((f,i)=>f?[i+1]:[])));
 const x=counter.simulate(counter.base(10),4,counter.bank(draws,10),80);
 assert.deepEqual(x,counter.counts(arr.slice(0,80),4,10));
 for(const rate of [.05,.35,.8,1]){
  const arrivals=model.generate(draws,320,rate,.2).map(c=>Array.from({length:10},(_,i)=>+c.cars.includes(i+1)));
  const empirical=counter.simulate(counter.base(10).map(p=>p?rate:0),4,counter.bank(draws,10),320);
  assert.deepEqual(empirical,counter.counts(arrivals,4,10));
 }
 for(const n of [20,80,320]){
  const summary=model.summarize(batch.slice(0,n).map(c=>c.reports));
  if(n===80)assert.deepEqual(summary,{m:32,n:320,u:25,k:9,totals:[7,10,9,6]});
  for(const rank of [0,1]){
   const v=model.estimate(summary,rank),ref=expected[n][rank];
   assert.equal(summary.m,ref.reports);
   for(const key of ['a','phi'])v[key].forEach((x,i)=>close(x,ref[key][i],.000051));
   assert.deepEqual(v.heat,ref.heat);
  }
 }
});
