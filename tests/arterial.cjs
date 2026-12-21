// Run with node --test tests/arterial.cjs. No browser packages required.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const model=require('../interactive/arterial')();
const {period:T,green:G,mod}=model;
const close=(x,y,tol=1e-8)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const variants=[model.base,model.wave(0),model.wave(1),model.maxBand(),
                model.maxBand(0),model.improve(model.base)];
test('movement and waiting at a cell conserve flow on both sides of the periodic cut',()=>{
  for(const plan of variants)for(const data of [model.forecast(plan),model.replay(plan,0,true)]){
    data.paths.forEach((path,d)=>{
      let delay=0;
      path.rows.forEach((row,k)=>{
        close(sum(row.out),path.count);
        for(let t=0;t<T;t++){
          const move=row.moves[t], hold=row.holds[t];
          close(move[1],row.out[t]);
          if(mod(t-plan[row.id])>=G)close(row.out[t],0);
          if(!k){
            const empirical=path.entry!==undefined;
            const count=model.streams[d].filter(u=>mod(u)===t).length;
            close(move[row.cells],empirical?count/model.cycles:model.input[d][t]);
          }
          else close(move[row.cells],path.rows[k-1].out[mod(t-row.cells/4)]);
          for(let n=1;n<row.cells;n++){
            if(hold[n]<-1e-8 || hold[n]>1+1e-8 || move[n]<-1e-8 || move[n]>1+1e-8)
              assert.fail('impossible edge probability');
            close(move[n+1]+row.holds[mod(t-1)][n],move[n]+hold[n]);
          }
          delay+=2*sum(hold);
          if(row.mean)close(sum(hold),row.mean[t]);
        }
      });
      close(delay/path.count,path.delay);
    });
  }
});

test('every offset against direct enumeration of a small random platoon',()=>{
  for(let b=0;b<T;b++){
    const a=new Float64Array(T), slots=[0,1,2,3,6,8,12];
    const expected=new Float64Array(T);
    for(const t of slots)a[t]=.5;
    let loss=0,stops=0;
    for(let mask=0;mask<128;mask++){
      let last=-1;
      const times=slots.filter((t,i)=>(mask>>i)&1).map(t=>mod(t-b-model.green)).sort((a,b)=>a-b);
      for(const at of times){
        last=Math.max(last+1,model.red,at);
        expected[mod(last+b+G)]+=1/128;
        loss+=2*(last-at)/128;
        stops+=+(last>at)/128;
      }
    }
    const result=model.approach(a,b,32);
    expected.forEach((v,t)=>close(v,result.out[t]));
    close(result.delay,loss);close(result.stops,stops);
  }
});

test('green windows, ordered service, fixed travel times and physical stop positions',()=>{
  for(const plan of variants)for(const d of [0,1]){
    for(const {legs} of model.replay(plan,7).paths[d].traces){
      legs.forEach(({id,at,leave,rank,cells},k)=>{
        assert.ok(mod(leave-plan[id])<G);
        assert.ok(rank<=cells && leave>=at);
        if(k)assert.equal(at-cells/4,legs[k-1].leave);
        if(leave===at)assert.equal(rank,0);
        else assert.equal(mod(leave-plan[id]),rank-1);
      });
    }
  }
  for(const d of [0,1]){
    const plan=model.wave(d);
    assert.equal(model.band(plan,d).width,G);
    close(model.replay(plan).paths[d].nonstop,1);
    for(const row of model.forecast(plan).paths[d].rows.slice(1))close(row.delay,0);
  }
});

test('maximum equal band checked independently by intersecting feasible starts',()=>{
  let best=0;
  for(let delta=0;delta<T;delta++)for(let width=1;width<=G;width++){
    const feasible=model.sites.every((_,i)=>{
      for(let b=0;b<T;b++){
        if(mod(model.travel(1,i)-b)<=G-width &&
           mod(delta+model.travel(0,i)-b)<=G-width)return true;
      }
      return false;
    });
    if(feasible)best=Math.max(best,width);
  }
  assert.equal(best,4);
  for(const w of [0,.5,1])for(const d of [0,1])
    assert.equal(model.band(model.maxBand(w),d).width,best);
  for(const plan of variants)for(let d=0;d<2;d++){
    const band=model.band(plan,d), p=model.replay(plan).paths[d];
    assert(p.nonstop<=p.entry.filter(band.contains).length/p.entry.length+1e-8);
  }
});

test('all slider values, teaching examples and search costs',()=>{
  for(let id=0;id<6;id++)for(let b=0;b<T;b++){
    const plan=model.base.slice();plan[id]=b;
    assert(Number.isFinite(model.forecast(plan,false).delay));
    assert(Number.isFinite(model.replay(plan).delay));
  }
  const shifted=model.base.slice();shifted[2]+=4;
  const f=model.forecast(shifted);
  close(f.paths[0].delay,144,.05);close(f.paths[1].delay,71.9,.05);
  close(f.delay,102.8,.05);close(model.replay(shifted).delay,104.0,.05);
  close(model.forecast(model.maxBand()).delay,79.2,.05);
  close(model.forecast(model.maxBand(0)).delay,94.3,.05);
  const plan=model.improve(model.base);
  close(model.forecast(plan).delay,49.7,.05);close(model.replay(plan).delay,54.1,.05);

});

test('Stops count a positive wait once per approach, and pool both directions by vehicle count',()=>{
 for(const plan of variants){
   const f=model.forecast(plan), replay=model.replay(plan);
   for(const prediction of [f,replay]){
     const paths=prediction.paths;
     close(prediction.stops,sum(paths.map(p=>p.count*p.stops))/sum(paths.map(p=>p.count)));
     for(const p of paths)assert.ok(p.stops>=0 && p.stops<=6);
   }
   for(const p of f.paths)close(p.stops,sum(p.rows.map(row=>row.stops))/p.count);
   for(const [d,ids] of model.order.entries()){
     let total=0,times=model.streams[d];
     for(let i=0;i<ids.length;i++){
       const id=ids[i],free=i?model.links[Math.min(id,ids[i-1])]:0;
       // Count by cycle starting at red. Each platoon clears by green end.
       const departures=[];
       const start=plan[id]+G;
       let last=-1;
       for(const at of times.map(t=>modPeriod(t+free-start)).sort((a,b)=>a-b)){
         last=Math.max(at,last+1,at-mod(at)+model.red);
         assert.equal(Math.floor(last/T),Math.floor(at/T));
         total+=+(last>at);
         departures.push(modPeriod(start+last));
       }
       times=departures;
     }
     close(total/times.length,replay.paths[d].stops);
   }
 }
 function modPeriod(t){const span=T*model.cycles;return ((t%span)+span)%span}
});

test('interactive FIFO ranks reproduce the full Newell replay for both directions',()=>{
  for(const plan of [...variants,[0,0,0,0,0,0],[44,2,0,44,1,43]]){
    assert.deepEqual(model.replay(plan,0,true,true),model.replay(plan,0,true));
  }
});
