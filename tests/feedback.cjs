const {test}=require('node:test'),assert=require('node:assert/strict');
const {queueDiagram}=require('../interactive/residual');
const feedbackCase=require('../interactive/feedback');
const {validateLaw}=require('../interactive/lesson-view');
const sim=require('../interactive/pts-sample')();
const {clockSample,fitCycle,varianceByLag}=require('../interactive/cycle');
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y);
test('fit sees only phase-folded probe records, including empty cycles',()=>{
 const f=feedbackCase(queueDiagram);
 assert.equal(f.obs.length,80);
 assert.ok(f.obs.some(a=>!a.length));
 assert.ok(f.obs.flat().every(v=>v.seen));
 for(let i=0;i<8;i++)close(f.demand[i],f.obs.flat().filter(c=>c.points[0][0]===i+1).length/(80*.2));
 const control=structuredClone(f.obs);
 control[0].shift();
 assert.notDeepEqual(f.fit(control),f.demand);
});
test('every offset preserves FIFO, clears each signal, and conserves predicted flow',()=>{
 const f=feedbackCase(queueDiagram);
 for(let g=9;g<=19;g++){
  const result=f.predict(f.demand,g);
  for(let i=0;i<3;i++){
    const row=result.rows[i],start=f.signals(g)[i];
    close(row.reduce((s,v)=>s+v.b,0),result.flow);
    for(const v of row)if(v.t<=start||v.t>start+f.lengths[i])close(v.b,0);
  }
  for(let m=0;m<256;m++){
    const a=Array.from({length:8},(_,i)=>i+1).filter(t=>m&(1<<(t-1))).map(t=>({t,seen:true}));
    const vehicles=f.trace(a,g);
    for(const [i,c] of vehicles.entries())for(const [k,[t,b]] of c.points.entries()){
      assert.ok(t<=b&&b>f.signals(g)[k]&&b<=f.signals(g)[k]+f.lengths[k]);
      if(i)assert.ok(vehicles[i-1].points[k][1]<b);
      if(k)assert.equal(c.points[k-1][1]+f.L,t);
    }
  }
 }
 assert.ok(f.verify(12)<f.verify(f.base));
});
test('arrival-weighted delay law equals exhaustive FIFO counts and queue area',()=>{
 for(let p of [.1,.25,.5,.85,1]){
  const a=sim.base(10).map(v=>v?p:0),rows=queueDiagram(4,6,a,10);
  const [theory]=validateLaw(a,80,sim.bank([],10,80),sim,rows);
  const weights=Array(5).fill(0);
  for(const h of sim.histories(a,4))for(const c of h.cars)weights[c.pass-c.arrive]+=h.p;
  for(const [i,w] of weights.entries())close(w/theory.count,theory.pdf[i]);
  close(theory.mean,2*rows.reduce((s,r)=>s+r.q,0)/theory.count);
 }
});
test('zero timestamp noise leaves fixed clocks exact; independent errors add twice their variance',()=>{
 for(const sigma of [0,1.5,4]){
  const sample=clockSample(.45,90,4000,0,sigma);
  const fit=fitCycle(sample.records,sample.duration);
  assert.ok(Math.abs(fit.C-90)<.1);
  const group=varianceByLag(fit).groups[0];
  assert.ok(Math.abs(group.v-2*sigma*sigma)<Math.max(.001,.20*sigma*sigma));
 }
});
