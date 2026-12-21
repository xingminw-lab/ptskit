const {test}=require('node:test'),assert=require('node:assert/strict');
const {queueDiagram}=require('../interactive/residual');
const corridor=require('../interactive/arterial');
const feedbackCase=require('../interactive/feedback');
const {validateLaw}=require('../interactive/lesson-view');
const sim=require('../interactive/pts-sample')();
const {clockSample,fitCycle,varianceByLag}=require('../interactive/cycle');
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y);
test('folded probe edges and fitted demand come only from sampled cars',()=>{
 const m=corridor(), f=feedbackCase(m,80,.15,.6);
 close(f.fit,f.count/(80*.15*20));
 assert.ok(f.raw.some(v=>v.legs.some(l=>l.rank>0)));
 for(const {legs} of f.raw)for(const [i,l] of legs.entries()){
   assert.equal(l.id,i);
   if(i)assert.equal(l.at,legs[i-1].leave+m.links[i-1]);
   assert.equal(l.rank>0,l.leave>l.at);
 }
 for(const row of f.rows)close(row.out.reduce((a,b)=>a+b),20*f.fit);
 const all=feedbackCase(m,m.cycles,1,.6), check=m.replay(m.base,0,true).paths[1];
 for(const [i,row] of all.rows.entries())for(const k of ['out','moves','holds'])assert.deepEqual(row[k],check.rows[i][k]);
});
test('six independent offsets keep the observed sample fixed and conserve calibrated flow',()=>{
 const m=corridor(),f=feedbackCase(m,80,.15,.6);
 const before=f.predict(m.base);
 for(let i=0;i<6;i++)for(let b=0;b<m.period;b++){
   const plan=m.base.slice();plan[i]=b;
   for(const row of f.predict(plan).rows){
     close(row.out.reduce((a,b)=>a+b),20*f.fit);
     row.out.forEach((v,t)=>{if(m.mod(t-plan[row.id])>=m.green)close(v,0)});
   }
 }
 assert.deepEqual(f.predict(m.base),before);
 assert.equal(m.input[1].find(p=>p>0),.6);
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

test('the observed window stays fixed as the calibration sample grows',()=>{
 const m=corridor(), first=feedbackCase(m,10,.5,.5);
 for(const n of [80,130,240]){
   const more=feedbackCase(m,n,.5,.5);
   assert.deepEqual(more.raw,first.raw);
   assert.ok(more.count>first.count);
   assert.notDeepEqual(more.rows,first.rows);
 }
 const plan=m.wave(1);
 assert.equal(m.band(plan,1).width,m.green);
 for(let i=1;i<plan.length;i++)assert.equal(m.mod(plan[i]-plan[i-1]),m.links[i-1]);
});
