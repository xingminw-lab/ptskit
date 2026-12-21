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
