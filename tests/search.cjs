const {test}=require('node:test');
const assert=require('node:assert/strict');
const model=require('../interactive/arterial')();
const {evaluate,slots,bayes,improvement,shift}=require('../interactive/line-search')(model);

test('separate relative offsets from changing a single clock',()=>{
  for(let link=0;link<5;link++)for(const i of slots){
    const {plan,delay,stops,cost}=evaluate(link,i);
    assert.equal(cost,delay+10*stops);
    for(let j=1;j<6;j++){
      const change=model.signed(plan[j]-plan[j-1]-model.base[j]+model.base[j-1]);
      assert.equal(2*change,j===link+1?shift(i):0);
    }
  }
  const rows=slots.map(i=>evaluate(3,i));
  const best=k=>shift(rows.reduce((x,y)=>x[k]<y[k]?x:y).i);
  assert.deepEqual(['delay','stops','cost'].map(best),[2,-14,-2]);
});

test('BO queries only the selected points and matches enumeration at full budget',()=>{
  assert(Math.abs(improvement(7,1,7)-1/Math.sqrt(2*Math.PI))<1e-8);
  for(let j=0;j<5;j++){
    const cost=slots.map(i=>evaluate(j,i).cost);
    let previous=[];
    for(const n of [3,7,14,29,45]){
      const log=[];
      const result=bayes(i=>{log.push(i);return cost[i]},n);
      assert.equal(log.length,n);
      assert.equal(new Set(log).size,n);
      assert.deepEqual(log.slice(0,previous.length),previous);
      previous=log;
      assert(result.post.every(p=>Number.isFinite(p.mu+p.sd)));
      if(n===45){
        assert.equal(result.next,null);
        assert.equal(result.best.y,Math.min(...cost));
      }else assert(!log.includes(result.next));
    }
  }
});
