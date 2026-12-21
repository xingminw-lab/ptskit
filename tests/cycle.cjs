const test=require('node:test'), assert=require('node:assert/strict');
const {startRecords,greenTimes,fitCycle}=require('../interactive/cycle');
test('back-project the wave and combine records from a single green',()=>{
 assert.deepEqual(greenTimes([[35,15],[31.5,7.5],[123,15]]).map(x=>+x.toFixed(3)),[30.667,120]);
 assert.equal(fitCycle([],900),null);
});
test('fixed clocks are recovered when reports skip cycles, without supplying the period',()=>{
 for(const c of [60,72,90,104,120])for(const p of [.25,.5,.8]){
  const records=startRecords(p,c),result=fitCycle(records,c*180);
  assert.ok(Math.abs(result.C-c)<.5,[c,p,result.C]);
  assert.ok(result.gaps.some(g=>g>1.5*c));
 }
});
test('variance separates two endpoint errors from independent changes of cycle duration',()=>{
 const {clockSample,varianceByLag}=require('../interactive/cycle');
 for(const sd of [0,1,2,3,4,5])for(const cover of [.25,.5,.7,.9]){
  const {records,duration}=clockSample(cover,90,4000,sd);
  const fit=fitCycle(records,duration);
  assert.ok(Math.abs(fit.C-90)<.45);
  const byLag=varianceByLag(fit);
  assert.ok(byLag.groups.every(g=>g.n===g.values.length));
  if(cover===.5 && !sd)assert.ok(Math.abs(byLag.slope)<.6 && Math.abs(byLag.intercept-4.5)<1);
  if(cover===.5 && sd>=3)assert.ok(Math.abs(byLag.slope-sd**2)<sd**2*.25);
 }
});
