const {test}=require('node:test');
const assert=require('node:assert/strict');
const model=require('../interactive/arterial')();
const sum=arr=>arr.reduce((a,b)=>a+b,0);
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' vs '+y);
const pts=model.improve(model.base);
const plans=[model.base,model.maxBand(),model.maxBand(0),model.wave(0),model.wave(1),pts];
test('arrival law uses the pre-arrival state and the first unused service slot',()=>{
 for(const plan of plans)for(const path of model.forecast(plan).paths)for(const row of path.rows){
   close(sum(row.duration),path.count);
   close(sum(row.duration.slice(1)),row.stops);
   close(sum(row.duration.map((n,i)=>2*i*n)),row.delay);
   const crossings=Array(model.period).fill(0);
   row.a.forEach((a,t)=>{
     const law=row.arrivalLaw[t];
     if(!a){assert.equal(law,undefined);return}
     close(sum(law.map(s=>s.mass)),1);
     close(sum(law.map(s=>s.mass*s.k)),row.mean[model.mod(t-1)]);
     for(const {k,wait,leave,mass} of law){
       let u=t,i=0;
       while(true){
         if(model.mod(u-row.b)<model.green && i++===k)break;
         u++;
       }
       assert.equal(leave,u);
       assert.equal(wait,u-t);
       crossings[model.mod(leave)]+=a*mass;
     }
   });
   crossings.forEach((p,i)=>close(p,row.out[i]));
 }
 assert.equal(model.departure(44,2,1),48);
 assert.equal(model.departure(19,0,1),45);
 const r=model.forecast(pts).paths[1].rows[0];
 close(r.a[7],.6);close(r.arrivalLaw[7][0].mass,.51414540746752);
});
test('the same arrivals produce the same departures by slots and by vehicle at every junction',()=>{
 for(const plan of plans){
   const replay=model.replay(plan,0,true);
   replay.paths.forEach((path,d)=>{
     let cars=model.streams[d];
     path.waits.forEach((wait,j)=>{
       const id=model.order[d][j],slot=model.byStep(cars,plan[id]);
       const link=j<5?model.links[Math.min(id,model.order[d][j+1])]:0;
       for(let n=0;n<cars.length;n++){
         assert.equal(slot[n]-cars[n],wait[n]);
         assert.equal(path.arrivalSlots[j][n],model.mod(cars[n]));
       }
       cars=slot.map(t=>t+link);
     });
   });
   for(const data of [model.forecast(plan),replay]){
     const ref=model.stopStats(data);
     close(ref.stops,data.stops);
     const volume=sum(data.paths.map(p=>p.count));
     close(sum(ref.duration),6*volume);
     close(sum(ref.duration.map((a,i)=>2*i*a)),volume*data.delay);
     for(const seconds of [0,2,4,10,50,90]){
       const s=model.stopStats(data,seconds);
       close(s.stops,sum(ref.duration.filter((n,i)=>2*i>seconds))/volume);
       close(sum(s.perSite.stops),s.stops);
       close(sum(s.perSite.delay),data.delay);
       if(!s.counts){assert.notEqual(data,replay);continue}
       close(sum(s.counts),s.vehicles);
       close(sum(s.counts.map((n,i)=>i*n)),s.stops*s.vehicles);
       close(sum(s.totalWait.map((n,i)=>2*i*n))/s.vehicles,data.delay);
       if(seconds===90)assert.equal(s.counts[0],s.vehicles);
     }
   }
 }
});
test('zeros, strict cutoff and 1,024-cycle baseline counts',()=>{
 const run=model.replay(pts);
 assert.deepEqual([...model.stopStats(run).counts],[103,128,1402,8344,11141,253,0]);
 assert.deepEqual([...model.stopStats(run,4).counts],[666,2413,7698,4161,6348,85,0]);
});
